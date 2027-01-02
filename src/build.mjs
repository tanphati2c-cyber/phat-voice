// Builds en/index.html, vi/index.html and the root redirect from one template.
// node src/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const S = JSON.parse(readFileSync(join(root, 'src/strings.json'), 'utf8'));
const D = JSON.parse(readFileSync(join(root, 'src/data.json'), 'utf8'));
const M = JSON.parse(readFileSync(join(root, 'src/metro.json'), 'utf8'));
const PHONE = { show: '+84 362 947 507', tel: '+84362947507', local: '84362947507', wa: '84362947507' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function wavePath(peaks) {
  // one bar per peak, centred on the midline, in a 0..N x 0..100 box
  let d = '';
  peaks.forEach((p, i) => {
    const h = Math.max(1.2, p * 96);
    const y = (100 - h) / 2;
    d += `M${i + 0.2} ${y.toFixed(1)}h0.56v${h.toFixed(1)}h-0.56z`;
  });
  return d;
}
function wave(lang) {
  const t = M[lang];
  const d = wavePath(t.peaks);
  const n = t.peaks.length;
  const marks = (t.lines || []).slice(1).map((ln) => `<i style="left:${((ln.t / t.dur) * 100).toFixed(2)}%"></i>`).join('');
  return `<div class="wave" aria-hidden="true">
          <svg class="wave__base" viewBox="0 0 ${n} 100" preserveAspectRatio="none"><path fill="currentColor" d="${d}"/></svg>
          <svg class="wave__lit" viewBox="0 0 ${n} 100" preserveAspectRatio="none"><path fill="currentColor" d="${d}"/></svg>
          <span class="wave__head"></span><span class="wave__marks">${marks}</span>
        </div>`;
}

function render(L) {
  const s = S[L];
  const other = s.altLangCode;
  const item = (r) => `<li><span class="who">${esc(L === 'en' ? r.who_en : r.who_vi)}</span><span class="what"><em>${esc(L === 'en' ? r.en : r.vi)}</em>${r.yr ? `<span class="yr">${r.yr}</span>` : ''}</span></li>`;
  const groups = D.groups.map((g) => {
    const items = g.items.filter((r) => L !== 'en' || r.en); const top = items.filter((r) => r.top), rest = items.filter((r) => !r.top);
    return `<div class="group">
            <h4 class="group__h">${esc(g[L])}</h4>
            <ul class="roll">
              ${top.map(item).join('\n              ')}
            </ul>${rest.length ? `
            <details class="more">
              <summary>${s.more.replace('{n}', rest.length)}</summary>
              <ul class="roll">
                ${rest.map(item).join('\n                ')}
              </ul>
            </details>` : ''}
          </div>`;
  }).join('\n          ');
  const directed = D.directed.map((r) => `<li><span class="who">${esc(L === 'en' ? r.en : r.vi)}</span><span class="what"><em>${esc(L === 'vi' && r.where === 'Cinema' ? 'Chiếu rạp' : r.where)}</em>${r.co ? ` · ${s.coDirector}` : ''}<span class="yr">${r.yr}</span></span></li>`).join('\n            ');
  const spots = D.spots.map((p) => `<li class="spot">
              <p class="spot__name">${esc(p.name)}<small>${esc(L === 'vi' && p.kind_vi ? p.kind_vi : p.kind)}</small></p>
              <span class="spot__len">${mmss(p.len)}</span>
              <span class="spot__acts">
                <button class="btn-line" type="button" data-track="${p.id}" data-src="../assets/audio/${p.audio}" data-title="${esc(p.name)}" data-playing="false"><span class="dot" aria-hidden="true"></span>${s.listenAd}<span class="sr"> ${esc(p.name)}</span></button>
                ${p.video ? `<button class="btn-line" type="button" data-video="../assets/video/${p.video}.mp4" data-poster="../assets/video/${p.video}.webp" data-title="${esc(p.name)}"${p.vertical ? ' data-vertical="true"' : ''}>${s.watch}<span class="sr"> ${esc(p.name)}</span></button>` : ''}
              </span>
            </li>`).join('\n            ');
  const press = (D.press || []).map((r) => `<li><span class="who"><a href="${esc(r.url)}" target="_blank" rel="noopener" lang="vi">${esc(r.title)}</a></span><span class="what"><em>${esc(r.outlet)}</em><span class="yr">${r.yr}</span></span></li>`).join('\n            ');
  const ICON = {
    TikTok: '<path d="M14 3.5v10.2a3.3 3.3 0 1 1-3.3-3.3"/><path d="M14 3.5c.4 2.6 2.2 4.3 5 4.5"/>',
    Facebook: '<path d="M14.5 20.5v-7h2.4l.4-2.8h-2.8V9c0-.8.3-1.4 1.4-1.4h1.5V5.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.7v2h-2.4v2.8h2.4v7"/>',
    YouTube: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.5 9.5v5l4.3-2.5z"/>',
  };
  const social = (D.social || []).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(x.name)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[x.name] || ''}</svg><span>${esc(x.name)}</span></a></li>`).join('\n          ');
  const logos = (D.logos || []).map((x) => `<li style="--k:${x.scale}"><img src="../assets/brands/${x.id}.webp" width="${x.w}" height="${x.h}" alt="${esc(x.name)}" loading="lazy" decoding="async"></li>`).join('\n            ');
  // Testimonials render only when data.json holds real, approved quotes (see README).
  const quotes = (D.testimonials || []).filter((q) => q[`quote_${L}`] || q.quote_vi).map((q) => `<figure class="quote">
            <blockquote><p>${esc(q[`quote_${L}`] || q.quote_vi)}</p></blockquote>
            <figcaption><b>${esc(q.name)}</b><span>${esc([q[`role_${L}`] || q.role_vi, q.company].filter(Boolean).join(', '))}</span></figcaption>
          </figure>`).join('\n          ');
  // Marketplace links show only once the profile there is ready (live: true).
  const platforms = (D.platforms || []).filter((x) => x.live).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`).join('<span class="sep" aria-hidden="true"> · </span>');
  const sep = '<span class="sep" aria-hidden="true">·</span>';
  const nw = (x) => (x.length <= 18 ? ' class="nw"' : '');
  const studios = D.studios.map((x) => `<b${nw(x)}>${esc(x)}</b>`).join(sep);
  const brands = D.brands.map((x) => `<span${nw(x)}>${esc(x)}</span>`).join(sep);
  const types = s.fTypeOpts.split('|').map((o) => `<option>${esc(o)}</option>`).join('');
  const langs = s.fLangOpts.split('|').map((o, i) => `<label><input type="radio" name="lang" value="${esc(o)}"${i === 0 ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('');

  const hasText = M.text && M.text.en && M.text.en.length && M.text.vi && M.text.vi.length === M.text.en.length;
  const lines = hasText ? M.text.en.map((en, i) => `<button class="line" type="button" data-i="${i}" data-on="false"><span lang="en" data-take="en">${esc(en)}</span><span lang="vi" data-take="vi">${esc(M.text.vi[i])}</span></button>`).join('\n              ') : '';

  // annotated page: first lines of the script in the page language, with the
  // direction notes Phát writes in the margin
  const pageLines = hasText ? (M.notes || []).map((n) => {
    const txt = esc(M.text[L === 'vi' ? 'vi' : 'en'][n.i]);
    let html = txt;
    if (n.mark && n.mark[L]) html = html.replace(esc(n.mark[L]), `<mark>${esc(n.mark[L])}</mark>`);
    if (n.breath) html += ' <span class="br" aria-label="breath">/</span>';
    return `<p class="page__line">${html}<span class="page__note">${esc(n[L])}</span></p>`;
  }).join('\n              ') : '';

  const metroCfg = {
    en: { src: '../assets/audio/metro-en.mp3', dur: M.en.dur, lines: (M.en.lines || []).map((x) => x.t) },
    vi: { src: '../assets/audio/metro-vi.mp3', dur: M.vi.dur, lines: (M.vi.lines || []).map((x) => x.t) },
  };

  return `<!doctype html>
<html lang="${s.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(s.title)}</title>
<meta name="description" content="${esc(s.desc)}">
<link rel="canonical" href="https://ngotanphat.com/${L}/">
<link rel="alternate" hreflang="en" href="https://ngotanphat.com/en/">
<link rel="alternate" hreflang="vi" href="https://ngotanphat.com/vi/">
<link rel="alternate" hreflang="x-default" href="https://ngotanphat.com/en/">
<meta property="og:type" content="website">
<meta property="og:url" content="https://ngotanphat.com/${L}/">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.desc)}">
<meta property="og:image" content="https://ngotanphat.com/assets/images/share/${s.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${L === 'en' ? 'en_US' : 'vi_VN'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B0D0B">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../assets/fonts/noto-serif-display-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" as="image" href="../assets/hero-plate.webp" media="(min-width: 761px)">
<link rel="preload" as="image" href="../assets/hero-subject.webp" media="(min-width: 761px)">
<link rel="stylesheet" href="../scrollcraft.css">
<link rel="stylesheet" href="../site.css">
</head>
<body class="has-bar">
<a class="skip" href="#listen">${s.skip}</a>
<div class="sc-grain" aria-hidden="true"></div>

