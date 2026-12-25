// Takes pictures of the running site, to look at them.
//   node scripts/shots.mjs [phone|laptop|wide] [path#section ...]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const base = process.env.SITE ?? 'http://127.0.0.1:4321/skylight-control.website';
const [size = 'laptop', ...asked] = process.argv.slice(2);
const viewport = { phone: { width: 390, height: 844 }, laptop: { width: 1440, height: 900 }, wide: { width: 1920, height: 1080 }, small: { width: 360, height: 640 } }[size];
const all = asked.length ? asked : ['/', '/#modes', '/#curve', '/#graphics', '/#battery', '/#keys', '/#together', '/#weight', '/#laptops', '/#last'];
mkdirSync('.shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const jobs = [...all];
await Promise.all([1, 2, 3].map(async () => {
  for (let job; (job = jobs.shift()); ) {
    // Git Bash puts its own folder before an address.
    const [path, part] = job.replace(/^[A-Z]:.*?Git(?=\/)/, '').split('#');
    const tab = await browser.newPage({ viewport, hasTouch: size === 'phone', isMobile: size === 'phone' || size === 'small' });
    tab.on('pageerror', (e) => console.log(job, 'ERROR', e.message));
    tab.on('console', (m) => m.type() === 'error' && console.log(job, 'console:', m.text()));
    await tab.addInitScript(() => sessionStorage.setItem('seen', '1'));
    await tab.goto(base + path);
    await tab.waitForTimeout(900);
    if (part) {
      await tab.evaluate((p) => {
        const el = document.querySelector(Number.isNaN(+p) ? (p === 'last' ? '.last' : `#${p}`) : 'main');
        const to = Number.isNaN(+p) ? el.getBoundingClientRect().top + scrollY + Math.max(0, el.offsetHeight - innerHeight) * 0.75 : +p * innerHeight;
        scrollTo(0, to);
      }, part);
    }
    await tab.waitForTimeout(2600);
    const name = `${size}${path.replaceAll('/', '-')}${part ?? ''}`.replace(/-$/, '');
    await tab.screenshot({ path: `.shots/${name}.png` });
    const wide = await tab.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) console.log(job, `${wide} px too wide`);
    await tab.close();
  }
}));
await browser.close();
