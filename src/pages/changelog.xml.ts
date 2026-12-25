import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { html } from '../data/markdown';
import { RELEASE_LIST, path } from '../data/site';

export const GET: APIRoute = ({ site }) => {
  const at = (to: string) => new URL(path(to), site).href;
  return rss({
    title: 'Skylight Control releases',
    description: 'What changed in each version of Skylight Control.',
    site: at('/changelog/'),
    trailingSlash: false,
    items: RELEASE_LIST.map((r) => ({ title: r.name, link: at(`/changelog/#${r.tag}`), pubDate: new Date(r.date), content: html(r.body) })),
    customData: '<language>en</language>',
  });
};
