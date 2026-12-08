// Temi colore in stile VS Code.
// Ogni tema: { name, type: 'dark'|'light', term: <tema xterm.js>, ui: { bar, active, border, accent, fg } }

const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const BRIGHT = ANSI.map((c) => 'bright' + c[0].toUpperCase() + c.slice(1));

function palette(list) {
  const o = {};
  [...ANSI, ...BRIGHT].forEach((k, i) => { o[k] = list[i]; });
  return o;
}

function t(name, type, bg, fg, cursor, selection, ansi16, ui) {
  return {
    name, type,
    term: { background: bg, foreground: fg, cursor, cursorAccent: bg, selectionBackground: selection, ...palette(ansi16) },
    ui: { bar: ui[0], active: ui[1] ?? bg, border: ui[2], accent: ui[3], fg: ui[4] ?? fg },
  };
}

const DARK_PLUS_ANSI = ['#000000', '#cd3131', '#0dbc79', '#e5e510', '#2472c8', '#bc3fbc', '#11a8cd', '#e5e5e5',
  '#666666', '#f14c4c', '#23d18b', '#f5f543', '#3b8eea', '#d670d6', '#29b8db', '#e5e5e5'];
const LIGHT_PLUS_ANSI = ['#000000', '#cd3131', '#00bc00', '#949800', '#0451a5', '#bc05bc', '#0598bc', '#555555',
  '#666666', '#cd3131', '#14ce14', '#b5ba00', '#0451a5', '#bc05bc', '#0598bc', '#a5a5a5'];

