// Font monospace: alcuni inclusi nell'app (funzionano sempre, anche offline)
// più quelli installati su Windows, rilevati automaticamente.

import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/fira-code/400.css';
import '@fontsource/fira-code/700.css';
import '@fontsource/cascadia-code/400.css';
import '@fontsource/cascadia-code/700.css';
import '@fontsource/source-code-pro/400.css';
import '@fontsource/source-code-pro/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/700.css';
import '@fontsource/roboto-mono/400.css';
import '@fontsource/roboto-mono/700.css';
import '@fontsource/ubuntu-mono/400.css';
import '@fontsource/ubuntu-mono/700.css';
import '@fontsource/inconsolata/400.css';
import '@fontsource/inconsolata/700.css';
import '@fontsource/dejavu-mono/400.css';
import '@fontsource/dejavu-mono/700.css';
import '@fontsource/noto-sans-mono/400.css';
import '@fontsource/noto-sans-mono/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';

export const BUNDLED_FONTS = [
  'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Source Code Pro', 'IBM Plex Mono',
  'Roboto Mono', 'Ubuntu Mono', 'Inconsolata', 'DejaVu Mono', 'Noto Sans Mono', 'Space Mono',
];

// Font monospace comuni su Windows o installati spesso dagli sviluppatori
const SYSTEM_CANDIDATES = [
  'Cascadia Mono', 'Cascadia Code PL', 'Cascadia Mono PL', 'Consolas', 'Lucida Console',
  'Courier New', 'Lucida Sans Typewriter', 'MS Gothic', 'SimSun-ExtB', 'Hack', 'Menlo', 'Monaco',
  'Fira Mono', 'Iosevka', 'Victor Mono', 'Hasklig', 'Anonymous Pro', 'Meslo LG S',
  'MesloLGS NF', 'CaskaydiaCove Nerd Font', 'JetBrainsMono Nerd Font', 'FiraCode Nerd Font',
  'Hack Nerd Font', 'Input Mono', 'Liberation Mono', 'Droid Sans Mono', 'Monaspace Neon',
  'Monaspace Argon', 'Geist Mono', 'Commit Mono', 'Intel One Mono', 'Maple Mono',
];

const ctx = document.createElement('canvas').getContext('2d');

function width(text, family) {
  ctx.font = `40px ${family}`;
  return ctx.measureText(text).width;
}

function isInstalled(name) {
  const probe = 'mmmmmmmmmmlli10OoWw@#';
  for (const fb of ['monospace', 'serif', 'sans-serif']) {
    if (width(probe, `"${name}", ${fb}`) !== width(probe, fb)) return true;
  }
  return false;
}

export function isMonospace(name) {
  return Math.abs(width('iiiiiiiiii', `"${name}", serif`) - width('WWWWWWWWWW', `"${name}", serif`)) < 0.5;
}

export function detectSystemFonts() {
  return SYSTEM_CANDIDATES.filter((f) => !BUNDLED_FONTS.includes(f) && isInstalled(f));
}

// Elenco completo tramite Local Font Access API (Chromium/WebView2), se permesso.
export async function queryAllMonospaceFonts() {
  if (!('queryLocalFonts' in window)) return [];
  try {
    const fonts = await window.queryLocalFonts();
    const families = [...new Set(fonts.map((f) => f.family))];
    return families.filter((f) => isMonospace(f));
  } catch {
    return [];
  }
}

export async function ensureFontLoaded(family) {
  try {
    await Promise.all([
      document.fonts.load(`16px "${family}"`),
      document.fonts.load(`bold 16px "${family}"`),
    ]);
  } catch { /* font di sistema: niente da caricare */ }
}
