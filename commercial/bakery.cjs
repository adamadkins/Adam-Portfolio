// Records the bakery's website scrolling on a phone, a frame at a time, for the commercial's sites part.
//   node bakery.cjs <out folder> <seconds> <how far down, in pixels>
// The site is Hollis Bakery, the made-up bakery from the studio's ad on Little Things Games (Client-Portal
// games/public/ad/hollis/). Its ?frame mode lets a page scroll it exactly (window.hollis.seek), and everything it draws
// follows the scroll. Its few timed fades are slowed to a tenth and each frame is taken a tenth as fast, so they play at
// their real speed in the video.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SITE = 'https://games.tlt-studios.com/ad/hollis/?frame';
const FPS = 30, SLOW = 10;
const [out, seconds, depth] = process.argv.slice(2);
const n = Math.round(Number(seconds) * FPS);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.25 });
  await page.goto(SITE, { waitUntil: 'load' });
  await page.evaluate(() => window.hollis.ready);
  const stops = await page.evaluate(() => { window.hollis.reset(); window.hollis.intro(); return window.hollis.stops(); });
  await page.waitForTimeout(3500); // the opening settles before the first frame
  const story = stops.story, end = Number(depth);
  // A moment on the name, then down into the sourdough story, then on through its steps.
  const y = (k) => k < .5 ? story * ease((k - .12) / .38) : story + (end - story) * Math.sin(Math.PI / 2 * (k - .5) / .5);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW });
  const start = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate((v) => window.hollis.seek(v), Math.round(y(i / Math.max(1, n - 1))));
    const due = start + i * 1000 * SLOW / FPS;
    if (Date.now() < due) await page.waitForTimeout(due - Date.now());
    await page.screenshot({ path: path.join(out, `${String(i + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
