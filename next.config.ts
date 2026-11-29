import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces `.next/standalone` — a self-contained server bundle that the
  // Electron desktop shell (see `desktop/main.cjs`) launches as a child process.
  output: "standalone",
  // better-sqlite3 is a native addon: it must stay external so its prebuilt
  // binary is traced into the standalone bundle instead of being bundled.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