<main id="top">

  <!-- 1 · TITLE CARD. Intimacy. Layered planes: room plate, name, subject, light. -->
  <section class="title" id="title" data-chapter="${esc(s.chTitle)}" data-sc-act="pin" data-sc-span="1.8">
    <div data-sc-stage class="title__stage">
      <picture>
        <source media="(max-width: 760px)" srcset="../assets/hero-plate-m.webp">
        <img class="plane plane--plate" src="../assets/hero-plate.webp" width="2400" height="1000" alt="" fetchpriority="high">
      </picture>
      <h1 class="title__name"><span>Ngô Tấn</span><span>Phát</span></h1>
      <picture>
        <source media="(max-width: 760px)" srcset="../assets/hero-subject-m.webp">
        <img class="plane plane--subject" src="../assets/hero-subject.webp" width="2400" height="1000" alt="${esc(s.heroAlt)}" fetchpriority="high">
      </picture>
      <div class="title__bloom" aria-hidden="true"></div>
      <div class="title__floor" aria-hidden="true"></div>
      <a class="title__lang" href="${s.altLangHref}" hreflang="${other}" lang="${other}">${s.altLangLabel}</a>
      <div class="title__copy" data-sc-cue="0 0.62 0">
        <p class="title__role">${s.heroRole.split(' · ').map((r) => `<span class="nw">${r}</span>`).join('<span class="sep" aria-hidden="true"> · </span>')}</p>
        <p class="title__line">${s.heroLine}</p>
        <a class="title__listen" href="#listen"><i aria-hidden="true"></i>${s.heroListen}</a>
      </div>
    </div>
  </section>

  <!-- 2 · INTERTITLE. Authored silence before the peak. -->
  <section class="inter" data-chapter="${esc(s.chListen)}" data-sc-act="flow" aria-label="${esc(s.inter1)}">
    <h2 data-sc-reveal="up" data-sc-reveal-at="0.1 0.38">${s.inter1}</h2>
  </section>

  <!-- 3 · SCREENING ROOM. The peak. One voice, two languages. -->
  <section class="room" id="listen" data-chapter="${esc(s.chListen)}" data-sc-act="pin" data-sc-span="2.1" aria-labelledby="listen-h">
    <div data-sc-stage class="room__stage">
      <div class="room__grid" data-metro data-playing="false" data-lang="${L === 'vi' ? 'vi' : 'en'}">
        <div class="room__head">
          <p class="kicker">${s.listenKicker}</p>
          <h2 id="listen-h">${s.listenH}</h2>
          <p class="room__lede">${s.listenLede}</p>
          <div class="deck">
            <button class="deck__play" type="button" data-metro-play aria-label="${s.play}" data-label-play="${s.play}" data-label-pause="${s.pause}"><span class="ico-play" aria-hidden="true"></span><span class="ico-pause" aria-hidden="true"></span></button>
            <div class="switch" role="group" aria-label="${s.switchHint}" data-lang="${L === 'vi' ? 'vi' : 'en'}">
              <span class="switch__thumb" aria-hidden="true"></span>
              <button type="button" data-metro-lang="en" aria-pressed="${L === 'vi' ? 'false' : 'true'}" lang="en">English</button>
              <button type="button" data-metro-lang="vi" aria-pressed="${L === 'vi' ? 'true' : 'false'}" lang="vi">Tiếng Việt</button>
            </div>
            <span class="deck__time" data-metro-time aria-live="off">0:00</span>
          </div>
        </div>
        <div class="room__takes">
          <div class="takes">
            <div class="take" data-take="en" data-active="${L === 'vi' ? 'false' : 'true'}">
              <p class="take__label"><span>English · ${mmss(M.en.dur)}</span><b>${s.nowPlaying}</b></p>
              ${wave('en')}
            </div>
            <div class="take" data-take="vi" data-active="${L === 'vi' ? 'true' : 'false'}">
              <p class="take__label"><span>Tiếng Việt · ${mmss(M.vi.dur)}</span><b>${s.nowPlaying}</b></p>
              ${wave('vi')}
            </div>
          </div>
          <div class="script"${hasText ? '' : ' hidden'} aria-label="${s.scriptLabel}">
            <div class="script__rail">
              ${lines}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 3b · COMMERCIALS. Keep listening: more reads right after the demo. -->
  <section class="credits credits--spots" id="spots" data-chapter="${esc(s.chListen)}" data-sc-act="flow">
    <div class="credits__wrap">
      <div class="block">
        <div class="block__h" data-sc-in><h3>${s.adsH}</h3><p>${s.adsNote}</p></div>
        <ul class="spots" data-sc-in data-sc-stagger="50">
            ${spots}
        </ul>
      </div>${logos ? `
      <div class="logos" data-sc-in>
        <h3 class="logos__h">${s.logosH}</h3>
        <ul class="logos__row">
            ${logos}
        </ul>
      </div>` : ''}${quotes ? `
      <div class="quotes" data-sc-in>
        <h3 class="logos__h">${s.quotesH}</h3>
        <div class="quotes__row">
          ${quotes}
        </div>
      </div>` : ''}
    </div>
  </section>

  <!-- 4 · INTERTITLE. Breath, from listening to proof. -->
  <section class="inter inter--short" id="work" data-chapter="${esc(s.chWork)}" data-sc-act="flow" aria-label="${esc(s.inter2)}">
    <h2 data-sc-reveal="left" data-sc-reveal-at="0.1 0.4">${s.inter2}</h2>
  </section>

  <!-- 5 · CREDITS. Respect. End-credits roll. -->
  <section class="credits" data-chapter="${esc(s.chWork)}" data-sc-act="flow">
    <div class="credits__wrap">
      <p class="credits__lede" data-sc-in>${s.creditsLede}</p>

      <div class="block">
        <div class="block__h" data-sc-in><h3>${s.rolesH}</h3></div>
        <div class="groups" data-sc-in>
          ${groups}
          ${s.titlesNote ? `<p class="titles-note">${s.titlesNote}</p>` : ''}
        </div>
      </div>

      <div class="block">
        <div class="block__h" data-sc-in><h3>${s.directH}</h3><p>${s.directNote}</p></div>
        <ul class="roll" data-sc-in data-sc-stagger="60">
            ${directed}
        </ul>
      </div>

      <div class="block">
        <div class="block__h" data-sc-in><h3>${s.withH}</h3></div>
        <p class="with" data-sc-in>${studios}<span class="sep" aria-hidden="true">·</span>${brands}</p>
      </div>${press ? `

      <div class="block">
        <div class="block__h" data-sc-in><h3>${s.pressH}</h3>${s.pressNote ? `<p>${s.pressNote}</p>` : ''}</div>
        <ul class="roll roll--press" data-sc-in data-sc-stagger="60">
            ${press}
        </ul>
      </div>` : ''}
    </div>
  </section>

  <!-- 6 · METHOD. Reassurance. The marked-up page, then four plain steps. -->
  <section class="method" id="method" data-chapter="${esc(s.chMethod)}" data-sc-act="flow">
    <div class="method__wrap">
      <div>
        <h2 data-sc-in>${s.methodH}</h2>
        <p class="method__lede" data-sc-in>${s.methodLede}</p>
        ${hasText ? `<figure class="page" data-sc-reveal="up" data-sc-reveal-at="0.12 0.42">
          <figcaption class="page__head"><span>${s.noteTitle}</span><span>Metro · ${L.toUpperCase()}</span></figcaption>
              ${pageLines}
          <p class="page__legend"><span><mark style="background:none;border-bottom:2px solid #A2281F">___</mark> ${L === 'vi' ? 'nhấn' : 'stress'}</span><span><span class="br">/</span> ${L === 'vi' ? 'lấy hơi' : 'breath'}</span></p>
        </figure>` : ''}
      </div>
      <div class="method__side">
        <figure class="portrait" data-sc-in><img src="../assets/portrait.webp" width="1000" height="1500" alt="${esc(s.portraitAlt)}" loading="lazy"></figure>
        <ol class="steps" data-sc-in data-sc-stagger="60">
          <li><div><h3>${s.s1h}</h3><p>${s.s1p}</p></div></li>
          <li><div><h3>${s.s2h}</h3><p>${s.s2p}</p></div></li>
          <li><div><h3>${s.s3h}</h3><p>${s.s3p}</p></div></li>
          <li><div><h3>${s.s4h}</h3><p>${s.s4p}</p></div></li>
        </ol>
        <p class="also"><b>${s.alsoH}</b>${s.alsoP}</p>
      </div>
    </div>
  </section>

  <!-- 7 · END CARD. Resolve. One form, one action, holds. -->
  <section class="end" id="book" data-chapter="${esc(s.chBook)}" data-sc-act="flow">
    <div class="end__wrap">
      <div data-sc-in>
        <p class="kicker">${s.endKicker}</p>
        <h2>${s.endH}</h2>
        <p class="end__lede">${s.endLede}</p>
        <p class="end__terms">${s.terms}</p>${s.termsAI ? `
        <p class="end__ai">${s.termsAI}</p>` : ''}
        <ul class="contact" aria-label="${L === 'en' ? 'Contact' : 'Liên hệ'}">
          <li><a href="mailto:${M.email}" aria-label="Email"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg><span>Email</span></a></li>
          <li><a href="tel:${PHONE.tel}" aria-label="${L === 'en' ? 'Call' : 'Gọi điện'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.4 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/></svg><span>${L === 'en' ? 'Phone' : 'Gọi'}</span></a></li>
          <li><a href="https://zalo.me/${PHONE.local}" target="_blank" rel="noopener" aria-label="Zalo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5z"/><path d="M9 8.5h4.5L9 13h4.5"/></svg><span>Zalo</span></a></li>
          <li><a href="https://m.me/ngotanphatntp" target="_blank" rel="noopener" aria-label="Messenger"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c-4.8 0-8.5 3.5-8.5 8 0 2.5 1.2 4.7 3 6.2v2.8l2.7-1.5c.9.3 1.8.4 2.8.4 4.8 0 8.5-3.5 8.5-8s-3.7-8-8.5-8z"/><path d="M7.5 13.5l3-3.2 2 2 3.5-2.3-3 3.2-2-2z"/></svg><span>Messenger</span></a></li>
          <li><a href="https://wa.me/${PHONE.wa}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5z"/><path d="M9.2 8.2c.3-.4.8-.4 1 0l.7 1.5c.1.3 0 .6-.2.8l-.5.5a6 6 0 0 0 2.8 2.8l.5-.5c.2-.2.5-.3.8-.2l1.5.7c.4.2.4.7 0 1-.6.6-1.5 1-2.4.7a8 8 0 0 1-4.9-4.9c-.3-.9.1-1.8.7-2.4z"/></svg><span>WhatsApp</span></a></li>
        </ul>${social ? `
        <ul class="contact contact--social" aria-label="${L === 'en' ? 'Follow' : 'Theo dõi'}">
          ${social}
        </ul>` : ''}
        <p class="end__mail"><a href="tel:${PHONE.tel}">${PHONE.show}</a><br><a href="mailto:${M.email}">${M.email}</a></p>${platforms ? `
        <p class="end__platforms"><span>${s.platformsH}</span> ${platforms}</p>` : ''}
      </div>
      <form class="form" data-book novalidate action="https://formspree.io/f/xqpqjjow" method="POST" data-to="${M.email}" data-sending="${esc(s.fSending)}" data-fail="${esc(s.fFail)}" data-err-name="${esc(s.fErrName)}" data-err-email="${esc(s.fErrEmail)}" data-err-msg="${esc(s.fErrMsg)}" data-ok="${esc(s.fOk)}" data-sc-in>
        <div class="field"><label for="f-name">${s.fName}</label><input id="f-name" name="name" autocomplete="name" required><span class="err" id="e-name"></span></div>
        <div class="field"><label for="f-email">${s.fEmail}</label><input id="f-email" name="email" type="email" autocomplete="email" required><span class="err" id="e-email"></span></div>
        <div class="field"><label for="f-type">${s.fType}</label><select id="f-type" name="type">${types}</select></div>
        <div class="field"><label for="f-when">${s.fWhen}</label><input id="f-when" name="when" type="date"></div>
        <fieldset class="field field--wide"><legend>${s.fLang}</legend><div class="chips">${langs}</div></fieldset>
        <div class="field field--wide"><label for="f-msg">${s.fMsg}</label><textarea id="f-msg" name="msg" placeholder="${esc(s.fMsgPh)}" required></textarea><span class="err" id="e-msg"></span></div>
        <div class="form__go"><button class="cta" type="submit">${s.fSend}</button><p class="form__note">${s.fNote}</p></div>
        <p class="form__ok" role="status" aria-live="polite"></p>
      </form>
    </div>
    <footer class="foot">
      <span>${s.footRights}</span>
      <span>${s.footRole}</span>
      <a href="${s.altLangHref}" hreflang="${other}" lang="${other}">${s.altLangLabel}</a>
    </footer>
  </section>

