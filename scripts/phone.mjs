// Looks for things that stick out or lie on each other on phones, all the way down every page.
//   node scripts/phone.mjs [base address]     pictures go to .shots/phone
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://127.0.0.1:4321/skylight-control.website';
const pages = ['/', '/features/', '/skylight/', '/compatibility/', '/faq/', '/download/', '/safety/', '/lightweight/', '/privacy/', '/changelog/'];
const sizes = [[320, 568], [360, 740], [390, 664], [430, 932], [768, 1024], [844, 390]];
mkdirSync('.shots/phone', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const jobs = sizes.flatMap(([w, h]) => pages.map((p) => [p, w, h]));
const found = new Map();
await Promise.all([1, 2, 3, 4, 5].map(async () => {
  for (let job; (job = jobs.shift()); ) {
    const [p, width, height] = job;
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    await context.addInitScript(() => sessionStorage.setItem('seen', '1'));
    const t = await context.newPage();
    await t.goto(base + p);
    await t.waitForTimeout(p === '/' ? 1500 : 500);
    const high = await t.evaluate(() => document.documentElement.scrollHeight);
    const steps = p === '/' ? Math.ceil(high / height / 0.9) : 1;
    for (let i = 0; i < steps; i++) {
      await t.evaluate((y) => scrollTo(0, y), i * height * 0.9);
      await t.waitForTimeout(p === '/' ? 650 : 100);
      const bad = await t.evaluate((w) => {
        const out = [];
        if (innerWidth !== w) out.push(`page is ${innerWidth} wide`);
        const sw = document.documentElement.scrollWidth;
        if (sw > w) out.push(`scrolls to ${sw}`);
        for (const e of document.querySelectorAll('main *, footer *, #panel *, #bar *')) {
          if (e.closest('.visually-hidden, .panes, svg, [hidden], .ctlcard, .task, .board, .word, .hero .name') || e.closest('#panel') && getComputedStyle(document.querySelector('#panel')).visibility === 'hidden') continue;
          if (e.closest('#menu') && document.querySelector('#bar').dataset.view !== 'menu') continue;
          const r = e.getBoundingClientRect();
          const s = getComputedStyle(e);
          if (!r.width || s.visibility === 'hidden' || s.opacity === '0') continue;
          const name = `${e.closest('section')?.id ?? ''} ${e.tagName.toLowerCase()}.${String(e.className).slice(0, 24)}`;
          if (r.right > w + 1 || r.left < -1) out.push(`${name} sticks out ${Math.round(Math.max(r.right - w, -r.left))}`);
          if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && s.display !== 'inline' && !e.closest('.desk, .megs, .fans, #bar, .hero h1') && !e.matches('.hero') && !e.matches('code')) out.push(`${name} holds ${e.scrollWidth} in ${e.clientWidth}`);
        }
        const panel = document.querySelector('#panel');
        if (panel && getComputedStyle(panel).visibility !== 'hidden' && panel.offsetWidth && w <= 960) {
          const top = panel.getBoundingClientRect().top;
          for (const e of document.querySelectorAll('.stage h2, .tell > *, .fans figcaption, .chips figcaption')) {
            const r = e.getBoundingClientRect();
            if (r.bottom > top + 2 && r.top < innerHeight - 14) out.push(`the panel lies on ${e.closest('section').id} ${e.tagName.toLowerCase()} by ${Math.round(r.bottom - top)}`);
          }
        }
        return out;
      }, width);
      for (const b of bad) found.set(`${width} ${p} ${b}`, (found.get(`${width} ${p} ${b}`) ?? 0) + 1);
    }
    if (p !== '/') await t.screenshot({ path: `.shots/phone/${width}${p.replaceAll('/', '-')}.png`, fullPage: true });
    await context.close();
  }
}));
await browser.close();
for (const [k, n] of [...found].sort()) console.log(n, k);
console.log(found.size ? `${found.size} faults` : 'nothing sticks out');
process.exitCode = found.size ? 1 : 0;
