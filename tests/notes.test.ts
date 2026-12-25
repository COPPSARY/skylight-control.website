import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { html } from '../src/data/markdown.ts';

const releases = JSON.parse(readFileSync(new URL('../src/data/releases.json', import.meta.url), 'utf8'));

test('release notes keep the order of headings on the page', () => {
  assert.equal(html('**Before you install**').trim(), '<h3>Before you install</h3>');
  assert.match(html('# One\n## Two'), /<h3>One<\/h3>\s*<h3>Two<\/h3>/);
  for (const r of releases) assert.doesNotMatch(html(r.body), /<h[12]/, r.tag);
});

test('the newest release has its file and a checksum', () => {
  assert.match(releases[0].file.sha256, /^[0-9a-f]{64}$/);
  assert.ok(releases[0].file.size > 1e6);
});
