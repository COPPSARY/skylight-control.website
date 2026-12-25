import releases from './releases.json';

export const REPO = 'https://github.com/COPPSARY/skylight-control';
export const RELEASES = `${REPO}/releases`;
export const ISSUES = `${REPO}/issues`;
export const SPONSOR = 'https://github.com/sponsors/COPPSARY';
export const LICENSE = `${REPO}/blob/main/LICENSE`;
export const MATRIX = `${REPO}/blob/main/COMPATIBILITY.md`;

export interface Release { tag: string; name: string; date: string; url: string; body: string; file: { name: string; size: number; sha256: string } | null }
export const RELEASE_LIST = releases as Release[];
export const LATEST = RELEASE_LIST[0]!;
export const VERSION = LATEST.tag.replace(/^v/, '');
/** The file itself. It is of the version shown, so the checksum always fits. */
export const FILE = { ...LATEST.file!, url: `${REPO}/releases/download/${LATEST.tag}/${LATEST.file!.name}`, mb: `${(LATEST.file!.size / 1e6).toFixed(1)} MB` };

/** Megabytes, measured on the release build on Windows 11. */
export const MEMORY = { tray: 9, open: 23, before: 110, disk: 4.8 };
/** The laptop every control was tried on. */
export const TESTED = 'ROG Zephyrus M16 (GU604VI)';

/** The app at the top of the screen that this one works with. */
export const SKYLIGHT = 'https://coppsary.github.io/skylight.website/';
/** The first version of Skylight that takes plugins and alerts. Set it when that
 *  version is out, such as '0.9.0'. Until then the site says "the next Skylight". */
export const SKYLIGHT_SINCE = '';
export const NEEDED = SKYLIGHT_SINCE ? `Skylight ${SKYLIGHT_SINCE} or newer` : 'the next version of Skylight';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Address of a page on this site: path('/features/'). */
export const path = (to: string) => base + to;

export const PAGES = [
  { to: '/', name: 'Home', note: 'Start here', icon: 'mark' },
  { to: '/features/', name: 'Features', note: 'Everything it does', icon: 'mixer' },
  { to: '/skylight/', name: 'With Skylight', note: 'Better together', icon: 'layers' },
  { to: '/compatibility/', name: 'Laptops', note: 'Is yours on the list?', icon: 'screen' },
  { to: '/faq/', name: 'Questions', note: 'And their answers', icon: 'prompt' },
  { to: '/download/', name: 'Download', note: 'Get it running', icon: 'download' },
] as const;

export const MORE = [
  { name: 'Skylight', note: 'An island for the top of your screen', to: SKYLIGHT },
  { name: 'Motify', note: 'Animated ads and explainers', to: 'https://app.motify.video' },
  { name: 'Subshell', note: 'A home for AI coding agents', to: 'https://coppsary.github.io/subshell/' },
] as const;
