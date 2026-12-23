import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  outputDir: "dist-test",
  workers: 1,
  timeout: process.env.SITE ? 120000 : 60000,
  expect: { timeout: 10000 },
  reporter: "list",
  use: {
    baseURL: process.env.SITE || "http://127.0.0.1:4331",
    channel: process.env.CHANNEL || undefined,
    reducedMotion: "reduce",
    actionTimeout: process.env.SITE ? 30000 : 7000,
  },
  webServer: process.env.SITE
    ? undefined
    : {
        command:
          "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4331 --strictPort",
        port: 4331,
        reuseExistingServer: !process.env.CI,
      },
});
