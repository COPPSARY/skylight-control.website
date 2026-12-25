// Uses the built site like a visitor would. First: npm run build && npm run preview -- --port 4322
//   node scripts/e2e.mjs [base address]
import assert from 'node:assert/strict';
import { AxeBuilder } from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import config from '../astro.config.mjs';

const base = process.argv[2] ?? `http://localhost:4322${config.base}`;
const HOME = config.site + config.base;
const PAGES = ['/', '/features/', '/skylight/', '/compatibility/', '/faq/', '/download/', '/safety/', '/lightweight/', '/privacy/', '/changelog/'];
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const browser = await chromium.launch({ channel: 'chrome' });
const tests = [];
const test = (name, run, options = {}) => tests.push({ name, run, options });
const until = (t, want) => t.waitForFunction((w) => document.querySelector('#bar').dataset.view === w, want);
const ready = (t) => t.waitForSelector('#bar.ready', { state: 'attached' });
/** To a scene of the home page, once its scripts are there. */
const go = async (t, id) => {
  await t.waitForFunction(() => document.querySelector('.chart .line')?.getAttribute('d'));
  await t.evaluate((q) => {
    const b = document.querySelector(q);
    scrollTo(0, b.getBoundingClientRect().top + scrollY + Math.max(0, b.offsetHeight - innerHeight) * 0.7);
  }, id);
  await t.waitForFunction((q) => document.documentElement.dataset.part === (q.startsWith('#') ? q.slice(1) : ''), id);
  await t.waitForTimeout(700);
};
const home = async (t) => { await t.goto(`${base}/`); await ready(t); };
const checked = (t, row) => t.getAttribute(`[data-row=${row}] [aria-checked=true]`, 'data-to');