export const BUILTIN_THEMES = [
  t('LightTerm Dark', 'dark', '#1e1f24', '#d7dae0', '#50c878', '#3d4a5f',
    ['#1e1f24', '#e06c75', '#98c379', '#e5c07b', '#61afef', '#c678dd', '#56b6c2', '#d7dae0',
      '#5c6370', '#ff7b86', '#b5e890', '#ffd88a', '#7cc4ff', '#de93f5', '#74d4e0', '#ffffff'],
    ['#17181c', '#1e1f24', '#2c2e35', '#50c878']),
  t('Dark Modern', 'dark', '#181818', '#cccccc', '#cccccc', '#264f78', DARK_PLUS_ANSI,
    ['#181818', '#1f1f1f', '#2b2b2b', '#0078d4']),
  t('Dark+', 'dark', '#1e1e1e', '#cccccc', '#aeafad', '#264f78', DARK_PLUS_ANSI,
    ['#252526', '#1e1e1e', '#3c3c3c', '#007acc']),
  t('Light Modern', 'light', '#ffffff', '#3b3b3b', '#005fb8', '#add6ff', LIGHT_PLUS_ANSI,
    ['#f8f8f8', '#ffffff', '#e5e5e5', '#005fb8']),
  t('Light+', 'light', '#ffffff', '#333333', '#000000', '#add6ff', LIGHT_PLUS_ANSI,
    ['#f3f3f3', '#ffffff', '#e7e7e7', '#007acc']),
  t('Monokai', 'dark', '#272822', '#f8f8f2', '#f8f8f0', '#49483e',
    ['#333333', '#c4265e', '#86b42b', '#b3b42b', '#6a7ec8', '#8c6bc8', '#56adbc', '#e3e3dd',
      '#666666', '#f92672', '#a6e22e', '#e2e22e', '#819aff', '#ae81ff', '#66d9ef', '#f8f8f2'],
    ['#1e1f1c', '#272822', '#414339', '#f92672']),
  t('Dracula', 'dark', '#282a36', '#f8f8f2', '#f8f8f2', '#44475a',
    ['#21222c', '#ff5555', '#50fa7b', '#f1fa8c', '#bd93f9', '#ff79c6', '#8be9fd', '#f8f8f2',
      '#6272a4', '#ff6e6e', '#69ff94', '#ffffa5', '#d6acff', '#ff92df', '#a4ffff', '#ffffff'],
    ['#191a21', '#282a36', '#44475a', '#ff79c6']),
  t('One Dark Pro', 'dark', '#282c34', '#abb2bf', '#528bff', '#3e4451',
    ['#3f4451', '#e05561', '#8cc265', '#d18f52', '#4aa5f0', '#c162de', '#42b3c2', '#e6e6e6',
      '#4f5666', '#ff616e', '#a5e075', '#f0a45d', '#4dc4ff', '#de73ff', '#4cd1e0', '#d7dae0'],
    ['#21252b', '#282c34', '#181a1f', '#528bff']),
  t('GitHub Dark', 'dark', '#0d1117', '#e6edf3', '#2f81f7', '#264f78',
    ['#484f58', '#ff7b72', '#3fb950', '#d29922', '#58a6ff', '#bc8cff', '#39c5cf', '#b1bac4',
      '#6e7681', '#ffa198', '#56d364', '#e3b341', '#79c0ff', '#d2a8ff', '#56d4dd', '#ffffff'],
    ['#010409', '#0d1117', '#30363d', '#f78166']),
  t('GitHub Light', 'light', '#ffffff', '#1f2328', '#0969da', '#add6ff',
    ['#24292f', '#cf222e', '#116329', '#4d2d00', '#0969da', '#8250df', '#1b7c83', '#6e7781',
      '#57606a', '#a40e26', '#1a7f37', '#633c01', '#218bff', '#a475f9', '#3192aa', '#8c959f'],
    ['#f6f8fa', '#ffffff', '#d0d7de', '#fd8c73']),
  t('Tokyo Night', 'dark', '#1a1b26', '#a9b1d6', '#c0caf5', '#33467c',
    ['#363b54', '#f7768e', '#73daca', '#e0af68', '#7aa2f7', '#bb9af7', '#7dcfff', '#787c99',
      '#4e5575', '#f7768e', '#73daca', '#e0af68', '#7aa2f7', '#bb9af7', '#7dcfff', '#acb0d0'],
    ['#16161e', '#1a1b26', '#101014', '#3d59a1']),
  t('Catppuccin Mocha', 'dark', '#1e1e2e', '#cdd6f4', '#f5e0dc', '#45475a',
    ['#45475a', '#f38ba8', '#a6e3a1', '#f9e2af', '#89b4fa', '#f5c2e7', '#94e2d5', '#bac2de',
      '#585b70', '#f38ba8', '#a6e3a1', '#f9e2af', '#89b4fa', '#f5c2e7', '#94e2d5', '#a6adc8'],
    ['#181825', '#1e1e2e', '#11111b', '#cba6f7']),
  t('Nord', 'dark', '#2e3440', '#d8dee9', '#d8dee9', '#434c5e',
    ['#3b4252', '#bf616a', '#a3be8c', '#ebcb8b', '#81a1c1', '#b48ead', '#88c0d0', '#e5e9f0',
      '#4c566a', '#bf616a', '#a3be8c', '#ebcb8b', '#81a1c1', '#b48ead', '#8fbcbb', '#eceff4'],
    ['#2e3440', '#3b4252', '#3b4252', '#88c0d0']),
  t('Gruvbox Dark', 'dark', '#282828', '#ebdbb2', '#ebdbb2', '#504945',
    ['#282828', '#cc241d', '#98971a', '#d79921', '#458588', '#b16286', '#689d6a', '#a89984',
      '#928374', '#fb4934', '#b8bb26', '#fabd2f', '#83a598', '#d3869b', '#8ec07c', '#ebdbb2'],
    ['#1d2021', '#282828', '#3c3836', '#fe8019']),
  t('Night Owl', 'dark', '#011627', '#d6deeb', '#80a4c2', '#1d3b53',
    ['#011627', '#ef5350', '#22da6e', '#addb67', '#82aaff', '#c792ea', '#21c7a8', '#ffffff',
      '#575656', '#ef5350', '#22da6e', '#ffeb95', '#82aaff', '#c792ea', '#7fdbca', '#ffffff'],
    ['#010e1a', '#011627', '#122d42', '#7e57c2']),
  t('Solarized Dark', 'dark', '#002b36', '#93a1a1', '#93a1a1', '#0d4a5a',
    ['#073642', '#dc322f', '#859900', '#b58900', '#268bd2', '#d33682', '#2aa198', '#eee8d5',
      '#586e75', '#cb4b16', '#93a1a1', '#657b83', '#839496', '#6c71c4', '#93a1a1', '#fdf6e3'],
    ['#00212b', '#002b36', '#073642', '#2aa198']),
  t('Solarized Light', 'light', '#fdf6e3', '#657b83', '#657b83', '#eee8d5',
    ['#073642', '#dc322f', '#859900', '#b58900', '#268bd2', '#d33682', '#2aa198', '#eee8d5',
      '#586e75', '#cb4b16', '#93a1a1', '#657b83', '#839496', '#6c71c4', '#93a1a1', '#fdf6e3'],
    ['#eee8d5', '#fdf6e3', '#ddd6c1', '#b58900']),
  t('Campbell (Windows)', 'dark', '#0c0c0c', '#cccccc', '#ffffff', '#3a3d41',
    ['#0c0c0c', '#c50f1f', '#13a10e', '#c19c00', '#0037da', '#881798', '#3a96dd', '#cccccc',
      '#767676', '#e74856', '#16c60c', '#f9f1a5', '#3b78ff', '#b4009e', '#61d6d6', '#f2f2f2'],
    ['#1f1f1f', '#0c0c0c', '#333333', '#3b78ff']),

  // ---------- fluo ----------
  t('Neon Notte', 'dark', '#0b0b14', '#e8e8ff', '#ff2bd6', '#3a1f5c',
    ['#1a1a2e', '#ff3366', '#39ff14', '#f5ff3b', '#3d8bff', '#ff2bd6', '#00f0ff', '#d8d8f0',
      '#4a4a6a', '#ff5c85', '#7dff5c', '#fbff8a', '#73adff', '#ff66e3', '#5cf7ff', '#ffffff'],
    ['#08080f', '#14142a', '#24244a', '#ff2bd6']),
  t('Neon Verde', 'dark', '#050a05', '#b8ffb0', '#39ff14', '#1d4d1a',
    ['#0f1f0f', '#ff4d4d', '#39ff14', '#e6ff2b', '#2bd9ff', '#ff4dff', '#2bffd2', '#b8ffb0',
      '#3d5c3d', '#ff8080', '#8aff70', '#f0ff80', '#80e8ff', '#ff8aff', '#80ffe4', '#eaffea'],
    ['#030703', '#0c180c', '#173317', '#39ff14']),
  t('Cyber Rosa', 'dark', '#140a1f', '#f3e6ff', '#ff3ec8', '#4a1f5c',
    ['#24123a', '#ff3e6c', '#3effa0', '#ffe03e', '#3eb6ff', '#ff3ec8', '#3efff0', '#e0cff0',
      '#5c3d7a', '#ff6e92', '#7dffbe', '#ffeb80', '#80d0ff', '#ff80dc', '#80fff6', '#ffffff'],
    ['#0e0616', '#20102f', '#3a1f52', '#3efff0']),
  t('Laser Arancio', 'dark', '#0f0b08', '#ffe9d6', '#ff7a00', '#4d2a0f',
    ['#1f1610', '#ff3d3d', '#9dff2b', '#ffcf1f', '#2bb3ff', '#ff4dc4', '#2bffe0', '#e8d6c4',
      '#5c4a3d', '#ff7070', '#c0ff70', '#ffe070', '#70ccff', '#ff85d6', '#70ffeb', '#ffffff'],
    ['#0a0705', '#1c140e', '#33261a', '#ff7a00']),

  // ---------- blu notte ----------
  t('Blu Notte', 'dark', '#0d1b2a', '#d6e2f0', '#4ea8ff', '#23415f',
    ['#14273b', '#ff6b6b', '#5fd38d', '#f2c66d', '#4ea8ff', '#c792ea', '#56d4e0', '#c8d6e5',
      '#4a6178', '#ff8e8e', '#80e5a6', '#ffd98c', '#7dc0ff', '#dbb0ff', '#7ee6ee', '#ffffff'],
    ['#091422', '#13263a', '#1d3650', '#4ea8ff']),
  t('Mezzanotte', 'dark', '#0a1128', '#cfd8ef', '#7aa2ff', '#24346a',
    ['#121c3d', '#f7768e', '#7fdc9a', '#e9c46a', '#7aa2ff', '#b48ead', '#69d2e7', '#c0c8e0',
      '#46507a', '#ff96a8', '#9eecb4', '#f4d58d', '#a0beff', '#cfa8ee', '#8fe3f0', '#f0f4ff'],
    ['#070c1e', '#101a3a', '#1b2752', '#7aa2ff']),
  t('Abisso', 'dark', '#061325', '#c3d5e8', '#2ec4b6', '#123a52',
    ['#0c1f36', '#ef6f6c', '#2ec4b6', '#f6bd60', '#3a86ff', '#b388eb', '#4cc9f0', '#b6c7da',
      '#3e5670', '#ff8f8c', '#5ee0d3', '#ffd38a', '#6ea6ff', '#cda8f5', '#7dd8f5', '#e8f1fa'],
    ['#040e1c', '#0b1d33', '#153050', '#2ec4b6']),
  t('Notte Polare', 'dark', '#111827', '#e2e8f0', '#93c5fd', '#2c3e5c',
    ['#1e293b', '#f87171', '#4ade80', '#fbbf24', '#60a5fa', '#c084fc', '#22d3ee', '#cbd5e1',
      '#475569', '#fca5a5', '#86efac', '#fde68a', '#93c5fd', '#d8b4fe', '#67e8f9', '#f8fafc'],
    ['#0b1220', '#182235', '#26324a', '#93c5fd']),

  // ---------- chiari: panna, crema, avorio ----------
  t('Panna', 'light', '#fbf7ee', '#3b3a36', '#b5651d', '#ead9bd',
    ['#3b3a36', '#b3261e', '#2e7d32', '#8a6100', '#1f5fa8', '#8e3fa0', '#0b6d79', '#7a756b',
      '#6b665c', '#d0382e', '#3f9a45', '#a77a00', '#2f78c4', '#a855b8', '#1795a6', '#a39d90'],
    ['#f1eadb', '#fbf7ee', '#e2d8c4', '#b5651d']),
  t('Crema', 'light', '#f6efdc', '#403a2f', '#8a5a00', '#e6d4a8',
    ['#403a2f', '#a8321f', '#3d7a1f', '#8a5a00', '#2a5d9f', '#8a3f8f', '#166b6b', '#7d735f',
      '#6e6552', '#c4432c', '#4f9a2a', '#a67000', '#3a76bd', '#a457aa', '#2a9696', '#a3987f'],
    ['#ebe1c8', '#f6efdc', '#d9cba8', '#8a5a00']),
  t('Avorio', 'light', '#fdfbf3', '#2f2e2a', '#2f6fb0', '#dce6f0',
    ['#2f2e2a', '#c0392b', '#2e8540', '#9a6b00', '#2f6fb0', '#8e44ad', '#0d7283', '#77756c',
      '#5f5d55', '#d9503f', '#3ea152', '#b38000', '#4589cc', '#a35ec4', '#1fa0b5', '#a6a398'],
    ['#f3efe2', '#fdfbf3', '#e3ddc9', '#2f6fb0']),
  t('Carta', 'light', '#fffdf8', '#2e2e2e', '#c2410c', '#f3dfc8',
    ['#2e2e2e', '#c62828', '#2e7d32', '#946200', '#1565c0', '#8e24aa', '#00717c', '#757575',
      '#616161', '#e53935', '#43a047', '#b07800', '#1e88e5', '#ab47bc', '#0097a7', '#9e9e9e'],
    ['#f6f1e7', '#fffdf8', '#e6dfd0', '#c2410c']),
  t('Latte e Menta', 'light', '#f8fbf6', '#2f3a33', '#1f8a5b', '#d4ebdc',
    ['#2f3a33', '#c0392b', '#187548', '#7a6000', '#2c6aa8', '#8a3f9a', '#0f706b', '#74807a',
      '#5d6a63', '#d65244', '#2aa673', '#a88600', '#3d82c4', '#a557b5', '#1ca39b', '#9fa9a3'],
    ['#edf3ea', '#f8fbf6', '#d8e3d6', '#1f8a5b']),
];

