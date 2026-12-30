import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:8097",
    channel: "chrome",
    headless: true,
  },
  workers: 1,
  reporter: "line",
});
