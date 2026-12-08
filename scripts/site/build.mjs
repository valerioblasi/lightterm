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