// ---------- import dei temi VS Code ----------

/** Toglie commenti e virgole finali dal JSONC (formato dei temi e dei settings di VS Code). */
export function stripJsonc(text) {
  let out = '';
  let i = 0;
  let inStr = false;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (inStr) {
      out += c;
      if (c === '\\') { out += n ?? ''; i += 2; continue; }
      if (c === '"') inStr = false;
      i++;
    } else if (c === '"') { inStr = true; out += c; i++; }
    else if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; }
    else if (c === '/' && n === '*') { i += 2; while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++; i += 2; }
    else { out += c; i++; }
  }
  // virgole finali (fuori dalle stringhe: dopo la rimozione dei commenti basta un controllo semplice)
  let res = '';
  inStr = false;
  for (let k = 0; k < out.length; k++) {
    const c = out[k];
    if (inStr) {
      res += c;
      if (c === '\\') { res += out[++k] ?? ''; continue; }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; res += c; continue; }
    if (c === ',') {
      let j = k + 1;
      while (j < out.length && /\s/.test(out[j])) j++;
      if (out[j] === '}' || out[j] === ']') continue;
    }
    res += c;
  }
  return res;
}

export function parseJsonc(text) {
  return JSON.parse(stripJsonc(text.replace(/^﻿/, '')));
}