</main>

<!-- The reel bar: chapters, whatever is playing, and the one action. -->
<div class="reel" data-reel data-playing="false" data-idle="${esc(s.nothingPlaying)}" data-np="${esc(s.nowPlaying)}">
  <span class="reel__bar" aria-hidden="true"></span>
  <div class="reel__folio">
    <b>Ngô Tấn Phát</b>
    <nav aria-label="Chapters">
      <a href="#listen" data-ch="listen">${s.chListen}</a>
      <a href="#work" data-ch="work">${s.chWork}</a>
      <a href="#method" data-ch="method">${s.chMethod}</a>
    </nav>
  </div>
  <div class="reel__now">
    <button class="reel__btn" type="button" data-reel-toggle disabled aria-label="${s.play}"><span class="ico-play" aria-hidden="true"></span><span class="ico-pause" aria-hidden="true"></span></button>
    <p class="reel__meta"><small>${s.nowPlaying}</small><span data-reel-title>${s.nothingPlaying}</span></p>
  </div>
  <a class="reel__book" href="#book">${s.book}</a>
</div>

<dialog class="screen" data-screen>
  <div class="screen__bar"><span data-screen-title></span><button type="button" data-screen-close>${s.close}</button></div>
  <video controls playsinline preload="none"></video>
</dialog>