test('hover opens the menu, leaving closes it', async (t) => {
  await t.goto(`${base}/features/`);
  await ready(t);
  await t.mouse.move(720, 34);
  await until(t, 'menu');
  await t.mouse.move(720, 700);
  await until(t, '');
});
test('a link changes the page and keeps the wind and the menu', async (t) => {
  await home(t);
  await t.evaluate(() => { document.querySelector('#bar').mark = 7; document.querySelector('#wind').mark = 8; });
  await t.mouse.move(720, 34);
  await until(t, 'menu');
  await t.click('#menu a:has-text("Download")');
  await t.waitForURL('**/download/');
  await t.waitForFunction(() => document.documentElement.dataset.ink === 'dark');
  assert.deepEqual(await t.evaluate(() => [document.querySelector('#bar').mark, document.querySelector('#wind').mark]), [7, 8]);
  assert.equal(await t.textContent('.where'), 'Download');
  assert.equal(await t.getAttribute('#menu a[aria-current]', 'href'), `${config.base}/download/`);
  await t.goBack();
  await t.waitForURL(`${base}/`);
  await t.waitForFunction(() => document.querySelector('.where').textContent === 'Home' && document.documentElement.dataset.ink === 'light');
});
test('the keyboard opens and closes the menu', async (t) => {
  await t.goto(`${base}/faq/`);
  await ready(t);
  await t.focus('.pill');
  await t.keyboard.press('Enter');
  await until(t, 'menu');
  assert.ok(await t.evaluate(() => document.activeElement.textContent.includes('Home')));
  await t.keyboard.press('Escape');
  await until(t, '');
  assert.ok(await t.evaluate(() => document.activeElement.className.includes('pill')));
});
test('touch opens and closes the menu', async (t) => {
  await t.goto(`${base}/download/`);
  await ready(t);
  await t.tap('.pill');
  await until(t, 'menu');
  await t.touchscreen.tap(200, 780);
  await until(t, '');
  await t.tap('.pill');
  await until(t, 'menu');
  await t.tap('#menu a:has-text("Laptops")');
  await t.waitForURL('**/compatibility/');
}, PHONE);
test('the panel sets the mode by click, by drag and by keyboard', async (t) => {
  await home(t);
  await t.waitForTimeout(1200);
  await t.click('[data-row=mode] [data-to=turbo]');
  assert.equal(await checked(t, 'mode'), 'turbo');
  assert.equal(await t.evaluate(() => document.documentElement.dataset.mode), 'turbo');
  const seg = await t.locator('[data-row=mode] .seg').boundingBox();
  await t.mouse.move(seg.x + seg.width * 0.83, seg.y + 17);
  await t.mouse.down();
  await t.mouse.move(seg.x + seg.width * 0.5, seg.y + 17, { steps: 6 });
  await t.mouse.move(seg.x + seg.width * 0.17, seg.y + 17, { steps: 6 });
  await t.mouse.up();
  assert.equal(await checked(t, 'mode'), 'silent');
  await t.focus('[data-row=mode] [aria-checked=true]');
  await t.keyboard.press('ArrowRight');
  assert.equal(await checked(t, 'mode'), 'balanced');
});
test('the keys 3, 4 and 5 do what M3, M4 and Fn + F5 do', async (t) => {
  await home(t);
  await t.waitForTimeout(1200);
  await t.keyboard.press('5');
  await until(t, 'tell');
  assert.match(await t.textContent('#bar .tell'), /Turbo/);
  await t.keyboard.press('3');
  assert.match(await t.textContent('#bar .tell'), /Muted/);
  await t.keyboard.press('4');
  await t.waitForFunction(() => getComputedStyle(document.querySelector('#panel')).visibility === 'hidden');
  await t.keyboard.press('4');
  await t.waitForFunction(() => getComputedStyle(document.querySelector('#panel')).visibility === 'visible');
});
test('Eco asks first: no changes nothing, yes puts the lights out', async (t) => {
  await home(t);
  await go(t, '#graphics');
  await t.click('#eco');
  await t.waitForSelector('.sheet:not([hidden])');
  await t.click('#ask-no');
  assert.equal(await checked(t, 'gpu'), 'standard');
  await t.click('#eco');
  await t.click('#ask-yes');
  await t.waitForSelector('.chips[data-gpu=eco]');
  assert.equal(await checked(t, 'gpu'), 'eco');
});
test('a point of the fan curve can be dragged, and its neighbours give way', async (t) => {
  await home(t);
  await go(t, '#curve');
  const values = () => t.evaluate(() => [...document.querySelectorAll('.chart circle')].map((c) => Number(c.getAttribute('aria-valuenow'))));
  const point = await t.locator('.chart circle').nth(3).boundingBox();
  const box = await t.locator('.chart').boundingBox();
  await t.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
  await t.mouse.down();
  await t.mouse.move(point.x + point.width / 2, box.y + box.height * 0.25, { steps: 8 });
  await t.mouse.up();
  const now = await values();
  assert.ok(now[3] > 70, `${now}`);
  assert.deepEqual(now, [...now].sort((a, b) => a - b));
  await t.focus('.chart circle >> nth=7');
  for (let i = 0; i < 12; i++) await t.keyboard.press('PageDown');
  assert.equal((await values())[7], 31, 'not below the firmware');
  await t.locator('#heat').fill('90');
  assert.match(await t.textContent('#heat-fan'), /^3\d?1?%|31%$/);
});
test('the battery stops at the limit', async (t) => {
  await home(t);
  await go(t, '#battery');
  await t.click('[data-row=limit] [data-to="60"]');
  await t.waitForFunction(() => document.querySelector('#level').textContent === '60');
  await t.click('[data-row=limit] [data-to="80"]');
  await t.waitForFunction(() => document.querySelector('#level').textContent === '80');
});
test('the keyboard takes colour, effect, level and typing', async (t) => {
  await home(t);
  await go(t, '#keys');
  await t.click('[data-colour="#ff2d55"]');
  assert.equal(await t.evaluate(() => document.documentElement.style.getPropertyValue('--key')), '#ff2d55');
  await t.click('.effects [data-effect=Rainbow]');
  assert.equal(await t.getAttribute('.board', 'data-effect'), 'Rainbow');
  assert.equal(await t.textContent('#effect'), 'Rainbow');
  await t.click('[data-row=keys] [data-to=high]');
  await t.waitForSelector('.board[data-level=high]');
  await t.keyboard.down('g');
  assert.equal(await t.locator('.board .down').textContent(), 'G');
  await t.keyboard.up('g');
  assert.equal(await t.locator('.board .down').count(), 0);
});
test('messages go to the island with Skylight and to the pill without', async (t) => {
  await t.goto(`${base}/skylight/`);
  await ready(t);
  await t.locator('.together').scrollIntoViewIfNeeded();
  await t.click('[data-press=mic]');
  await t.waitForFunction(() => /Muted/.test(document.querySelector('.island .alert').textContent));
  assert.equal(await t.textContent('.ownpill'), '');
  await t.click('.both');
  await t.waitForTimeout(500);
  await t.click('[data-press=mic]');
  await t.waitForFunction(() => /Unmuted/.test(document.querySelector('.ownpill').textContent));
  await t.click('[data-press=card]');
  await t.waitForSelector('.island.card');
  await t.waitForTimeout(500);
  await t.click('.ctlcard [data-mode="1"]');
  assert.match(await t.textContent('.ctlcard'), /Turbo.*5400 rpm/s);
});
test('110 blocks become 23', async (t) => {
  await home(t);
  await go(t, '#weight');
  await t.waitForFunction(() => document.querySelector('#megs').textContent === '23');
  assert.equal(await t.locator('.megs i:not(.gone)').count(), 23);
});
test('the first visit opens, and then nothing covers the page', async (t) => {
  await t.goto(`${base}/`);
  assert.equal(await t.locator('.panes.open').count(), 1);
  // A busy build machine takes longer than the animation does.
  await t.waitForFunction(() => document.querySelector('.panes').getAnimations({ subtree: true }).every((a) => a.playState === 'finished'), null, { timeout: 15000 });
  assert.equal(await t.evaluate(() => [...document.querySelectorAll('.panes i')].map((i) => i.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < innerHeight).length), 0);
}, { fresh: true });
test('copying says so', async (t) => {
  await t.goto(`${base}/download/`);
  await ready(t);
  await t.locator('[data-copy]').nth(1).click();
  await until(t, 'tell');
  assert.match(await t.textContent('#bar .tell'), /Copied/);
  assert.match(await t.evaluate(() => navigator.clipboard.readText()), /^[0-9a-f]{64}$/);
}, { permissions: ['clipboard-read', 'clipboard-write'] });
test('a model leads to its reports', async (t) => {
  await t.goto(`${base}/compatibility/`);
  await ready(t);
  await t.selectOption('#model', 'ROG Flow X13');
  assert.match(decodeURIComponent((await t.getAttribute('#find', 'href')).replaceAll('+', ' ')), /is:issue "ROG Flow X13"/);
  assert.match(await t.getAttribute('#share', 'href'), /ROG\+Flow\+X13/);
});
for (const [width, height] of [[360, 640], [390, 844]]) {
  test(`the scenes fit a phone of ${width} by ${height}`, async (t) => {
    await home(t);
    for (const id of ['modes', 'curve', 'graphics', 'battery', 'keys', 'together', 'weight']) {
      await go(t, `#${id}`);
      const wrong = await t.evaluate((i) => {
        const edge = (e) => e.getBoundingClientRect();
        const [show, title, tell] = [':scope > :not(h2, .tell)', 'h2', '.tell'].map((q) => edge(document.querySelector(`#${i} .stage`).querySelector(q)));
        const panel = document.querySelector('#panel');
        const floor = getComputedStyle(panel).display === 'none' || getComputedStyle(panel).visibility === 'hidden' ? innerHeight : edge(panel).top;
        return [show.bottom > title.top + 4 && 'the picture is on the title', title.bottom > tell.top + 4 && 'the title is on the text', tell.bottom > floor + 1 && `the text ends ${Math.round(tell.bottom - floor)} px too low`].filter(Boolean);
      }, id);
      assert.deepEqual(wrong, [], id);
    }
  }, { ...PHONE, viewport: { width, height } });
}
test('no page is wider than the screen', async (t) => {
  for (const p of PAGES) {
    await t.goto(base + p);
    await ready(t);
    for (let y = 0, high = await t.evaluate(() => document.documentElement.scrollHeight); y < high; y += 640) {
      assert.deepEqual(await t.evaluate((to) => { scrollTo(0, to); return [innerWidth, document.documentElement.scrollWidth]; }, y), [360, 360], `${p} at ${y}`);
      await t.waitForTimeout(p === '/' ? 200 : 20);
    }
    const wide = await t.evaluate(() => [...document.querySelectorAll('main *, footer *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.visually-hidden, .panes, .stage, .desk, .hero .name')).map((e) => e.outerHTML.slice(0, 80)));
    assert.deepEqual(wide.slice(0, 3), [], p);
  }
}, { ...PHONE, viewport: { width: 360, height: 640 } });
test('calm visitors get a calm page', async (t) => {
  await home(t);
  await t.waitForTimeout(1500);
  assert.equal(await t.locator('.panes.open').count(), 0);
  const wind = () => t.evaluate(() => document.querySelector('#wind canvas').toDataURL().length);
  assert.equal(await wind(), await wind());
  assert.equal(await t.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().duration > 100).length), 0);
}, { reducedMotion: 'reduce' });
test('everything is there without scripts', async (t) => {
  await t.goto(`${base}/`);
  assert.ok(await t.isVisible('#menu a:has-text("Download")'));
  assert.ok(await t.isVisible('h1'));
  assert.equal(await t.isVisible('#panel'), false);
  await t.click('#menu a:has-text("Questions")');
  await t.waitForURL('**/faq/');
}, { javaScriptEnabled: false });
test('every page has its own words, and every link leads somewhere', async (t) => {
  const seen = new Set();
  const links = new Set();
  const outside = new Set();
  for (const p of PAGES) {
    await t.goto(base + p);
    const page = await t.evaluate(() => ({
      title: document.title, says: document.querySelector('meta[name=description]').content, h1: document.querySelectorAll('h1').length,
      at: document.querySelector('link[rel=canonical]').href, picture: document.querySelector('meta[property="og:image"]').content,
      links: [...document.querySelectorAll('a[href]')].map((a) => a.href), text: document.body.innerText,
    }));
    assert.equal(page.h1, 1, p);
    assert.equal(page.at, HOME + p);
    assert.ok(page.title.length <= 70 && page.says.length <= 175, `${p}: ${page.title.length}, ${page.says.length}`);
    assert.ok(!seen.has(page.title), p);
    seen.add(page.title);
    assert.doesNotMatch(page.text, /G-Helper|Armoury|SignPath|\u2014/i, p);
    links.add(page.picture.replace(HOME, base));
    for (const l of page.links) (l.startsWith(base) ? links : outside).add(l.split('#')[0]);
  }
  await Promise.all([...links].map(async (l) => assert.equal((await fetch(l)).status, 200, l)));
  if (process.env.OUTSIDE) {
    for (const l of outside) {
      const { status } = await fetch(l, { headers: { 'User-Agent': 'website-build' } }).catch((e) => ({ status: e.message }));
      if (status !== 200) console.log(`      ${status} ${l}`);
    }
  }
});
for (const [name, options] of [['a computer', {}], ['a phone', PHONE]]) {
  test(`nothing keeps people out, on ${name}`, async (t) => {
    for (const p of PAGES) {
      await t.goto(base + p);
      await ready(t);
      await t.waitForTimeout(p === '/' ? 1500 : 300);
      const { violations } = await new AxeBuilder({ page: t }).disableRules(['color-contrast']).analyze();
      assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`), [], p);
    }
  }, options);
}

const only = process.env.ONLY;
const jobs = tests.filter((t) => !only || t.name.includes(only));
let failed = 0;
mkdirSync('.shots', { recursive: true });
// GitHub's machines draw the page without a graphics card, so fewer at once there.
await Promise.all((process.env.CI ? [1, 2] : [1, 2, 3, 4]).map(async () => {
  for (let job; (job = jobs.shift()); ) {
    const { fresh, ...options } = job.options;
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
    if (!fresh) await context.addInitScript(() => { try { sessionStorage.setItem('seen', '1'); } catch {} });
    const t = await context.newPage();
    t.setDefaultTimeout(20000);
    const errors = [];
    t.on('pageerror', (e) => errors.push(e.message));
    t.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    try {
      await job.run(t);
      assert.deepEqual(errors, [], 'errors on the page');
      console.log(`ok    ${job.name}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  ${job.name}\n      ${String(error.message).split('\n').slice(0, 14).join('\n      ')}`);
      await t.screenshot({ path: `.shots/fail-${job.name.replace(/\W+/g, '-')}.png` }).catch(() => {});
    }
    await context.close();
  }
}));
await browser.close();
if (failed) {
  console.log(`${failed} failed`);
  process.exitCode = 1;
}
