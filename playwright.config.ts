import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** Runs against a production build: `npm run build` first, then `npm run test:e2e`. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "off" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    // Test-only Google keys: the button shows and leads to Google's page, which the test stops before it loads.
    env: { GOOGLE_CLIENT_ID: "e2e-test.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "e2e-test-secret" },
  },
});
