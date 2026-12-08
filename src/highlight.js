// Evidenziazione delle parole chiave nell'output del terminale.
//
// Non modifica il flusso di dati (niente codici ANSI iniettati): usa le
// "decorations" di xterm.js, che colorano le celle già disegnate. Così copia/
// incolla, vim, htop, ecc. restano intatti.

const MAX_LINES_PER_SCAN = 3000;

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Sui temi chiari i colori brillanti si leggono male: li scuriamo un po'.
function adapt(color, light) {
  if (!light) return color;
  const n = parseInt(color.slice(1, 7), 16);
  const f = (v) => Math.round(v * 0.62).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

export function buildMatcher(settings, light = false) {
  const map = new Map();
  const words = [];
  for (const group of settings.highlight.groups) {
    for (const raw of group.words) {
      const w = raw.trim();
      if (!w) continue;
      const key = settings.highlight.caseSensitive ? w : w.toLowerCase();
      if (!map.has(key)) {
        map.set(key, adapt(group.color, light));
        words.push(w);
      }
    }
  }
  if (!words.length) return null;
  words.sort((a, b) => b.length - a.length);
  // "parola intera": niente lettere/cifre/_ subito prima o dopo
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}_\\-])(?:${words.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_\\-])`,
    settings.highlight.caseSensitive ? 'gu' : 'giu',
  );
  return { re, colorOf: (m) => map.get(settings.highlight.caseSensitive ? m : m.toLowerCase()) };
}

export class KeywordHighlighter {
  constructor(term) {
    this.term = term;
    this.matcher = null;
    this.enabled = true;
    this.items = []; // { marker, decos[] }
    this.scanFrom = 0;
    this.timer = null;
    this.cell = undefined;
    this.maxLines = MAX_LINES_PER_SCAN;
    this.resetPending = false;
    term.onWriteParsed(() => this.schedule());
    // schermo pulito completamente (reset = ESC c, clear = CSI 3 J): si ricomincia da capo.
    // `return false` lascia che xterm esegua comunque il comando.
    term.parser.registerEscHandler({ final: 'c' }, () => { this.resetPending = true; return false; });
    term.parser.registerCsiHandler({ final: 'J' }, (params) => {
      if (params[0] === 3) this.resetPending = true;
      return false;
    });
    term.buffer.onBufferChange(() => this.schedule());
  }

  configure(settings, light = false) {
    this.enabled = settings.highlight.enabled;
    this.matcher = this.enabled ? buildMatcher(settings, light) : null;
    this.clear();
    this.scanFrom = 0;
    this.scanMarker?.dispose();
    this.scanMarker = null;
    this.schedule();
  }

  clear() {
    for (const it of this.items) this.disposeItem(it);
    this.items = [];
  }

  disposeItem(it) {
    for (const d of it.decos) d.dispose();
    it.marker.dispose();
  }

  /** Come colorare una corrispondenza (null = ignorala). */
  decoOptions(text) {
    const color = this.matcher.colorOf(text);
    return color ? { foregroundColor: color, layer: 'top' } : null;
  }

  schedule() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.scan();
    }, 40);
  }

  // Testo della riga + mappa indice-carattere -> colonna (gestisce i caratteri larghi)
  lineText(line) {
    let text = '';
    const cols = [];
    const widths = [];
    for (let x = 0; x < line.length; x++) {
      this.cell = line.getCell(x, this.cell);
      if (!this.cell) break;
      const w = this.cell.getWidth();
      if (w === 0) continue;
      const ch = this.cell.getChars() || ' ';
      for (let i = 0; i < ch.length; i++) {
        cols.push(x);
        widths.push(w);
      }
      text += ch;
    }
    return { text, cols, widths };
  }

  /** Riesamina una sola riga (es. per ridisegnarne le decorazioni). */
  rescanLine(y) {
    this.scan(y, y);
  }

  scan(onlyFrom = null, onlyTo = null) {
    const term = this.term;
    const buf = term.buffer.active;
    // Le app a schermo intero (vim, htop, less) usano il buffer alternativo: le lasciamo stare.
    if (!this.matcher || buf.type === 'alternate') return;

    const cursorAbs = buf.baseY + buf.cursorY;
    const partial = onlyFrom != null;
    const end = partial ? Math.min(onlyTo, buf.length - 1) : buf.length - 1;
    // da dove ripartire: il segnaposto segue la riga anche quando la cronologia scorre,
    // e viene eliminato da xterm quando lo schermo è pulito (clear, reset): allora si riparte da 0
    let from = this.scanFrom;
    if (this.scanMarker) from = this.scanMarker.isDisposed ? 0 : Math.max(0, this.scanMarker.line);
    if (this.resetPending) {
      this.resetPending = false;
      this.clear();
      from = 0;
    }
    let start = Math.min(from, cursorAbs);
    start = partial ? onlyFrom : Math.max(0, Math.min(start, end), end - this.maxLines);

    // rimuove le decorazioni delle righe che stiamo per riesaminare (o già eliminate)
    this.items = this.items.filter((it) => {
      if (it.marker.isDisposed || it.marker.line < 0 || (it.marker.line >= start && it.marker.line <= end)) {
        this.disposeItem(it);
        return false;
      }
      return true;
    });

    const { re } = this.matcher;
    for (let y = start; y <= end; y++) {
      const line = buf.getLine(y);
      if (!line) continue;
      const { text, cols, widths } = this.lineText(line);
      if (!text.trim()) continue;
      re.lastIndex = 0;
      let m;
      let marker = null;
      const decos = [];
      while ((m = re.exec(text))) {
        if (!m[0]) { re.lastIndex++; continue; } // regex che trova stringhe vuote
        const opts = this.decoOptions(m[0]);
        if (!opts) continue;
        if (this.skip && this.skip.y === y && this.skip.x === cols[m.index]) continue;
        const i0 = m.index;
        const i1 = m.index + m[0].length - 1;
        const x = cols[i0];
        const width = cols[i1] + widths[i1] - x;
        if (!marker) {
          marker = term.registerMarker(y - cursorAbs);
          if (!marker) break;
        }
        const deco = term.registerDecoration({ marker, x, width, ...opts });
        if (deco) decos.push(deco);
      }
      if (marker) {
        if (decos.length) this.items.push({ marker, decos });
        else marker.dispose();
      }
    }
    // la prossima volta si riparte dalla riga del cursore (che può ancora cambiare)
    if (!partial) {
      this.scanFrom = cursorAbs;
      this.scanMarker?.dispose();
      this.scanMarker = term.registerMarker(0); // riga del cursore
    }
  }
}
