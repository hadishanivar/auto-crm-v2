import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Arena previews reach the dev server through a forwarded e2b origin.
  // Without this, Next blocks HMR and the client-side buttons never hydrate.
  allowedDevOrigins: ["127.0.0.1", "localhost", "**.e2b.app"],
  // Produces `.next/standalone` — a self-contained server bundle that the
  // Electron desktop shell (see `desktop/main.cjs`) launches as a child process.
  output: "standalone",
  // better-sqlite3 is a native addon: it must stay external so its prebuilt
  // binary is traced into the standalone bundle instead of being bundled.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
