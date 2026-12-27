// The same tests on the real graphics card: npx playwright test -c playwright.gpu.config.ts
import base from './playwright.config';
export default { ...base, workers: 2, projects: base.projects!.map(p => ({ ...p, use: { ...p.use, channel: 'chromium', launchOptions: { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } } })) };
