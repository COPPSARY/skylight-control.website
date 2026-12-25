// Run after `npm run releases`: does the published site know the same releases?
// Prints "same", or a short name of what is new, which stays the same until the
// releases change again.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [site] = process.argv.slice(2);
const now = JSON.stringify(JSON.parse(readFileSync(new URL('../src/data/releases.json', import.meta.url), 'utf8')));
// The question mark part keeps GitHub from sending a copy that is a few minutes old.
const answer = await fetch(`${site.replace(/\/$/, '')}/releases.json?at=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
// 404: the site was published before it had this file.
if (!answer.ok && answer.status !== 404) throw new Error(`The site said ${answer.status}`);
const live = answer.ok ? JSON.stringify(await answer.json()) : '';
console.log(live === now ? 'same' : `${JSON.parse(now)[0].tag} ${createHash('sha256').update(now).digest('hex').slice(0, 8)}`);
