import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3462";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3462",
    url: baseURL + "/cards/new",
  },
});
