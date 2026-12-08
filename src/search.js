// Ricerca nel terminale: testo semplice o regex, maiuscole/minuscole, parola intera.
// Le corrispondenze vengono evidenziate nel testo già presente e in quello che arriva dopo
// (stesso meccanismo dell'evidenziazione delle parole chiave).

import { KeywordHighlighter } from './highlight.js';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Crea la regex di ricerca. Lancia un errore se la regex non è valida. */
export function buildSearchRegex({ query, regex, caseSensitive, wholeWord }) {
  if (!query) return null;
  let src = regex ? query : escapeRe(query);
  if (wholeWord) src = `(?<![\\p{L}\\p{N}_])(?:${src})(?![\\p{L}\\p{N}_])`;
  return new RegExp(src, `g${caseSensitive ? '' : 'i'}${wholeWord ? 'u' : ''}`);
}

export const SEARCH_COLORS = { bg: '#e2b93d', fg: '#1b1b1b', ruler: '#e2b93d', current: '#ff7a1a' };

/** Evidenzia tutte le corrispondenze della ricerca (anche nell'output futuro). */
export class SearchHighlighter extends KeywordHighlighter {
  constructor(term) {
    super(term);
    this.maxLines = Infinity; // la ricerca copre tutta la cronologia
  }

  setRegex(re) {
    this.matcher = re ? { re } : null;
    this.clear();
    this.scanFrom = 0;
    this.scanMarker?.dispose();
    this.scanMarker = null;
    this.schedule();
  }

  decoOptions() {
    return {
      backgroundColor: SEARCH_COLORS.bg,
      foregroundColor: SEARCH_COLORS.fg,
      layer: 'top',
      overviewRulerOptions: { color: SEARCH_COLORS.ruler, position: 'center' },
    };
  }
}

/** Stato della ricerca di una scheda. */
export class TabSearch {
  constructor(term) {
    this.term = term;
    this.hl = new SearchHighlighter(term);
    this.opts = { query: '', regex: false, caseSensitive: false, wholeWord: false };
    this.pinned = false;
    this.re = null;
    this.error = '';
    this.matches = [];
    this.index = -1;
  }

  /** Aggiorna i parametri; restituisce false se la regex non è valida. */
  update(opts) {
    Object.assign(this.opts, opts);
    try {
      this.re = buildSearchRegex(this.opts);
      this.error = '';
    } catch (e) {
      this.re = null;
      this.error = e.message;
    }
    this.hl.setRegex(this.re);
    this.clearCurrent();
    this.index = -1;
    this.collect();
    return !this.error;
  }

  clearCurrent() {
    this.currentDeco?.dispose();
    const line = this.currentMarker && !this.currentMarker.isDisposed ? this.currentMarker.line : -1;
    this.currentMarker?.dispose();
    this.currentDeco = this.currentMarker = null;
    this.hl.skip = null;
    if (line >= 0) this.hl.rescanLine(line); // rimette il giallo dove c'era l'arancione
  }

  clear() {
    this.clearCurrent();
    this.opts.query = '';
    this.re = null;
    this.hl.setRegex(null);
    this.matches = [];
    this.index = -1;
  }

  /** Elenco di tutte le corrispondenze nel buffer (per contatore e navigazione). */
  collect() {
    this.matches = [];
    if (!this.re) return this.matches;
    const buf = this.term.buffer.active;
    const re = new RegExp(this.re.source, this.re.flags);
    for (let y = 0; y < buf.length; y++) {
      const line = buf.getLine(y);
      if (!line) continue;
      const { text, cols, widths } = this.hl.lineText(line);
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (!m[0]) { re.lastIndex++; continue; }
        const i1 = m.index + m[0].length - 1;
        const x = cols[m.index];
        this.matches.push({ y, x, len: cols[i1] + widths[i1] - x });
        if (this.matches.length > 20000) return this.matches;
      }
    }
    return this.matches;
  }

  /** Va alla corrispondenza successiva (dir = 1) o precedente (dir = -1). */
  go(dir) {
    const list = this.collect();
    if (!list.length) { this.index = -1; return null; }
    if (this.index < 0) {
      // prima ricerca: parti dalla parte visibile del terminale, verso l'alto (output più recente)
      const buf = this.term.buffer.active;
      const bottom = buf.viewportY + this.term.rows - 1;
      let i = list.length - 1;
      while (i > 0 && list[i].y > bottom) i--;
      this.index = dir > 0 ? i : i;
    } else {
      this.index = (this.index + dir + list.length) % list.length;
    }
    const m = list[this.index];
    // corrispondenza corrente in arancione (come VS Code), sopra le altre
    this.clearCurrent();
    this.hl.skip = { y: m.y, x: m.x };
    this.hl.rescanLine(m.y); // toglie il giallo dalla corrispondenza corrente
    const buf = this.term.buffer.active;
    this.currentMarker = this.term.registerMarker(m.y - (buf.baseY + buf.cursorY));
    if (this.currentMarker) {
      this.currentDeco = this.term.registerDecoration({
        marker: this.currentMarker, x: m.x, width: m.len, layer: 'top',
        backgroundColor: SEARCH_COLORS.current, foregroundColor: '#000000',
        overviewRulerOptions: { color: SEARCH_COLORS.current, position: 'full' },
      });
    }
    if (m.y < buf.viewportY || m.y >= buf.viewportY + this.term.rows) {
      this.term.scrollToLine(Math.max(0, m.y - Math.floor(this.term.rows / 2)));
    }
    return m;
  }

  dispose() {
    this.clearCurrent();
    this.hl.setRegex(null);
  }
}
