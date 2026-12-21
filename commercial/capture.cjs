// Takes full-page pictures of the client sites shown in the commercial: node capture.cjs <out folder>.
// Crop them into screens/ (make.py reads screens/<site>-desktop.jpg and -phone.jpg).
const { chromium } = require('playwright');
const out = process.argv[2];
const sites = [['porter', 'https://porterpm.com/'], ['davis', 'https://www.davisbrownediting.com/'], ['wonderfully', 'https://wonderfully-made.adkins-adam04.workers.dev/']];
(async () => {
  const b = await chromium.launch();
  for (const [name, url] of sites) {
    for (const [kind, vp, dpr] of [['desktop', { width: 1440, height: 900 }, 1.5], ['phone', { width: 390, height: 844 }, 2]]) {
      const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, isMobile: kind === 'phone', hasTouch: kind === 'phone', reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      try {
        await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
        const h = await p.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < h; y += 400) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120); }
        await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
        await p.screenshot({ path: `${out}/${name}-${kind}.png`, fullPage: true });
        console.log(name, kind, h);
      } catch (e) { console.log(name, kind, 'ERR', e.message.split('\n')[0]); }
      await ctx.close();
    }
  }
  await b.close();
})();
