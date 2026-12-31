import { defineConfig } from '@playwright/test'

const PORT = 5391

// Browser tests (`make test:browser`) check what jsdom can't: layout, touch and
// scrolling. They run the real pages on the review mocks, like `make review`.
export default defineConfig({
  testDir: './browser',
  outputDir: './node_modules/.cache/playwright',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
    isMobile: true,
    hasTouch: true,
  },
  projects: [
    { name: 'small phone', use: { viewport: { width: 320, height: 568 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: `npm run review -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
  },
})
