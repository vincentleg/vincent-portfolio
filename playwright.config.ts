import { defineConfig, devices } from '@playwright/test';
// PORT lets independent parts of the suite run side by side: PORT=3101 npx playwright test e2e/portfolio.spec.ts
const port = process.env.PORT ?? '3100';
export default defineConfig({ testDir:'./e2e', fullyParallel:true, workers:2, timeout:45000, reporter:'list', use:{baseURL:`http://127.0.0.1:${port}`,trace:'retain-on-failure',launchOptions:{args:['--enable-unsafe-swiftshader']}}, projects:[{name:'desktop',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:1000}}},{name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium'}}], webServer:{command:`npm run start -- --port ${port}`,url:`http://127.0.0.1:${port}`,reuseExistingServer:!process.env.CI,timeout:60000} });