<script>window.METRO = ${JSON.stringify(metroCfg)};</script>
<script src="../scrollcraft.js"></script>
<script src="../site.js"></script>
</body>
</html>
`;
}

for (const L of ['en', 'vi']) {
  const out = join(root, L, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, render(L));
}
// Link previews (Zalo, Messenger, Facebook) read this page without running the redirect, so it carries its own card.
const RV = S.en;
writeFileSync(join(root, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(RV.title)}</title>
<meta name="description" content="${esc(RV.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://ngotanphat.com/">
<meta property="og:site_name" content="Ngô Tấn Phát">
<meta property="og:title" content="${esc(RV.title)}">
<meta property="og:description" content="${esc(RV.desc)}">
<meta property="og:image" content="https://ngotanphat.com/assets/images/share/${RV.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="vi_VN">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<meta http-equiv="refresh" content="0; url=en/"><link rel="canonical" href="https://ngotanphat.com/en/">
<script>location.replace((navigator.language||'').toLowerCase().startsWith('vi')?'vi/':'en/')</script></head>
<body style="background:#0B0D0B;color:#EEE6D8;font-family:system-ui"><p><a href="en/" style="color:inherit">English</a> · <a href="vi/" style="color:inherit">Tiếng Việt</a></p></body></html>
`);
console.log('built en/, vi/, index.html');

