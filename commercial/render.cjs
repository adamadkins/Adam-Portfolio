// Draws the commercial one frame at a time in a browser and hands the frames to ffmpeg.
//   node render.cjs <plan.json> <wide|tall> <work folder> <out.mp4>
// /repo/ is this repository and /cache/ is the work folder (the clips' frames), served straight from disk.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const [planPath, shape, work, out] = process.argv.slice(2);
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const repo = path.resolve(__dirname, '..');
const [W, H] = shape === 'tall' ? [1080, 1920] : [1920, 1080];
const FPS = 30;
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.route('http://stage.local/**', route => {
    const url = new URL(route.request().url());
    const [, root, ...rest] = url.pathname.split('/');
    const base = root === 'repo' ? repo : root === 'cache' ? work : null;
    const file = base && path.join(base, ...rest.map(decodeURIComponent));
    if (!file || !file.startsWith(base) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, path: file, headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } });
  });
  await page.goto(`http://stage.local/repo/commercial/stage.html?shape=${shape}`);
  await page.evaluate(p => window.setPlan(p), plan);

  const ff = spawn('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS), out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(plan.total * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate(t => window.renderAt(t), i / FPS);
    const shot = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(shot)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) process.stdout.write(`${shape} ${i}/${total}\n`);
  }
  ff.stdin.end();
  await new Promise((resolve, reject) => ff.on('close', code => code ? reject(new Error('ffmpeg ' + code)) : resolve()));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
