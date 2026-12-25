// Saves the app's GitHub releases for the changelog and the download page.
// If that fails on GitHub, nothing is published: the saved copy may be older than
// what the site shows now. On your own computer the saved copy stays in use.
import { writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

/** The first version with this name. What came before was another program. */
const FIRST = 'v0.2.0';
/** The download page is about this file, so the newest release needs it. */
const FILE = 'SkylightControlSetup.exe';
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'website-build' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

/** What the site says would not fit this release. Asking again does not help. */
class Unfit extends Error {}

async function save() {
  const answer = await fetch('https://api.github.com/repos/COPPSARY/skylight-control/releases?per_page=50', { headers, signal: AbortSignal.timeout(15000) });
  if (!answer.ok) throw new Error(`GitHub said ${answer.status}`);
  const list = (await answer.json())
    .filter((r) => !r.draft && !r.prerelease && r.tag_name.localeCompare(FIRST, 'en', { numeric: true }) >= 0)
    .map((r) => {
      const a = r.assets.find((a) => a.name === FILE);
      return {
        tag: r.tag_name, name: r.name, date: r.published_at, url: r.html_url, body: r.body.replace(/\r/g, ''),
        file: a ? { name: FILE, size: a.size, sha256: a.digest?.replace('sha256:', '') ?? '' } : null,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!list[0]) throw new Error('GitHub listed no releases');
  if (!list[0].file?.sha256) throw new Unfit(`${list[0].tag} has no ${FILE}, or GitHub has no checksum for it`);
  writeFileSync(new URL('../src/data/releases.json', import.meta.url), JSON.stringify(list, null, 2) + '\n');
  console.log(`Saved ${list.length} releases, newest ${list[0].tag}`);
}

for (let left = 2; ; left--) {
  try {
    await save();
    break;
  } catch (error) {
    if (left && !(error instanceof Unfit)) {
      await wait(3000);
      continue;
    }
    if (process.env.CI) {
      console.error(`::error::${error.message}`);
      process.exitCode = 1;
    } else console.warn(`Kept the saved releases: ${error.message}`);
    break;
  }
}
