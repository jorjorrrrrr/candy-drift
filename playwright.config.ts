import { defineConfig, devices } from '@playwright/test';
const chrome = { executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-features=WebRtcHideLocalIpsWithMdns'] };
const calm = { reducedMotion: 'reduce' as const };
export default defineConfig({
  testDir: 'tests/web', timeout: 420_000, workers: 1, retries: 0, reporter: [['list']], use: { baseURL: 'http://localhost:5198/', contextOptions: calm },
  projects: [
    { name: 'iphone', testIgnore: /friends|look|keys/, use: { ...devices['iPhone 15 landscape'], defaultBrowserType: 'webkit', contextOptions: calm } },
    { name: 'android', testIgnore: /friends|look|keys/, use: { ...devices['Pixel 7 landscape'], launchOptions: chrome, contextOptions: calm } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 720 }, launchOptions: chrome, contextOptions: calm } },
  ],
  webServer: [
    { command: 'npx vite build --mode test --outDir dist-test && npx vite preview --mode test --outDir dist-test --port 5198 --strictPort', port: 5198, reuseExistingServer: true, timeout: 120_000 },
    { command: 'npx peerjs --host 0.0.0.0 --port 9100 --path /p', port: 9100, reuseExistingServer: true },
  ],
});
