import type { APIRoute } from 'astro';
import releases from '../data/releases.json';

/** What this site knows of the releases. scripts/news.mjs compares it with GitHub. */
export const GET: APIRoute = () => new Response(JSON.stringify(releases), { headers: { 'Content-Type': 'application/json' } });