// Review form: a page sent to clients after a job. Not linked from the site, not indexed.
// Answers go to the same Formspree inbox as the booking form. Prefill the project with ?p=Brand%20TVC
const RVW = JSON.parse(readFileSync(join(root, 'src', 'review.json'), 'utf8'));
for (const L of ['en', 'vi']) {
  const r = RVW[L];
  const f = (id, label, opt = {}) => `<div class="field${opt.wide ? ' field--wide' : ''}"><label for="r-${id}">${esc(label)}</label>${opt.area
    ? `<textarea id="r-${id}" name="${id}"${opt.ph ? ` placeholder="${esc(opt.ph)}"` : ''}${opt.req ? ' required' : ''}></textarea>`
    : `<input id="r-${id}" name="${id}" type="${opt.type || 'text'}"${opt.ac ? ` autocomplete="${opt.ac}"` : ''}${opt.ph ? ` placeholder="${esc(opt.ph)}"` : ''}${opt.req ? ' required' : ''}>`}${opt.note ? `<p class="form__note">${esc(opt.note)}</p>` : ''}<p class="err" id="re-${id}" aria-live="polite"></p></div>`;
  const out = join(root, r.path, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `<!doctype html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(r.title)}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0B0D0B">
<meta property="og:title" content="${esc(r.title)}">
<meta property="og:description" content="${esc(r.lead)}">
<meta property="og:image" content="https://ngotanphat.com/assets/images/share/og-${L}-quangcao.jpg">
<link rel="icon" href="../../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../../scrollcraft.css">
<link rel="stylesheet" href="../../site.css">
</head>
<body class="rv">
<main class="rv__wrap">
  <header class="rv__top"><a href="../">Ngô Tấn Phát</a><a href="${r.other}" hreflang="${L === 'vi' ? 'en' : 'vi'}">${esc(r.otherLabel)}</a></header>
  <p class="rv__kicker">${esc(r.kicker)}</p>
  <h1 class="rv__h">${esc(r.h)}</h1>
  <p class="rv__lead">${esc(r.lead)}</p>
  <form class="form rv__form" data-review novalidate action="https://formspree.io/f/xqpqjjow" method="POST" data-to="${esc(M.email)}" data-sending="${esc(r.sending)}" data-ok="${esc(r.ok)}" data-fail="${esc(r.fail)}" data-err-name="${esc(r.errName)}" data-err-quote="${esc(r.errQuote)}" data-err-consent="${esc(r.errConsent)}" data-err-email="${esc(r.errEmail)}">
    <input type="hidden" name="form" value="review-${L}">
    <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="rv__hp" aria-hidden="true">
    ${f('name', r.name, { req: true, ac: 'name' })}
    ${f('project', r.project)}
    ${f('role', r.role, { ph: r.rolePh, ac: 'organization-title' })}
    ${f('company', r.company, { ac: 'organization' })}
    ${f('quote', r.quote, { wide: true, area: true, req: true, ph: r.quotePh })}
    <fieldset class="field field--wide" id="r-consent"><legend>${esc(r.consent)}</legend>
      <div class="rv__opts">
        <label><input type="radio" name="consent" value="full"><span>${esc(r.cFull)}</span></label>
        <label><input type="radio" name="consent" value="role-only"><span>${esc(r.cRole)}</span></label>
        <label><input type="radio" name="consent" value="private"><span>${esc(r.cPrivate)}</span></label>
      </div><p class="err" id="re-consent" aria-live="polite"></p></fieldset>
    ${f('better', r.better, { wide: true, area: true, note: r.betterNote })}
    ${f('email', r.email, { wide: true, type: 'email', ac: 'email', note: r.emailNote })}
    <div class="form__go"><button class="cta" type="submit">${esc(r.send)}</button><p class="form__note">${esc(r.note)}</p></div>
    <p class="form__ok" role="status" aria-live="polite"></p>
  </form>
  <p class="rv__back"><a href="../">${esc(r.back)}</a></p>
</main>
<script src="../../review.js"></script>
</body>
</html>
`);
}
console.log('built review pages');
