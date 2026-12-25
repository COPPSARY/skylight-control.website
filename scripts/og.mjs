// Makes the pictures shown when a page is shared, and the icon for phones.
// Needs the site running: npm run dev, then npm run og
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:4321/skylight-control.website';
const under = 'Skylight Control, one small panel for your laptop';
const pages = {
  home: ['/', 'Skylight<br>Control', 'Let some air in. One small panel for your laptop'],
  features: ['/features/', 'Everything<br>it can do', under],
  skylight: ['/skylight/', 'The window,<br>and the air', 'Skylight Control works with Skylight'],
  compatibility: ['/compatibility/', 'Is it<br>yours?', under],
  download: ['/download/', 'Open the<br>window', 'Skylight Control for Windows, free and open source'],
  faq: ['/faq/', 'Questions,<br>answered', under],
  safety: ['/safety/', 'It asks before<br>it acts', under],
  lightweight: ['/lightweight/', 'About 9 MB,<br>most of the day', under],
  privacy: ['/privacy/', 'What stays,<br>what leaves', under],
  changelog: ['/changelog/', 'What changed,<br>and when', under],
};
mkdirSync('public/og', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const jobs = Object.entries(pages);
await Promise.all([1, 2, 3].map(async () => {
  for (let job; (job = jobs.shift()); ) {
    const [name, [path, title, line]] = job;
    const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await tab.addInitScript(() => sessionStorage.setItem('seen', '1'));
    // The panel comes from the home page, so every picture starts there.
    await tab.goto(base + path);
    await tab.waitForTimeout(2200);
    await tab.evaluate(([title, line]) => {
      document.querySelector('footer').remove();
      const panel = document.querySelector('#panel');
      if (panel) {
        document.body.append(panel);
        panel.style.cssText += ';right:44px;bottom:44px';
        document.querySelector('#bar').remove();
      }
      document.querySelector('main').innerHTML = `<div style="position:fixed;left:60px;bottom:52px"><div style="font-size:${panel ? 150 : 124}px;font-weight:660;letter-spacing:-.055em;line-height:.9">${title}</div><div style="font-size:${panel ? 28 : 32}px;font-weight:600;letter-spacing:-.02em;margin-top:32px;max-width:${panel ? 680 : 1100}px">${line}</div></div>`;
      document.documentElement.style.overflow = 'hidden';
    }, [title, line]);
    await tab.waitForTimeout(500);
    await tab.screenshot({ path: `public/og/${name}.png` });
    await tab.close();
  }
}));
const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
// Phones round the corners themselves.
await icon.setContent(`<style>*{margin:0}svg{display:block;width:180px;height:180px}</style>${readFileSync('public/logo.svg', 'utf8')}`);
await icon.screenshot({ path: 'public/icon-180.png', omitBackground: false });
await browser.close();
