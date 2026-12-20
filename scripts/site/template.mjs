// Pagina del sito, una per lingua. `t` = testi della lingua, `L` = codice, `root` = prefisso
// per i file condivisi ('' per la radice, '../' per le sottocartelle).
import { LANGS } from './langs.mjs';

const REPO = 'https://github.com/valerioblasi/lightterm';
const DL = `${REPO}/releases/latest/download`;

export function page(t, L, root) {
  const img = (name) => `${root}site-img/${t.shots}/${name}`;
  const langOptions = LANGS.map((l) =>
    `<option value="${l.code}"${l.code === L ? ' selected' : ''}>${l.name}</option>`).join('');
  const langLinks = LANGS.map((l) =>
    `<a href="${root}${l.path}" hreflang="${l.code}" lang="${l.code}"${l.code === L ? ' aria-current="page"' : ''}>${l.name}</a>`).join('');
  const alternates = LANGS.map((l) =>
    `<link rel="alternate" hreflang="${l.code}" href="https://valerioblasi.github.io/lightterm/${l.path}">`).join('\n');

  return `<!DOCTYPE html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.metaDesc}">
<meta property="og:title" content="${t.title}">
<meta property="og:description" content="${t.metaDesc}">
<meta property="og:image" content="https://valerioblasi.github.io/lightterm/site-img/en/sessione.webp">
${alternates}
<link rel="alternate" hreflang="x-default" href="https://valerioblasi.github.io/lightterm/">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231e1f22'/%3E%3Cpath d='M8 11l6 5-6 5' stroke='%2350fa7b' stroke-width='3' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M16 22h8' stroke='%23e8eaed' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${root}site.css">
<link rel="canonical" href="https://valerioblasi.github.io/lightterm/${L === 'en' ? '' : L + '/'}">
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'LightTerm',
  description: t.metaDesc,
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Windows 11',
  inLanguage: L,
  url: `https://valerioblasi.github.io/lightterm/${L === 'en' ? '' : L + '/'}`,
  downloadUrl: `${DL}/LightTerm.exe`,
  license: 'https://opensource.org/licenses/MIT',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  author: { '@type': 'Person', name: 'Valerio Blasi' },
})}</script>
${L === 'en' && root === '' ? `<script>
/* prima visita sulla pagina inglese: se il browser preferisce un'altra lingua del sito, ci si sposta lì */
(function () {
  try {
    if (localStorage.getItem('lt-lang')) return;
    var map = { it: 'it/', fr: 'fr/', es: 'es/', de: 'de/' };
    var langs = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < langs.length; i++) {
      var c = String(langs[i]).slice(0, 2).toLowerCase();
      if (c === 'en') return;
      if (map[c]) { location.replace(map[c] + location.hash); return; }
    }
  } catch (e) {}
})();
</script>` : ''}
</head>
<body>

<header class="wrap top">
  <a class="brand" href="${root}${L === 'en' ? '' : L + '/'}">
    <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1e1f22"/><path d="M8 11l6 5-6 5" stroke="#50fa7b" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 22h8" stroke="#e8eaed" stroke-width="3" stroke-linecap="round"/></svg>
    LightTerm
  </a>
  <div class="right">
    <nav class="sections" aria-label="${t.navLabel}">
      <a href="#features">${t.navFeatures}</a>
      <a href="#download">${t.navDownload}</a>
      <a href="#privacy">${t.navPrivacy}</a>
      <a href="${REPO}">GitHub</a>
    </nav>
    <label class="lang">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3C9.5 5.6 8.2 8.6 8.2 12s1.3 6.4 3.8 9"/></svg>
      <span class="sr">${t.langLabel}</span>
      <select id="lang" aria-label="${t.langLabel}">${langOptions}</select>
    </label>
  </div>
</header>

<main>
  <div class="wrap">
    <div class="hero">
      <div>
        <h1>${t.h1}</h1>
        <p class="lead">${t.lead}</p>
        <div class="actions">
          <a class="btn" href="${DL}/LightTerm.exe">${t.downloadBtn}</a>
          <span class="note">${t.downloadNote}</span>
        </div>
      </div>

      <div class="term" role="img" aria-label="${t.termAria}">
        <div class="term-bar"><span>Linux</span><span class="on" style="--tab:#ff5555">prod-db</span><span>vm01</span></div>
<pre><span class="p">~ $</span> m
<span class="d">${t.termHead}</span>
 1  prod-db    admin@10.0.4.12:22      ${t.termKey}
 2  vm01       root@192.168.1.50:22    ${t.termPass}
 3  switch-b2  telnet 10.0.9.2:23      ${t.termPass}
<span class="d">${t.termAsk}</span> 1
admin@prod-db:~$ systemctl status backup
  backup.service  <span class="g">active</span> (running)
  last check: <span class="g">OK</span>, replica <span class="o">warning</span>: lag 4s
  disk /data: <span class="r">error</span> 0x1f, retry <span class="r">failed</span>, owner <span class="o">none</span>
