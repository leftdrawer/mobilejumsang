import { defineConfig } from '@playwright/test';

// 화면 비교는 리눅스 headless Chromium + SwiftShader 로만 한다.
// GPU 가 있는 자리와 없는 자리가 다른 픽셀을 내지 않게 같은 경로로 그린다.
// 앱 파일은 건드리지 않는다. GitHub Pages 가 올리는 동작과 무관하다.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 120000,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      maxDiffPixelRatio: 0.002,
    },
  },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    launchOptions: {
      args: [
        '--disable-gpu',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--disable-dev-shm-usage',
      ],
    },
  },
  webServer: {
    command: (process.platform === 'win32' ? 'python' : 'python3') + ' -m http.server 4173 --bind 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
