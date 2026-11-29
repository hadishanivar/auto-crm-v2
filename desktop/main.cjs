/**
 * Auto CRM — Electron desktop shell (SQLite edition).
 *
 * What this does:
 *   1. Resolves where the SQLite database file should live (per-user data dir).
 *   2. Starts the Next.js standalone server on a free localhost port.
 *   3. Waits for /api/health, then opens the app window.
 *
 * No database server is required: the Next.js server creates the SQLite file
 * and all tables automatically on first run (see src/db/ddl.ts).
 *
 * Runtime: prefers the bundled `dist-app/runtime/node.exe` (so the native
 * better-sqlite3 addon keeps its standard Node ABI and needs no rebuild), and
 * falls back to Electron's own Node when that file is absent.
 *
 * Packaged layout:  resources/dist-app/server.js  (+ .next/static, public)
 * Dev layout:       <repo>/dist-app/server.js
 */
const { app, BrowserWindow, dialog, ipcMain, Menu, shell } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");

const APP_NAME = "اتو CRM";
const PREFERRED_PORT = Number(process.env.AUTO_CRM_PORT || 4319);
const READY_TIMEOUT_MS = 90_000;

// Pin the identity BEFORE any getPath("userData") call, so the data folder is
// always %APPDATA%/auto-crm regardless of the name in package.json.
app.setName("auto-crm");
if (process.platform === "win32") {
  app.setAppUserModelId("com.autocrm.showroom");
}

const children = new Set();
let mainWindow = null;
let serverUrl = "";
let shuttingDown = false;

/* ------------------------------------------------------------------ paths */

function appRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "dist-app")
    : path.join(__dirname, "..", "dist-app");
}

function configFile() {
  return path.join(app.getPath("userData"), "auto-crm.config.json");
}

function logFile() {
  return path.join(app.getPath("userData"), "auto-crm.log");
}

function defaultDatabaseFile() {
  return path.join(app.getPath("userData"), "auto-crm.db");
}

function log(line) {
  const message = `[${new Date().toISOString()}] ${line}\n`;
  process.stdout.write(message);
  try {
    fs.appendFileSync(logFile(), message);
  } catch {
    // Logging must never break startup.
  }
}

/* ----------------------------------------------------------------- config */

function readConfig() {
  const fallback = { databaseFile: defaultDatabaseFile(), port: PREFERRED_PORT };
  try {
    if (!fs.existsSync(configFile())) {
      fs.mkdirSync(path.dirname(configFile()), { recursive: true });
      fs.writeFileSync(configFile(), `${JSON.stringify(fallback, null, 2)}\n`);
      log(`فایل پیکربندی ساخته شد: ${configFile()}`);
      return fallback;
    }
    const parsed = JSON.parse(fs.readFileSync(configFile(), "utf8"));
    const databaseFile =
      process.env.DATABASE_FILE ||
      (typeof parsed.databaseFile === "string" && parsed.databaseFile.trim()
        ? parsed.databaseFile.trim()
        : fallback.databaseFile);
    return {
      databaseFile: path.isAbsolute(databaseFile)
        ? databaseFile
        : path.resolve(app.getPath("userData"), databaseFile),
      port: Number(parsed.port) > 0 ? Number(parsed.port) : fallback.port,
    };
  } catch (error) {
    log(`خواندن پیکربندی ناموفق بود، استفاده از پیش‌فرض: ${error.message}`);
    return {
      databaseFile: process.env.DATABASE_FILE || fallback.databaseFile,
      port: fallback.port,
    };
  }
}

/* ------------------------------------------------------------------- port */

function portIsFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once("error", () => resolve(false));
    tester.once("listening", () => tester.close(() => resolve(true)));
    tester.listen(port, "127.0.0.1");
  });
}

async function findFreePort(start) {
  for (let port = start; port < start + 60; port += 1) {
    if (await portIsFree(port)) return port;
  }
  return 0;
}

/* ---------------------------------------------------------------- runtime */

/** Prefers the bundled Node runtime so native addons keep their Node ABI. */
function resolveRuntime(root) {
  const bundled = path.join(root, "runtime", process.platform === "win32" ? "node.exe" : "node");
  if (fs.existsSync(bundled)) {
    log(`استفاده از Node همراه بسته: ${bundled}`);
    return { command: bundled, env: {} };
  }
  log("Node همراه بسته پیدا نشد؛ استفاده از رانتایم داخلی Electron.");
  return { command: process.execPath, env: { ELECTRON_RUN_AS_NODE: "1" } };
}

