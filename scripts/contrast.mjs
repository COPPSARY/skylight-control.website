// Measures how well the words stand out from the wind behind them, at every
// strength of light. Hides the words, takes a picture, and compares the colours.
import sharp from 'sharp';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:4321/skylight-control.website';
const jobs = [];
for (const size of [[1440, 900], [390, 844]]) {
  for (const p of ['/features/', '/skylight/', '/compatibility/', '/download/', '/faq/', '/safety/', '/lightweight/', '/privacy/', '/changelog/']) jobs.push([p, [0, 0.35, 0.7, 1], size]);
  jobs.unshift(['/', ['.hero', '#modes', '#curve', '#graphics', '#battery'], size], ['/', ['#keys', '#together', '#weight', '#laptops', '.last'], size]);
}
const lum = (c) => c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const browser = await chromium.launch({ channel: 'chrome' });
const worst = [];
async function work() {
  for (let job; (job = jobs.shift()); ) {
    const [path, spots, [width, height]] = job;
    const tab = await browser.newPage({ viewport: { width, height } });
    await tab.addInitScript(() => sessionStorage.setItem('seen', '1'));
    await tab.goto(base + path);
    for (const spot of spots) {
      await tab.evaluate((s) => {
        if (typeof s === 'number') return scrollTo(0, s * (document.body.scrollHeight - innerHeight));
        const b = document.querySelector(s);
        if (!b) return;
        scrollTo(0, b.getBoundingClientRect().top + scrollY + Math.max(0, b.offsetHeight - innerHeight) * 0.6);
      }, spot);
      await tab.waitForTimeout(path === '/' ? 2300 : 700);
      const words = await tab.evaluate(() => {
        const list = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode()); ) {
          const el = n.parentElement;
          if (!n.textContent.trim() || el.closest('#bar, #panel, #tray, .desk, .board, script, style, [hidden], .skip, .visually-hidden, .command, .panes, option')) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          const style = getComputedStyle(el);
          for (const r of range.getClientRects()) {
            if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || r.width < 4) continue;
            // Under the bar or the panel nothing can be read anyway.
            const under = [...document.querySelectorAll('#bar .frame, #panel .glass')].some((i) => {
              const b = i.getBoundingClientRect();
              return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
            });
            if (under || Number(style.opacity) < 1) continue;
            list.push({ x: r.x, y: r.y, w: r.width, h: r.height, c: style.color.match(/[\d.]+/g).slice(0, 3).map(Number), big: parseFloat(style.fontSize) >= 24, t: n.textContent.trim().slice(0, 30) });
          }
        }
        document.head.insertAdjacentHTML('beforeend', '<style id="hide">*{color:transparent!important;transition:none!important} svg{opacity:0!important}</style>');
        return list;
      });
      const { data, info } = await sharp(await tab.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      await tab.evaluate(() => document.querySelector('#hide').remove());
      for (const w of words) {
        const all = [];
        for (let i = 0; i < 60; i++) {
          const x = Math.min(info.width - 1, Math.floor(w.x + (w.w * (i % 12 + 0.5)) / 12));
          const y = Math.min(info.height - 1, Math.floor(w.y + (w.h * (Math.floor(i / 12) + 0.5)) / 5));
          const at = (y * info.width + x) * 3;
          all.push(ratio(lum(w.c), lum([data[at], data[at + 1], data[at + 2]])));
        }
        all.sort((a, b) => a - b);
        worst.push([all[3], w.big ? 3 : 4.5, path, spot, width, w.t]);
      }
    }
    await tab.close();
  }
}
await Promise.all([1, 2, 3, 4, 5].map(work));
await browser.close();
const bad = worst.filter(([r, need]) => r < need).sort((a, b) => a[0] - b[0]);
console.log(`${worst.length} pieces of text, ${bad.length} too faint, lowest ${Math.min(...worst.map((w) => w[0])).toFixed(2)}`);
for (const [r, need, ...rest] of bad.slice(0, 25)) console.log(r.toFixed(2), `(needs ${need})`, rest.join(' | '));
process.exitCode = bad.length ? 1 : 0;
