import { SUMMARIES } from '../data/summaries';
import { dachUrl, englishUrl, pdfUrl } from './sichaLinks';
import { ALL_SICHOS, sichaDetails, sichaPath, type SichaEntry } from './sichaPage';
import { SITE_URL } from './site';

// Runs only during the build (vite.config.ts). Turns the built home page into a page for
// every sicha, so Google and link previews see its own words; the app then takes over.

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const link = (entry: SichaEntry) =>
  `<a class="underline" href="${sichaPath(entry.sicha.id)}">${escape(sichaDetails(entry).name)}, Volume ${entry.volId}</a>`;

function swap(html: string, pattern: RegExp, replacement: string) {
  if (!pattern.test(html)) throw new Error(`Sicha pages: ${pattern} is missing from index.html`);
  return html.replace(pattern, () => replacement);
}

function sichaHtml(home: string, entry: SichaEntry) {
  const { sicha, volId } = entry;
  const d = sichaDetails(entry);
  const url = SITE_URL.replace(/\/$/, '') + sichaPath(sicha.id);
  const summary = SUMMARIES[sicha.id];
  const title = escape(d.pageTitle);
  const description = escape(`${summary ? `${summary} ` : ''}${d.place} (${sicha.title}), with ${d.offers}.`);
  const english = englishUrl(sicha);

  const body = `
      <main class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <h1 class="font-serif text-3xl font-semibold">${escape(d.name)} <span lang="he" dir="rtl">${escape(sicha.title)}</span></h1>
        <p class="mt-2">${d.place} · ${d.length}</p>
        <p class="mt-4">${escape(summary ?? `Learn it here with ${d.offers}.`)}</p>
        <p class="mt-4"><a class="underline" href="${pdfUrl(sicha)}">The original (PDF)</a> · <a class="underline" href="${escape(dachUrl(sicha, volId))}">AI summary on Dach</a>${english ? ` · <a class="underline" href="${escape(english)}">${d.hasShiur ? 'English translation and shiur' : 'English translation'}</a>` : ''}${d.shiur ? ` · <a class="underline" href="${escape(d.shiur)}">Audio shiur</a>` : ''}</p>
        <p class="mt-4">${[d.previous, d.next].filter((e) => e !== null).map(link).join(' · ')}</p>
        ${d.more.length ? `<h2 class="mt-6 font-semibold">More sichos on ${escape(d.bookName)}</h2><ul>${d.more.map((e) => `<li>${link(e)}</li>`).join('')}</ul>` : ''}
        <p class="mt-6"><a class="underline" href="/">All of Likkutei Sichos, on your own bookshelf</a></p>
      </main>
    `;

  let html = home;
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = swap(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${description}" />`);
  html = swap(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  html = swap(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  for (const name of ['property="og', 'name="twitter']) {
    html = swap(html, new RegExp(`<meta ${name}:title"[^>]*>`), `<meta ${name}:title" content="${title}" />`);
    html = swap(html, new RegExp(`<meta ${name}:description"[^>]*>`), `<meta ${name}:description" content="${description}" />`);
  }
  return swap(html, /(?<=<div id="root">)[\s\S]*?(?=<\/div>\s*<\/body>)/, body);
}

export function sichaFiles(home: string) {
  const pages = ALL_SICHOS.map((entry) => ({ path: `${sichaPath(entry.sicha.id)}/index.html`, html: sichaHtml(home, entry) }));
  const addresses = ['', 'how-it-works', ...ALL_SICHOS.map((entry) => sichaPath(entry.sicha.id).slice(1))];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join('\n')}
</urlset>
`;
  return [...pages, { path: '/sitemap.xml', html: sitemap }];
}
