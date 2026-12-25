// Checks the site that visitors get, after publishing.
//   node scripts/live.mjs <address of the site> [number of the run that built it]
import { setTimeout as wait } from 'node:timers/promises';

const base = process.argv[2].replace(/\/$/, '');
const run = process.argv[3];
const get = (address) => fetch(address, { signal: AbortSignal.timeout(15000) });

/** Tries until it works or the time is up, as a new page takes a while to reach everyone. */
async function until(end, what) {
  for (;;) {
    try {
      return await what();
    } catch (error) {
      if (Date.now() > end) throw error;
      await wait(10000);
    }
  }
}

await until(Date.now() + 5 * 60000, async () => {
  // A new address each time, so no saved copy answers.
  const page = await get(`${base}/?check=${Date.now()}`);
  if (!page.ok) throw new Error(`The home page answers ${page.status}`);
  if (run && !(await page.text()).includes(`<meta name="build" content="${run}"`)) throw new Error('The site still shows an older build');
});
const list = async (address) => {
  const answer = await get(address);
  if (!answer.ok) throw new Error(`${address} answers ${answer.status}`);
  return [...(await answer.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
};
const soon = Date.now() + 60000;
const pages = await until(soon, async () => (await Promise.all((await list(`${base}/sitemap-index.xml`)).map(list))).flat());
if (!pages.length) throw new Error('The sitemap is empty');
await Promise.all([...pages, `${base}/changelog.xml`].map((p) => until(soon, async () => {
  const { status } = await get(p);
  if (status !== 200) throw new Error(`${p} answers ${status}`);
})));
console.log(`${pages.length} pages and the feed are there`);
