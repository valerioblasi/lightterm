// Genera THIRD-PARTY-NOTICES.txt: licenze di BusyBox, delle librerie JavaScript e dei font
// inclusi nell'app e delle dipendenze Rust (testo prodotto da `cargo about generate`).
//
//   node scripts/third-party.mjs --rust rust-licenses.txt \
//        --busybox-license bb/LICENSE --busybox-commit <sha> --out THIRD-PARTY-NOTICES.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]]);
  return acc;
}, []));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const line = '='.repeat(78);
const sub = '-'.repeat(78);
const out = [];

out.push(`LightTerm ${pkg.version} — componenti di terze parti`, line, '',
  'LightTerm è distribuito con licenza MIT (vedi LICENSE.txt). Include i componenti',
  'elencati qui sotto, ciascuno con la propria licenza.', '');

// ---- BusyBox (GPLv2): l'eseguibile è incluso dentro LightTerm.exe
const bbCommit = args['busybox-commit'] || 'master';
out.push(line, 'BusyBox per Windows (busybox-w32) — GNU General Public License v2', line, '',
  'LightTerm.exe contiene busybox.exe, compilato senza modifiche dal sorgente ufficiale:',
  `  https://github.com/rmyorston/busybox-w32/tree/${bbCommit}`,
  `  configurazione: mingw64u_defconfig — revisione ${bbCommit}`,
  'Il codice sorgente completo di quella revisione è disponibile all\'indirizzo sopra;',
  'su richiesta può essere fornito anche dall\'autore di LightTerm (tramite le Issues del',
  'progetto: https://github.com/valerioblasi/lightterm/issues).', '');
if (args['busybox-license'] && fs.existsSync(args['busybox-license'])) {
  out.push(fs.readFileSync(args['busybox-license'], 'utf8').trimEnd(), '');
}

// ---- PuTTY plink/pscp (MIT): client legacy per gli apparati vecchi, inclusi in LightTerm.exe
if (args['putty-license'] && fs.existsSync(args['putty-license'])) {
  const v = args['putty-version'] || '';
  out.push(line, `PuTTY ${v} (plink.exe, pscp.exe) — MIT License`, line, '',
    'LightTerm.exe contiene plink.exe e pscp.exe di PuTTY, scaricati senza modifiche dal sito ufficiale',
    `  https://the.earth.li/~sgtatham/putty/${v}/  (sorgente: https://git.tartarus.org/simon/putty.git)`,
    'e usati solo per le sessioni messe in compatibilità con apparati vecchi.', '',
    fs.readFileSync(args['putty-license'], 'utf8').trimEnd(), '');
}

// ---- librerie JavaScript e font inclusi nell'interfaccia
out.push(line, 'Librerie JavaScript e font inclusi nell\'interfaccia', line, '');
for (const name of Object.keys(pkg.dependencies).sort()) {
  const dir = path.join(root, 'node_modules', name);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const files = fs.readdirSync(dir).filter((f) => /^(licen[cs]e|copying)/i.test(f)).sort();
  out.push(sub, `${name} ${meta.version} — ${meta.license}`, sub, '');
  for (const f of files) out.push(fs.readFileSync(path.join(dir, f), 'utf8').trimEnd(), '');
}

// ---- dipendenze Rust
out.push(line, 'Librerie Rust incluse nell\'eseguibile', line, '');
if (args.rust && fs.existsSync(args.rust)) out.push(fs.readFileSync(args.rust, 'utf8').trimEnd(), '');
else out.push('(elenco non generato: eseguire `cargo about generate`)', '');

const text = out.join('\n').replace(/\r\n/g, '\n').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
fs.writeFileSync(args.out || 'THIRD-PARTY-NOTICES.txt', text.replace(/\n/g, '\r\n'));
console.log(`scritto ${args.out || 'THIRD-PARTY-NOTICES.txt'} (${text.split('\n').length} righe)`);