admin@prod-db:~$ <span class="cur"></span></pre>
      </div>
    </div>

    <div class="demo shot"><img src="${root}site-img/demo-${L === 'it' ? 'it' : 'en'}.gif" width="960" height="540" alt="${t.demoAlt}" loading="lazy"></div>

    <ul class="facts">
      ${t.facts.map((f) => `<li>${f}</li>`).join('\n      ')}
    </ul>
  </div>

  <section id="features">
    <div class="wrap">
      <h2>${t.featuresH}</h2>
      <p class="prose">${t.featuresIntro}</p>

      <div class="feature">
        <div>
          <h3>${t.mH}</h3>
          <p>${t.mP}</p>
          <ul>${t.mList.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div class="shot"><img src="${img('m-menu.webp')}" width="1400" height="379" alt="${t.mAlt}" loading="lazy"></div>
      </div>

      <div class="feature">
        <div>
          <h3>${t.kwH}</h3>
          <p>${t.kwP}</p>
          <div class="keys">
            <div class="kr"><code>error fail no false</code></div>
            <div class="kg"><code>ok yes active true</code></div>
            <div class="ko"><code>warning none null</code></div>
          </div>
          <p style="margin-top:16px">${t.kwSearch}</p>
        </div>
        <div class="shot"><img src="${img('sessione.webp')}" width="1400" height="318" alt="${t.kwAlt}" loading="lazy"></div>
      </div>

      <div class="feature">
        <div>
          <h3>${t.tabsH}</h3>
          <p>${t.tabsP}</p>
          <ul>${t.tabsList.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div>
          <div class="shot"><img src="${img('schede.webp')}" width="1400" height="51" alt="${t.tabsAlt}" loading="lazy"></div>
          <div class="shot small" style="margin-top:16px;max-width:260px"><img src="${img('menu-scheda.webp')}" width="518" height="233" alt="${t.tabsMenuAlt}" loading="lazy"></div>
        </div>
      </div>

      <div class="feature">
        <div>
          <h3>${t.ledH}</h3>
          <p>${t.ledP}</p>
          <ul>${t.ledList.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div class="shot small" style="max-width:560px"><img src="${img('incolla.webp')}" width="1140" height="401" alt="${t.ledAlt}" loading="lazy"></div>
      </div>

      <div class="feature">
        <div>
          <h3>${t.xferH}</h3>
          <p>${t.xferP1}</p>
          <p>${t.xferP2}</p>
        </div>
        <div class="pair">
          <div class="shot"><img src="${img('conferma.webp')}" width="1080" height="476" alt="${t.xferAlt1}" loading="lazy"></div>
          <div class="shot" style="flex:0 1 260px"><img src="${img('avanzamento.webp')}" width="558" height="501" alt="${t.xferAlt2}" loading="lazy"></div>
        </div>
      </div>

      <div class="feature">
        <div>
          <h3>${t.moreH}</h3>
          <ul>${t.moreList.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div class="shot"><img src="${img('temi.webp')}" width="1400" height="1065" alt="${t.themesAlt}" loading="lazy"></div>
      </div>
    </div>
  </section>

  <section id="origin">
    <div class="wrap origin">
      <div>
        <h2>${t.originH}</h2>
        <span class="tag">${t.originTag}</span>
      </div>
      <div class="prose">
        ${t.originP.map((x) => `<p>${x}</p>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section id="alternative">
    <div class="wrap"><div class="prose">
      <h2>${t.altH}</h2>
      <p>${t.altP}</p>
      <p class="note">${t.altNote}</p>
    </div></div>
  </section>

  <section id="download">
    <div class="wrap">
      <h2>${t.dlH}</h2>
      <ol class="steps">
        <li><h3>${t.step1H}</h3><p>${t.step1P(`${DL}/LightTerm.exe`)}</p></li>
        <li><h3>${t.step2H}</h3><p>${t.step2P}</p></li>
        <li><h3>${t.step3H}</h3><p>${t.step3P}</p></li>
      </ol>
      <div class="box prose">
        <p>${t.req}</p>
        <p style="margin:0">${t.docs(`${root}guide/LightTerm-guide-${L}.docx`, `${REPO}/blob/main/${t.readme}`, `${REPO}/releases`)}</p>
      </div>
    </div>
  </section>

  <section id="privacy">
    <div class="wrap"><div class="prose">
      <h2>${t.privH}</h2>
      ${t.privP(`${REPO}/blob/main/LICENSE`, `${DL}/THIRD-PARTY-NOTICES.txt`, `${REPO}/issues`).map((x) => `<p>${x}</p>`).join('\n      ')}
    </div></div>
  </section>
</main>

<footer>
  <div class="wrap">
    <span>${t.footL}</span>
    <nav class="langs" aria-label="${t.langLabel}">${langLinks}</nav>
    <span>${t.footR}</span>
  </div>
</footer>

<script>
(function () {
  var paths = ${JSON.stringify(Object.fromEntries(LANGS.map((l) => [l.code, l.path])))};
  var sel = document.getElementById('lang');
  function remember(c) { try { localStorage.setItem('lt-lang', c); } catch (e) {} }
  sel.addEventListener('change', function () {
    remember(sel.value);
    location.href = '${root}' + paths[sel.value] + location.hash;
  });
  document.querySelectorAll('.langs a').forEach(function (a) {
    a.addEventListener('click', function () { remember(a.getAttribute('hreflang')); });
  });
})();
</script>
</body>
</html>
`;
}
