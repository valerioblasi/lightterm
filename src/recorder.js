// Registrazione della sessione su file.
//
// Formato "text": salva le righe come appaiono a schermo (niente codici colore,
// correzioni con Backspace già applicate). Una riga viene scritta quando è
// completa, cioè quando il cursore passa alla riga successiva.
// Formato "raw": salva l'output così com'è, con i codici ANSI (rivedibile con `cat`).

const pad = (n) => String(n).padStart(2, '0');

export function stamp(d = new Date(), forFile = false) {
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = forFile
    ? `${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`
    : `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  return forFile ? `${date}_${time}` : `${date} ${time}`;
}

export class SessionRecorder {
  /**
   * @param term     terminale xterm.js
   * @param writer   { open(name, ts, header) -> {path}, write(text), close(footer) }
   * @param options  { format: 'text'|'raw', lineTimestamps: boolean }
   */
  constructor(term, writer, options) {
    this.term = term;
    this.writer = writer;
    this.format = options.format === 'raw' ? 'raw' : 'text';
    this.lineTs = !!options.lineTimestamps;
    this.pending = '';
    this.timer = null;
    this.marker = null;
    this.deferredAbs = null;
    this.subs = [];
    this.active = false;
    this.path = '';
  }

  async start(tabName) {
    const now = new Date();
    const header = `=== LightTerm · registrazione sessione ===\n`
      + `Scheda: ${tabName}\nInizio: ${stamp(now)}\n`
      + `==========================================\n\n`;
    const res = await this.writer.open(tabName, stamp(now, true), header);
    this.path = res.path;
    this.active = true;

    if (this.format === 'text') {
      // si parte dalla riga del cursore (il prompt), così il comando che scrivi viene registrato
      this.marker = this.term.registerMarker(0);
      this.subs.push(this.term.onWriteParsed(() => this.schedule()));
      this.subs.push(this.term.buffer.onBufferChange((buf) => {
        if (buf.type === 'alternate') {
          // registra subito le righe già complete (es. il comando "vim file")
          this.collect(false);
          this.pending += '[… applicazione a schermo intero (vim, htop, less…) non registrata …]\n';
        } else if (this.deferredAbs != null) {
          // ritorno al buffer normale: il segnaposto si può ricreare
          const n = this.term.buffer.normal;
          this.resetMarker(this.deferredAbs - (n.baseY + n.cursorY));
          this.deferredAbs = null;
        }
        this.schedule();
      }));
    }
    return this.path;
  }

  /** Da chiamare con ogni blocco di output, PRIMA di passarlo al terminale. */
  beforeWrite(data) {
    if (!this.active) return;
    if (this.format === 'raw') {
      this.pending += data;
      this.schedule();
    } else if (/\x1b\[[23]J|\x1bc/.test(data)) {
      // lo schermo sta per essere pulito (clear, cls, reset): salva prima le righe complete
      this.collect(false);
    }
  }

  schedule() {
    if (this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 250);
  }

  resetMarker(offset) {
    this.marker?.dispose();
    this.marker = null;
    const normal = this.term.buffer.normal;
    if (this.term.buffer.active.type === 'alternate') {
      // i segnaposto si creano solo nel buffer attivo: rimandiamo al ritorno
      this.deferredAbs = normal.baseY + normal.cursorY + offset;
      return;
    }
    this.marker = this.term.registerMarker(offset);
  }

  /** Prima riga non ancora registrata (indice assoluto nel buffer normale). */
  position() {
    if (this.deferredAbs != null) return this.deferredAbs;
    if (!this.marker || this.marker.isDisposed) return 0; // schermo pulito con `clear`
    return Math.max(0, this.marker.line);
  }

  prefix() {
    return this.lineTs ? `[${stamp()}] ` : '';
  }

  /** Aggiunge a `pending` le righe complete (o tutte, se includeCursorLine). */
  collect(includeCursorLine) {
    // si registra sempre il buffer normale (le app a schermo intero usano quello alternativo)
    const buf = this.term.buffer.normal;
    const cursorAbs = buf.baseY + buf.cursorY;

    let start = this.position();
    if (start > cursorAbs) start = cursorAbs; // schermo cancellato sopra al punto registrato

    let end = cursorAbs - 1;
    if (includeCursorLine) {
      // alla chiusura: anche la riga del cursore, senza le righe vuote finali
      end = buf.length - 1;
      while (end >= start && !(buf.getLine(end)?.translateToString(true) || '').length) end--;
    }
    // non spezzare una riga lunga che continua (a capo automatico) nella riga successiva
    while (!includeCursorLine && end >= start && buf.getLine(end + 1)?.isWrapped) end--;
    if (end < start) {
      if (start !== this.position()) this.resetMarker(start - cursorAbs);
      return;
    }

    let logical = '';
    let out = '';
    for (let y = start; y <= end; y++) {
      const line = buf.getLine(y);
      if (!line) continue;
      const nextWrapped = y < end && buf.getLine(y + 1)?.isWrapped;
      logical += line.translateToString(!nextWrapped);
      if (!nextWrapped) {
        out += `${this.prefix()}${logical.replace(/\s+$/, '')}\n`;
        logical = '';
      }
    }
    this.pending += out;
    this.resetMarker(end + 1 - cursorAbs);
  }

  flush() {
    if (!this.active) return;
    if (this.format === 'text') this.collect(false);
    if (!this.pending) return;
    const text = this.pending;
    this.pending = '';
    this.writer.write(text);
  }

  async stop(reason = '') {
    if (!this.active) return;
    clearTimeout(this.timer);
    this.timer = null;
    if (this.format === 'text') this.collect(true);
    this.active = false;
    this.subs.forEach((s) => s.dispose());
    this.marker?.dispose();
    const text = this.pending;
    this.pending = '';
    if (text) await this.writer.write(text);
    await this.writer.close(`\n=== Fine registrazione: ${stamp()}${reason ? ` (${reason})` : ''} ===\n`);
  }
}
