#!/usr/bin/env node
/**
 * Assembles the portable app payload used by the Electron desktop shell.
 *
 * Next.js `output: "standalone"` emits `.next/standalone/server.js` plus a
 * minimal `node_modules` trace, but it intentionally omits `.next/static` and
 * `public`. This script copies those two folders in, producing a single
 * self-contained `dist-app/` directory that the Electron shell launches with
 * its own bundled Node runtime (so end users need no Node.js install).
 *
 * Usage:  npm run build && node scripts/prepare-standalone.mjs
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");
const output = path.join(root, "dist-app");

function fail(message) {
  console.error(`\n[prepare-standalone] ${message}\n`);
  process.exit(1);
}

if (!existsSync(path.join(standalone, "server.js"))) {
  fail(
    "server.js پیدا نشد. ابتدا بیلد را اجرا کنید:\n" +
      "    npm run build\n" +
      'و مطمئن شوید next.config.ts شامل output: "standalone" است.',
  );
}

console.log("[prepare-standalone] پاک‌سازی خروجی قبلی...");
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

console.log("[prepare-standalone] کپی هستهٔ standalone...");
cpSync(standalone, output, { recursive: true });

const staticSrc = path.join(root, ".next", "static");
if (!existsSync(staticSrc)) fail(".next/static پیدا نشد؛ بیلد ناقص است.");
console.log("[prepare-standalone] کپی .next/static...");
cpSync(staticSrc, path.join(output, ".next", "static"), { recursive: true });

// A stray ./data/auto-crm.db can be created while Next collects page data.
// Never ship a database inside the installer — the app creates its own in the
// per-user data directory on first launch.
const strayData = path.join(output, "data");
if (existsSync(strayData)) {
  console.log("[prepare-standalone] حذف پایگاه دادهٔ تصادفی داخل بسته...");
  rmSync(strayData, { recursive: true, force: true });
}

console.log("[prepare-standalone] کپی public...");
const publicSrc = path.join(root, "public");
if (existsSync(publicSrc)) {
  cpSync(publicSrc, path.join(output, "public"), { recursive: true });
} else {
  mkdirSync(path.join(output, "public"), { recursive: true });
}

const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
writeFileSync(
  path.join(output, "app-manifest.json"),
  `${JSON.stringify(
    { name: "اتو CRM", package: pkg.name, version: pkg.version ?? "1.0.0" },
    null,
    2,
  )}\n`,
);

// Verify the native SQLite driver was traced into the bundle.
const sqliteDir = path.join(output, "node_modules", "better-sqlite3");
if (!existsSync(sqliteDir)) {
  fail(
    "بستهٔ better-sqlite3 داخل dist-app/node_modules پیدا نشد.\n" +
      'مطمئن شوید next.config.ts شامل serverExternalPackages: ["better-sqlite3"] است.',
  );
}
// better-sqlite3 >= 12 ships prebuilt binaries under `prebuilds/`;
// older builds compile into `build/Release/`. Accept either layout.
const binaryDirs = ["prebuilds", path.join("build", "Release")];
const binaries = [];
for (const dir of binaryDirs) {
  const full = path.join(sqliteDir, dir);
  if (!existsSync(full)) continue;
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    if (entry.name.endsWith(".node")) binaries.push(path.join(dir, entry.name));
  }
}
if (!binaries.length) {
  fail(
    "فایل باینری better-sqlite3 (.node) داخل بسته پیدا نشد.\n" +
      "اجرا کنید:  npm rebuild better-sqlite3",
  );
}

// The Windows binary is what the packaged .exe actually loads.
const hasWindowsBinary = binaries.some((file) => file.includes("win32-x64"));
console.log(
  `[prepare-standalone] درایور SQLite آماده است (${binaries.length} باینری)${
    hasWindowsBinary ? " — شامل win32-x64 ✓" : ""
  }`,
);
if (!hasWindowsBinary) {
  console.warn(
    "[prepare-standalone] هشدار: باینری win32-x64 پیدا نشد؛ exe روی ویندوز اجرا نخواهد شد.",
  );
}

function directorySize(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? directorySize(full) : statSync(full).size;
  }
  return total;
}

const megabytes = (directorySize(output) / 1024 / 1024).toFixed(1);
console.log(`[prepare-standalone] انجام شد. حجم dist-app ≈ ${megabytes} مگابایت`);
console.log("[prepare-standalone] مرحلهٔ بعد: npx electron-builder --win");
