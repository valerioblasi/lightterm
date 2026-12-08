// Traduzioni dell'interfaccia. Inglese predefinito; "auto" segue la lingua di Windows.
import en from './lang/en.js';
import it from './lang/it.js';
import fr from './lang/fr.js';
import es from './lang/es.js';
import de from './lang/de.js';

const DICTS = { en, it, fr, es, de };
export const LANGUAGES = [
  ['en', 'English'], ['it', 'Italiano'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch'],
];

let lang = 'en';
let dict = en;

/** 'auto' o un codice -> codice supportato (inglese se la lingua di sistema non c'è). */
export function resolveLang(setting) {
  if (setting && setting !== 'auto' && DICTS[setting]) return setting;
  for (const l of navigator.languages || [navigator.language || '']) {
    const c = String(l).slice(0, 2).toLowerCase();
    if (DICTS[c]) return c;
  }
  return 'en';
}

export function setLang(setting) {
  lang = resolveLang(setting);
  dict = DICTS[lang];
  document.documentElement.lang = lang;
  return lang;
}

export const currentLang = () => lang;
/** Locale per date e numeri. */
export const locale = () => ({ en: 'en-GB', it: 'it-IT', fr: 'fr-FR', es: 'es-ES', de: 'de-DE' }[lang]);

export function t(key, vars) {
  let s = dict[key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}

/** Plurale semplice: key_one per 1, key_other per il resto ({n} disponibile nel testo). */
export function tn(key, n, vars) {
  const k = `${key}_${n === 1 ? 'one' : 'other'}`;
  return t(dict[k] || en[k] ? k : `${key}_other`, { n, ...vars });
}

/**
 * Applica le traduzioni agli elementi con:
 *   data-i18n="chiave"              testo
 *   data-i18n-html="chiave"         HTML (solo testi nostri)
 *   data-i18n-title / -placeholder / -aria   attributi
 */
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}