function startServer(root, env) {
  const entry = path.join(root, "server.js");
  if (!fs.existsSync(entry)) {
    throw new Error(
      `سرور برنامه پیدا نشد: ${entry}\n` +
        'ابتدا "npm run build" و سپس "node scripts/prepare-standalone.mjs" را اجرا کنید.',
    );
  }
  const runtime = resolveRuntime(root);
  log(`راه‌اندازی سرور Next روی پورت ${env.PORT}`);
  const child = spawn(runtime.command, [entry], {
    cwd: root,
    env: { ...process.env, ...runtime.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.add(child);
  child.stdout.on("data", (chunk) => log(`server | ${chunk.toString().trim()}`));
  child.stderr.on("data", (chunk) => log(`server ! ${chunk.toString().trim()}`));
  child.once("exit", (code) => {
    children.delete(child);
    if (!shuttingDown) {
      log(`سرور به‌صورت غیرمنتظره بسته شد (کد ${code})`);
      showFatal(`سرور داخلی برنامه بسته شد (کد ${code}).`);
    }
  });
  return child;
}

function waitForServer(url) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (Date.now() > deadline) {
        reject(new Error("سرور برنامه در مهلت تعیین‌شده آماده نشد."));
        return;
      }
      const request = http.get(`${url}/api/health`, (response) => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) resolve();
        else setTimeout(attempt, 400);
      });
      request.on("error", () => setTimeout(attempt, 400));
      request.setTimeout(2000, () => request.destroy());
    };
    attempt();
  });
}

/* ------------------------------------------------------------------- boot */

async function boot() {
  const root = appRoot();
  const config = readConfig();
  const port = await findFreePort(config.port);
  if (!port) throw new Error("پورت خالی روی 127.0.0.1 پیدا نشد.");

  fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });
  log(`فایل پایگاه داده: ${config.databaseFile}`);

  startServer(root, {
    NODE_ENV: "production",
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    DATABASE_FILE: config.databaseFile,
    AUTO_CRM_VERSION: app.getVersion(),
  });

  serverUrl = `http://127.0.0.1:${port}`;
  await waitForServer(serverUrl);
  log(`سرور آماده است: ${serverUrl}`);
  return serverUrl;
}

/* --------------------------------------------------------------------- ui */

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1500,
    height: 940,
    minWidth: 380,
    minHeight: 620,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#f7f8fa",
    title: APP_NAME,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http")) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow.loadURL(serverUrl);
}

function buildMenu() {
  const template = [
    {
      label: APP_NAME,
      submenu: [
        { label: "بازخوانی صفحه", accelerator: "CmdOrCtrl+R", click: () => mainWindow?.webContents.reload() },
        { label: "بازخوانی کامل", accelerator: "CmdOrCtrl+Shift+R", click: () => mainWindow?.webContents.reloadIgnoringCache() },
        { type: "separator" },
        { label: "ابزار توسعه‌دهنده", accelerator: "F12", click: () => mainWindow?.webContents.toggleDevTools() },
        { type: "separator" },
        { label: "باز کردن فایل پایگاه داده", click: () => openPath(readConfig().databaseFile) },
        { label: "باز کردن فایل پیکربندی", click: () => openPath(configFile()) },
        { label: "باز کردن پوشهٔ داده‌ها", click: () => openPath(app.getPath("userData")) },
        { label: "باز کردن گزارش‌ها", click: () => openPath(logFile()) },
        { type: "separator" },
        { role: "quit", label: "خروج" },
      ],
    },
    { label: "ویرایش", submenu: [{ role: "undo" }, { role: "redo" }, { type: "separator" }, { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function openPath(target) {
  try {
    if (!fs.existsSync(target)) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (path.extname(target)) fs.writeFileSync(target, "");
    }
    await shell.openPath(path.extname(target) ? target : path.dirname(target));
  } catch (error) {
    log(`باز کردن مسیر ناموفق بود: ${error.message}`);
  }
}

function showFatal(message) {
  if (shuttingDown) return;
  dialog
    .showMessageBox({
      type: "error",
      title: `${APP_NAME} — خطا`,
      message: "راه‌اندازی برنامه ناموفق بود",
      detail: `${message}\n\nبرای بررسی بیشتر، گزارش‌ها را باز کنید.`,
      buttons: ["باز کردن گزارش‌ها", "باز کردن پوشهٔ داده‌ها", "خروج"],
      noLink: true,
    })
    .then(({ response }) => {
      if (response === 0) openPath(logFile());
      else if (response === 1) openPath(app.getPath("userData"));
      else app.quit();
    })
    .catch(() => app.quit());
}

/* -------------------------------------------------------------------- ipc */

ipcMain.handle("auto-crm:server-url", () => serverUrl);
ipcMain.handle("auto-crm:open-logs", () => openPath(logFile()));
ipcMain.handle("auto-crm:open-config", () => openPath(configFile()));

/* ------------------------------------------------------------ lifecycle */

function killChildren() {
  shuttingDown = true;
  for (const child of children) {
    try {
      child.kill();
    } catch {
      // Already gone.
    }
  }
  children.clear();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    buildMenu();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });

    try {
      await boot();
      await createWindow();
    } catch (error) {
      log(`خطای راه‌اندازی: ${error.message}`);
      showFatal(error.message);
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("before-quit", killChildren);
  process.on("exit", killChildren);
  process.on("SIGINT", () => {
    killChildren();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    killChildren();
    process.exit(0);
  });
}
