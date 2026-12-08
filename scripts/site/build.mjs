// Genera il sito in docs/: inglese nella radice, le altre lingue in docs/<lingua>/.
//   node scripts/site/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS } from './langs.mjs';
import { STRINGS } from './strings.mjs';
import { page } from './template.mjs';

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs');
for (const l of LANGS) {
  const t = STRINGS[l.code];
  if (!t) throw new Error(`testi mancanti: ${l.code}`);
  const dir = path.join(docs, l.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(t, l.code, l.path ? '../' : ''));
  console.log('scritto', path.relative(docs, path.join(dir, 'index.html')));
}

// mappa del sito per Google e Bing, con le versioni nelle altre lingue (hreflang)
const BASE = 'https://valerioblasi.github.io/lightterm/';
const today = new Date().toISOString().slice(0, 10);
const alts = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${BASE}${l.path}"/>`).join('\n')
  + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE}"/>`;
fs.writeFileSync(path.join(docs, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url>\n    <loc>${BASE}${l.path}</loc>\n    <lastmod>${today}</lastmod>\n${alts}\n  </url>`).join('\n')}
</urlset>
`);
console.log('scritto sitemap.xml');
