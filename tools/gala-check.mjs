// 连播晚会的冒烟测试：在浏览器里真的按"连播晚会"，每一段都跳到快结束，看它会不会自己接到下一段。
//   node tools/gala-check.mjs [截图.jpg]
import { launch } from './browser.mjs'; import { serve } from './shot.mjs'; import fs from 'fs';
const s = await serve(), b = await launch(), p = await b.newPage({ viewport: { width: 1280, height: 780 } }); const bad = []; p.on('pageerror', (e) => bad.push(e.message));
await p.goto(`http://localhost:${s.address().port}/index.html?scale=0.5`); await p.waitForFunction(() => document.title === 'ready'); await p.click('#gala'); const order = JSON.parse(fs.readFileSync(new URL('../shows/gala.json', import.meta.url))).order.flatMap((o) => [o.link, o.show]); const seen = [];
for (let i = 0; i < order.length; i++) {
  await p.waitForFunction((n) => window.galaNow && window.galaNow() === n, order[i], { timeout: 20000 }).catch(() => bad.push('没有接到 ' + order[i])); if (bad.length) break; seen.push(order[i]); if (i === 1 && process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await p.waitForFunction(() => window.isPlaying(), null, { timeout: 5000 }).catch(() => bad.push(order[i] + ' 没有自动开始放')); await p.evaluate(() => window.seekShow(window.DUR - 0.4)); }
await p.waitForFunction(() => !window.isPlaying(), null, { timeout: 8000 }).catch(() => bad.push('放完没有停')); console.log(`连播 ${seen.length}/${order.length} 段${bad.length ? '  问题：' + bad.join('；') : '，全部自动接上'}`); await b.close(); s.close(); process.exit(bad.length ? 1 : 0);