function luminance(hex) {
  const h = (hex || '#000').replace('#', '');
  const v = h.length === 3 ? h.split('').map((x) => x + x) : [h.slice(0, 2), h.slice(2, 4), h.slice(4, 6)];
  const [r, g, b] = v.map((x) => parseInt(x, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLight(hex) { return luminance(hex) > 0.55; }

/** Converte un tema VS Code (file .json, oppure "workbench.colorCustomizations") in un tema LightTerm. */
export function themeFromVSCode(json, fallbackName = 'Imported theme') {
  const colors = json.colors || json['workbench.colorCustomizations'] || json;
  const pick = (...keys) => keys.map((k) => colors[k]).find((v) => typeof v === 'string' && v.startsWith('#'));
  const typeHint = String(json.type || json.uiTheme || '').toLowerCase();
  const bg = pick('terminal.background', 'editor.background', 'panel.background')
    || (typeHint.includes('light') || typeHint === 'vs' ? '#ffffff' : '#1e1e1e');
  const type = typeHint.includes('light') || typeHint === 'vs' || (!typeHint && isLight(bg)) ? 'light' : 'dark';
  const base = BUILTIN_THEMES.find((x) => x.name === (type === 'light' ? 'Light+' : 'Dark+'));
  const fg = pick('terminal.foreground', 'editor.foreground', 'foreground') || base.term.foreground;

  const term = { ...base.term, background: bg, foreground: fg, cursorAccent: bg };
  term.cursor = pick('terminalCursor.foreground', 'editorCursor.foreground') || fg;
  term.selectionBackground = pick('terminal.selectionBackground', 'editor.selectionBackground') || base.term.selectionBackground;
  for (const k of [...ANSI, ...BRIGHT]) {
    const v = pick(`terminal.ansi${k[0].toUpperCase()}${k.slice(1)}`);
    if (v) term[k] = v;
  }
  const ui = {
    bar: pick('editorGroupHeader.tabsBackground', 'tab.inactiveBackground', 'titleBar.activeBackground', 'sideBar.background') || bg,
    active: pick('tab.activeBackground', 'editor.background') || bg,
    border: pick('tab.border', 'editorGroupHeader.tabsBorder', 'editorGroup.border', 'panel.border', 'contrastBorder') || base.ui.border,
    accent: pick('tab.activeBorderTop', 'tab.activeBorder', 'focusBorder', 'activityBarBadge.background', 'button.background') || term.cursor,
    fg: pick('tab.activeForeground', 'foreground') || fg,
  };
  return { name: json.name || json.label || fallbackName, type, term, ui };
}
