// @ts-check
const { defineConfig, devices } = require("@playwright/test");

/**
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: "./tests",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ["html", { outputFolder: "reports/playwright-html" }],
    ["json", { outputFile: "reports/playwright-results.json" }],
    ["junit", { outputFile: "reports/playwright-results.xml" }],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: (
      process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
    ).replace(/\/$/, ""),

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",

    /* Global timeout for each test */
    timeout: 30000,

    /* Global timeout for each assertion */
    expect: {
      timeout: 10000,
    },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: "api-tests",
      testMatch: "**/api/**/*.spec.js",
      use: {
        // API tests don't need browser context
        baseURL: (
          process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
        ).replace(/\/$/, ""),
      },
    },
    {
      name: "smoke-tests",
      testMatch: "**/smoke/**/*.spec.js",
      use: {
        baseURL: (
          process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
        ).replace(/\/$/, ""),
      },
    },
    {
      name: "functional-tests",
      testMatch: "**/functional/**/*.spec.js",
      use: {
        baseURL: (
          process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
        ).replace(/\/$/, ""),
      },
    },
    {
      name: "performance-tests",
      testMatch: "**/performance/**/*.spec.js",
      use: {
        baseURL: (
          process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
        ).replace(/\/$/, ""),
      },
    },
    {
      name: "security-tests",
      testMatch: "**/security/**/*.spec.js",
      use: {
        baseURL: (
          process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
        ).replace(/\/$/, ""),
      },
    },
  ],

