import { test, expect } from '@playwright/test';

// 전화·태블릿 너비. 세로는 앱이 스스로 90° 돌려 쓰므로, 그 상태 그대로 찍는다.
const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
];

// 무작위 뽑기·던지기가 시작되기 전의 기본 화면.
const SCREENS = [
  {
    name: 'home',
    async show(page) {
      await page.evaluate(() => window.__api.setScreen('home'));
    },
    text: '무구를 짚어 점사를 여십시오',
  },
  {
    name: 'flag',
    async show(page) {
      await page.evaluate(() => {
        window.__api.setScreen('flag');
        window.__api.flagPick();
      });
    },
    text: '어느 기로 여시겠습니까',
  },
  {
    name: 'coin',
    async show(page) {
      await page.evaluate(() => {
        window.__api.setScreen('coin');
        window.__api.spawnCoins();
      });
      // 양쪽 면을 각각 정면에서 볼 때 글자의 좌우가 바뀌지 않아야 한다.
      const handedness = await page.evaluate(() => {
        const { attributes: { position, uv }, groups } = window.__dbg.CG;
        return groups.slice(0, 2).map(({ start, count }) => {
          let dot = 0;
          for (let i = start; i < start + count; i++) {
            dot += position.getX(i) * (uv.getX(i) - 0.5);
          }
          return Math.sign(dot);
        });
      });
      expect(handedness).toEqual([1, -1]);
    },
    text: '점상을 짚어 엽전을 던지십시오',
  },
  {
    name: 'rice',
    async show(page) {
      await page.evaluate(() => {
        window.__api.setScreen('rice');
        window.__api.ricePick();
      });
    },
    text: '점법을 고르십시오',
  },
  {
    name: 'yijing',
    async show(page) {
      await page.evaluate(() => {
        window.__api.setScreen('yijing');
        window.__api.startYijing();
      });
    },
    text: '점상을 짚어 괘를 얻으십시오',
  },
  {
    name: 'santong',
    async show(page) {
      await page.evaluate(() => window.__api.setScreen('santong'));
    },
    text: '점상을 짚어 산통을 흔드십시오',
  },
];

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.describe.configure({ mode: 'serial' });
    let page;

    test.beforeAll(async ({ browser }) => {
      const context = await browser.newContext({
        viewport,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
        locale: 'ko-KR',
        timezoneId: 'Asia/Seoul',
      });
      page = await context.newPage();
      // 산통 산가지처럼 처음 자리를 난수로 잡는 화면이 실행마다 달라지지 않게 한다.
      // 페이지 스크립트보다 먼저 심으므로, 배포된 앱의 난수는 그대로다.
      await page.addInitScript(() => {
        let state = 20261130;
        Math.random = () => {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          return state / 4294967296;
        };
      });
      const errors = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      await page.goto('/?debug', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
      await page.waitForFunction(() => {
        const loading = document.getElementById('loading');
        return loading && getComputedStyle(loading).display === 'none';
      }, null, { timeout: 30000 });
      await page.waitForFunction(() => document.querySelector('.ver')?.textContent === 'v1.3.31');
      const errDisplay = await page.locator('#err').evaluate((el) => getComputedStyle(el).display);
      expect(errDisplay).toBe('none');
      expect(errors, errors.join('\n')).toEqual([]);
    });

    test.afterAll(async () => {
      await page?.context().close();
    });

    for (const screen of SCREENS) {
      test(screen.name, async () => {
        await screen.show(page);
        await expect(page.locator('#ui')).toContainText(screen.text);
        await settle(page);
        await expect(page).toHaveScreenshot(`${screen.name}-${viewport.width}.png`, {
          fullPage: false,
        });
      });
    }
  });
}
