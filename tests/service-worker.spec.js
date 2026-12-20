import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('구판 정리 후 다른 앱 보존, 새 판 전환, 오프라인 재실행', async ({ page, context }) => {
  // 먼저 서비스 워커가 없는 경로에서 구판과 타 앱의 캐시를 마련한다.
  await page.goto('/docs/PROJECT.md');
  await page.evaluate(async () => {
    await caches.open('hyudae-jeomsang-1.3.29');
    const other = await caches.open('other-app-v1');
    await other.put('/other/', new Response('other app'));
  });
  await page.goto('/?debug');
  await page.waitForFunction(() => window.__ready && navigator.serviceWorker.controller);
  const version = await page.locator('.ver').textContent();
  const current = 'hyudae-jeomsang-' + version.slice(1);
  const names = await page.evaluate(() => caches.keys());
  expect(names).toContain(current);
  expect(names).not.toContain('hyudae-jeomsang-1.3.29');
  expect(await page.evaluate(async () => (await caches.match('/other/'))?.text())).toBe('other app');

  // 캐시의 문서만 이전 상태로 만들고, 실제 서비스 워커의 새 판 알림을 통해 갱신한다.
  await page.evaluate(async name => {
    const cache = await caches.open(name);
    const html = await (await cache.match('/')).text();
    await cache.put('/', new Response(html.replace('<title>', '<meta name="old-shell"><title>'),
      { headers: { 'Content-Type': 'text/html;charset=utf-8' } }));
  }, current);
  await page.reload();
  await expect(page.locator('meta[name="old-shell"]')).toHaveCount(1);
  const update = page.locator('#updnote button');
  await expect(update).toBeVisible({ timeout: 30000 });
  await Promise.all([page.waitForEvent('load'), update.click()]);
  await page.waitForFunction(() => window.__ready);
  await expect(page.locator('meta[name="old-shell"]')).toHaveCount(0);
  await expect(update).toBeHidden();

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__ready);
  await expect(page.locator('.ver')).toHaveText(version);
  await expect(page.locator('#err')).toBeHidden();
  const audio = await page.evaluate(async () => {
    const response = await fetch('./assets/coin-hits.wav');
    return String.fromCharCode(...new Uint8Array(await response.arrayBuffer()).slice(0, 4));
  });
  expect(audio).toBe('RIFF');
});
