import { marked } from 'marked';

/** Release notes as a page. Each version has its own h2, so headings inside go below it. */
export const html = (text: string) =>
  (marked.parse(text.replace(/^\*\*(.+)\*\*$/gm, '### $1'), { async: false }) as string).replace(/<(\/?)h[1-3]/g, '<$1h3');

/** One line of them, without a paragraph around it. */
export const line = (text: string) => marked.parseInline(text, { async: false }) as string;
