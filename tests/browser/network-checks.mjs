import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const origin = process.env.BROWSER_QA_ORIGIN ?? 'http://127.0.0.1:4394';
if (new URL(origin).hostname !== '127.0.0.1') throw new Error('Browser checks require localhost');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  // Static photo variants must exist even on the first request to a new deployment.
  const architects = await context.request.get(origin + '/for-architects/');
  assert.equal(architects.status(), 200);
  assert.match(architects.headers()['vercel-cdn-cache-control'], /s-maxage=/);
  const html = await architects.text();
  assert.ok(!html.includes('/_image?'), 'Unexpected request-time image transformation');
  const files = new Set(html.match(/\/_astro\/architects-courtyard[^" ,]+\.(?:avif|webp)/g));
  assert.ok(files.size >= 2);
  for (const file of files) {
    const response = await context.request.head(origin + file);
    assert.equal(response.status(), 200, file);
    assert.match(response.headers()['content-type'], /^image\//);
  }
  const draft = await context.request.get(origin + '/for-architects/?cmsPreview=invalid');
  assert.equal(draft.status(), 403);
  assert.equal(draft.headers()['cache-control'], 'no-store');
  assert.equal(draft.headers()['vercel-cdn-cache-control'], undefined);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const network = await context.newCDPSession(page);
  await network.send('Network.enable');
  await network.send('Network.setCacheDisabled', { cacheDisabled: true });
  await network.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150,
    downloadThroughput: 1.6 * 1024 * 1024 / 8,
    uploadThroughput: 750 * 1024 / 8,
  });
  const response = await page.goto(origin, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForFunction(() => Boolean(document.querySelector('[data-projects-swiper]')?.swiper), null, { timeout: 15_000 });
  assert.equal(response.status(), 200);
  assert.equal(await page.locator('[data-open-brief]').first().isVisible(), true);
  await page.locator('[data-open-brief]').first().click();
  await page.locator('#brief-dialog').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.locator('#brief-dialog').waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  const result = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd),
      loadMs: Math.round(navigation.loadEventEnd) };
  });
  assert.ok(result.scrollWidth <= result.width + 1);
  const report = { passed: true, engine: 'chromium', profile: '150ms latency, 1.6Mbps down, 750Kbps up, empty cache', ...result };
  await fs.mkdir('.local/browser-results', { recursive: true });
  await fs.writeFile('.local/browser-results/network-report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
