import { defineConfig } from "@playwright/test";

const url = process.env.LIVE_URL?.replace(/\/+$/, "/");
export default defineConfig({
  testDir: "tests",
  retries: url ? 2 : 0,
  use: {
    baseURL: url || "http://127.0.0.1:4173/BnBEskate/",
    timezoneId: "America/New_York",
  },
  webServer: url
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --strictPort",
        url: "http://127.0.0.1:4173/BnBEskate/",
      },
});
