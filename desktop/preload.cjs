/**
 * Minimal, sandboxed preload bridge.
 * Exposes only the two things the shell UI needs — no Node APIs leak into the
 * renderer, which keeps the packaged app safe by default.
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("autoCrm", {
  versions: {
    app: process.env.AUTO_CRM_VERSION || "1.0.0",
    electron: process.versions.electron,
    node: process.versions.node,
  },
  serverUrl: () => ipcRenderer.invoke("auto-crm:server-url"),
  openLogs: () => ipcRenderer.invoke("auto-crm:open-logs"),
  openConfig: () => ipcRenderer.invoke("auto-crm:open-config"),
});
