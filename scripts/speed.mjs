// Lighthouse for phones, one page after the other, on the built site.
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import lighthouse from 'lighthouse';

const base = 'http://localhost:4322/skylight-control.website';
const pages = process.argv.length > 2 ? process.argv.slice(2).map((p) => p.replace(/^[A-Z]:.*?Git(?=\/)/, '')) : ['/', '/features/', '/download/'];
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${process.env.TEMP}/lh-${process.pid}`, 'about:blank'], { stdio: 'ignore' });
await wait(1500);
for (const p of pages) {
  const { lhr } = await lighthouse(base + p, { port: 9333, logLevel: 'error', output: 'json' });
  const score = Object.values(lhr.categories).map((c) => `${c.title} ${Math.round(c.score * 100)}`).join(', ');
  const times = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift'].map((a) => `${a} ${lhr.audits[a].displayValue}`).join(', ');
  console.log(`${p}\n  ${score}\n  ${times}`);
  for (const a of Object.values(lhr.audits)) if (a.score !== null && a.score < 0.9 && !['informative', 'manual'].includes(a.scoreDisplayMode)) console.log('   -', a.id, a.displayValue ?? '', a.id === 'color-contrast' ? a.details.items.map((i) => i.node.snippet + ' ' + i.node.explanation).join('\n') : '');
}
chrome.kill();
