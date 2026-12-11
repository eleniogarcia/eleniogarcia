#!/usr/bin/env node
// Genera todos los SVG animados del README del perfil (versión dark y light).
//
//   node scripts/build-assets.mjs
//
// Requiere Node 18+ (usa fetch). Los íconos de tecnologías salen de Devicon (MIT)
// y se embeben inline para que los SVG funcionen solos, sin pedir nada a internet.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets');
fs.mkdirSync(OUT, { recursive: true });

const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.18.0/icons';
const PORTFOLIO = 'eleniogarcia.github.io';

/* ------------------------------------------------------------------ */
/* Paleta (la misma del portfolio)                                     */
/* ------------------------------------------------------------------ */
const SANS = "'Segoe UI Variable Display','Segoe UI',-apple-system,BlinkMacSystemFont,Inter,'Helvetica Neue',Arial,'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
const MONO = "'JetBrains Mono','Cascadia Code','SF Mono',SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";

const THEMES = {
  dark: {
    id: 'dark',
    bg1: '#0a0f1d', bg2: '#131b34', panel: '#0f1629', panel2: '#172140',
    border: '#253157', text: '#e9eef8', muted: '#9aa6bd', faint: '#65718c',
    c: '#7cc4ff', v: '#a78bfa', g: '#ffd88a', ok: '#4ade80', pink: '#f472b6',
    grad: ['#7cc4ff', '#a5b4fc', '#ffd88a'],
    btnGrad: ['#7cc4ff', '#a5b4fc', '#ffd88a'], btnText: '#06101f',
    gridOp: 0.07, blobOp: 0.34, glowOp: 0.22, shine: 0.07,
    shadow: 0.55, iconInk: '#e9eef8',
  },
  light: {
    id: 'light',
    bg1: '#fbfcff', bg2: '#edf1fb', panel: '#ffffff', panel2: '#f2f5fc',
    border: '#d8e0ef', text: '#0f172a', muted: '#475571', faint: '#8d99b2',
    c: '#2563eb', v: '#7c3aed', g: '#b45309', ok: '#16a34a', pink: '#db2777',
    grad: ['#2563eb', '#7c3aed', '#b45309'],
    btnGrad: ['#2563eb', '#7c3aed'], btnText: '#ffffff',
    gridOp: 0.07, blobOp: 0.17, glowOp: 0.12, shine: 0.55,
    shadow: 0.16, iconInk: '#0f172a',
  },
};

// La terminal queda oscura en los dos temas, igual que en el portfolio.
const TERM = { bg: '#0b1222', bar: '#121b31', border: '#2a3659', text: '#e9eef8', muted: '#7f8ba6', c: '#7cc4ff', v: '#a78bfa', g: '#ffd88a', ok: '#4ade80' };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n) => Math.round(n * 100) / 100;
const len = (s) => [...s].length;
const pct = (ms, total) => r2((ms / total) * 100);

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const CSS_BASE = `
.sans{font-family:${SANS}}
.mono{font-family:${MONO}}
.fb{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

function svgDoc(w, h, title, css, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${CSS_BASE}${css}
</style>
${body}
</svg>
`;
}

const stops = (colors, op = 1) =>
  colors.map((c, i) => `<stop offset="${r2(i / Math.max(1, colors.length - 1))}" stop-color="${c}"${op === 1 ? '' : ` stop-opacity="${op}"`}/>`).join('');

// Animación SMIL discreta (sirve para el efecto máquina de escribir).
function smilDiscrete(attr, points, total, map) {
  const kt = [];
  const vals = [];
  for (const [ms, v] of points) {
    const k = Math.round(Math.min(1, ms / total) * 100000) / 100000;
    if (kt.length && k <= kt[kt.length - 1]) { vals[vals.length - 1] = map(v); continue; }
    kt.push(k);
    vals.push(map(v));
  }
  if (kt[0] !== 0) { kt.unshift(0); vals.unshift(map(0)); }
  return `<animate attributeName="${attr}" dur="${total}ms" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt.join(';')}" values="${vals.join(';')}"/>`;
}

const flag = (x, y) => `<g transform="translate(${x} ${y})">
  <rect width="24" height="16" rx="3" fill="#74ACDF"/>
  <rect y="5.33" width="24" height="5.34" fill="#ffffff"/>
  <circle cx="12" cy="8" r="2.1" fill="#F6B40E"/>
  <rect x=".5" y=".5" width="23" height="15" rx="2.5" stroke="#000" stroke-opacity=".14"/>
</g>`;

const ICON_PATHS = {
  linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
};

/* ------------------------------------------------------------------ */
/* Íconos de Devicon                                                    */
/* ------------------------------------------------------------------ */
const ICONS = {};

// Algunos íconos tienen una versión más liviana (el Tux original pesa ~190 KB).
const ICON_VARIANT = { linux: "plain" };

// Ajustes por tema para íconos negros (en dark) o blancos (en light).
const ICON_FIX = {
  linux: { dark: { ink: true }, light: { ink: true } },
  express: { dark: { ink: true }, light: { ink: true } },
  vercel: { dark: { ink: true }, light: { ink: true } },
  ollama: { dark: { recolor: ['#000000', '#000'] } },
  pandas: { dark: { recolor: ['#130754'] } },
  mysql: { dark: { swap: [['#00618a', '#4aa3df']] } },
  electron: { dark: { swap: [['#47848f', '#7fc4cf']] } },
  railway: { light: { recolor: ['#ffffff', '#fff', 'white'] } },
};

function parseIcon(name, raw) {
  let svg = raw
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/<([a-z]+):[a-z]+\b[^>]*\/>/gi, '')
    .replace(/<([a-z]+:[a-z]+)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const open = svg.match(/<svg\b[^>]*>/i)[0];
  const attr = (a) => (open.match(new RegExp(`\\s${a}\\s*=\\s*"([^"]*)"`, 'i')) || [])[1];
  const vb = attr('viewBox') || `0 0 ${parseFloat(attr('width')) || 128} ${parseFloat(attr('height')) || 128}`;
  let inner = svg.slice(svg.indexOf(open) + open.length, svg.lastIndexOf('</svg>'));
  const pre = `i-${name}-`;
  inner = inner
    .replace(/\s(?!xlink:)(?!xml:)[a-zA-Z]+:[a-zA-Z-]+="[^"]*"/g, '')
    .replace(/\bid="([^"]+)"/g, `id="${pre}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${pre}$1)`)
    .replace(/(xlink:)?href="#([^"]+)"/g, (m, x, id) => `${x || ''}href="#${pre}${id}"`)
    .replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (m, css) => `<style>${css.replace(/\.([a-zA-Z_][\w-]*)/g, `.${pre}$1`)}</style>`)
    .replace(/\bclass="([^"]+)"/g, (m, cls) => `class="${cls.trim().split(/\s+/).map((c) => pre + c).join(' ')}"`)
    .replace(/>\s+</g, '><')
    .trim();
  return { vb, inner, fill: attr('fill') };
}

async function loadIcons(names) {
  await Promise.all(names.map(async (n) => {
    const res = await fetch(`${DEVICON}/${n}/${n}-${ICON_VARIANT[n] || "original"}.svg`);
    if (!res.ok) throw new Error(`No pude bajar el ícono ${n} (HTTP ${res.status})`);
    ICONS[n] = parseIcon(n, await res.text());
  }));
}

function icon(name, t, x, y, size) {
  const ic = ICONS[name];
  const fix = (ICON_FIX[name] || {})[t.id] || {};
  let inner = ic.inner;
  let fill = ic.fill || '#000';
  if (fix.ink) fill = t.iconInk;
  for (const [from, to] of fix.swap || []) inner = inner.replace(new RegExp(from + '(?![0-9a-f])', 'gi'), to);
  if (fix.recolor) {
    for (const col of fix.recolor) {
      const re = new RegExp(`(fill|stroke)(="|:\\s*)${col.replace('#', '#')}(?![0-9a-f])`, 'gi');
      inner = inner.replace(re, `$1$2${t.iconInk}`);
    }
    if (fix.recolor.some((c) => c.toLowerCase() === fill.toLowerCase())) fill = t.iconInk;
  }
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${ic.vb}" fill="${fill}">${inner}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Banner                                                              */
/* ------------------------------------------------------------------ */
function banner(t) {
  const W = 1200, H = 430, rand = rng(42);
  let css = `
.blob1{animation:d1 19s ease-in-out infinite alternate}
.blob2{animation:d2 23s ease-in-out infinite alternate}
.blob3{animation:d3 17s ease-in-out infinite alternate}
@keyframes d1{to{transform:translate(110px,60px)}}
@keyframes d2{to{transform:translate(-130px,-50px)}}
@keyframes d3{to{transform:translate(80px,-40px)}}
.tw{animation:tw 3.4s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.15}50%{opacity:.95}}
.comet{animation:comet 10s linear infinite}
@keyframes comet{from{stroke-dashoffset:1000}to{stroke-dashoffset:0}}
.ping{animation:ping 2s cubic-bezier(0,0,.2,1) infinite}
@keyframes ping{0%{transform:scale(1);opacity:.65}80%,100%{transform:scale(2.7);opacity:0}}
.wave{transform-box:fill-box;transform-origin:70% 80%;animation:wave 2.8s ease-in-out infinite}
@keyframes wave{0%,62%,100%{transform:rotate(0)}10%,30%{transform:rotate(14deg)}20%{transform:rotate(-8deg)}40%{transform:rotate(-4deg)}50%{transform:rotate(10deg)}}
.rise{animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
.blink{animation:blink 1.05s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.f1{animation:fl 5.2s ease-in-out infinite}
.f2{animation:fl 6.1s ease-in-out -2s infinite}
.f3{animation:fl 5.7s ease-in-out -4s infinite}
@keyframes fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}`;

  let defs = `
<linearGradient id="bg" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse"><stop stop-color="${t.bg1}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient>
<radialGradient id="b1"><stop stop-color="${t.c}" stop-opacity="${t.blobOp}"/><stop offset="1" stop-color="${t.c}" stop-opacity="0"/></radialGradient>
<radialGradient id="b2"><stop stop-color="${t.v}" stop-opacity="${t.blobOp}"/><stop offset="1" stop-color="${t.v}" stop-opacity="0"/></radialGradient>
<radialGradient id="b3"><stop stop-color="${t.grad[2]}" stop-opacity="${r2(t.blobOp * 0.75)}"/><stop offset="1" stop-color="${t.grad[2]}" stop-opacity="0"/></radialGradient>
<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" stroke="${t.c}" stroke-opacity="${t.gridOp}"/></pattern>
<radialGradient id="fadeG" cx="50%" cy="42%" r="68%"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="fade"><rect width="${W}" height="${H}" fill="url(#fadeG)"/></mask>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="26"/></clipPath>
<linearGradient id="name" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="330" y2="0" spreadMethod="reflect">${stops(t.grad)}<animateTransform attributeName="gradientTransform" type="translate" values="0 0;260 0;0 0" dur="7s" repeatCount="indefinite"/></linearGradient>
<linearGradient id="cometG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">${stops(t.grad)}</linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#020617" flood-opacity="${t.shadow}"/></filter>
<filter id="sh2" x="-20%" y="-30%" width="140%" height="190%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#020617" flood-opacity="${r2(t.shadow * 0.8)}"/></filter>`;

  // Fondo: degradé, grilla, auroras y estrellitas.
  let stars = '';
  for (let i = 0; i < 30; i++) {
    const x = r2(20 + rand() * (W - 40)), y = r2(16 + rand() * (H - 32));
    stars += `<circle class="tw" cx="${x}" cy="${y}" r="${r2(0.7 + rand() * 1.3)}" fill="${i % 3 ? t.c : t.v}" style="animation-delay:-${r2(rand() * 4)}s;animation-duration:${r2(2.6 + rand() * 3)}s"/>`;
  }
  let body = `
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)" mask="url(#fade)"/>
  <circle class="blob1" cx="170" cy="50" r="330" fill="url(#b1)"/>
  <circle class="blob2" cx="1070" cy="410" r="390" fill="url(#b2)"/>
  <circle class="blob3" cx="620" cy="480" r="280" fill="url(#b3)"/>
  ${stars}
</g>
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="25.5" stroke="${t.border}" stroke-width="1.5"/>
<rect class="comet" x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="25.5" stroke="url(#cometG)" stroke-width="2" stroke-linecap="round" pathLength="1000" stroke-dasharray="80 920"/>`;

  // Píldora "disponible".
  body += `
<g class="rise" style="animation-delay:.05s">
  <rect x="70" y="52" width="252" height="36" rx="18" fill="${t.panel}" fill-opacity=".72" stroke="${t.border}"/>
  <circle class="ping fb" cx="90" cy="70" r="5" fill="${t.ok}"/>
  <circle cx="90" cy="70" r="4.5" fill="${t.ok}"/>
  <text x="105" y="75.5" class="sans" font-size="15" font-weight="500" fill="${t.muted}">Open to new opportunities</text>
</g>`;

  // Saludo y nombre.
  body += `
<g class="rise" style="animation-delay:.15s">
  <text x="70" y="145" class="wave" font-size="30" fill="#000">👋</text>
  <text x="114" y="144" class="sans" font-size="26" font-weight="500" fill="${t.muted}">¡Hola! I’m</text>
</g>
<text class="sans rise" style="animation-delay:.25s" x="66" y="222" font-size="68" font-weight="800" letter-spacing="-1.6"><tspan fill="url(#name)">Elenio</tspan><tspan fill="${t.text}"> García</tspan></text>
<text class="sans rise" style="animation-delay:.35s" x="66" y="296" font-size="68" font-weight="800" letter-spacing="-1.6" fill="${t.text}">Bustamante</text>`;

  // Rol que se escribe solo.
  const cw = 13.2, fs = 22, x0 = r2(70 + 3 * cw), base = 346;
  const phrases = ['Backend Developer', 'Node.js · Python · SQL', 'APIs, payments & automation'];
  let tms = 900;
  const segs = [];
  for (const p of phrases) {
    const n = len(p), pts = [];
    for (let k = 0; k <= n; k++) pts.push([tms + k * 72, k]);
    const holdEnd = tms + n * 72 + 2300;
    for (let k = n - 1; k >= 0; k--) pts.push([holdEnd + (n - k) * 30, k]);
    tms = holdEnd + n * 30 + 420;
    segs.push(pts);
  }
  const total = tms;
  let role = `<text x="70" y="${base}" class="mono" font-size="${fs}" font-weight="600" fill="${t.c}">~/</text>`;
  phrases.forEach((p, i) => {
    defs += `\n<clipPath id="ph${i}"><rect x="${x0}" y="${base - 24}" width="0" height="34">${smilDiscrete('width', segs[i], total, (k) => (k ? r2(k * cw + 1) : 0))}</rect></clipPath>`;
    role += `<text x="${x0}" y="${base}" class="mono" font-size="${fs}" fill="${t.text}" textLength="${r2(len(p) * cw)}" lengthAdjust="spacing" clip-path="url(#ph${i})">${esc(p)}</text>`;
  });
  role += `<rect class="blink" x="${x0}" y="${base - 19}" width="11" height="24" rx="2" fill="${t.c}">${smilDiscrete('x', segs.flat(), total, (k) => r2(x0 + k * cw + 2))}</rect>`;
  body += `\n<g class="rise" style="animation-delay:.45s">${role}</g>`;

  // Ubicación.
  body += `
<g class="rise" style="animation-delay:.55s">
  ${flag(70, 376)}
  <text x="104" y="389.5" class="sans" font-size="17" fill="${t.muted}">Villa Mercedes, San Luis · Argentina</text>
</g>`;

  // Terminal.
  const TX = 700, TY = 76, TW = 440, TH = 268, lx = TX + 22, tcw = 8.7, tfs = 14.5;
  const CYCLE = 18000, OUT_AT = 17100, GONE_AT = 17700;
  const P = `<tspan fill="${TERM.c}">elenio@sanluis</tspan><tspan fill="${TERM.muted}">:</tspan><tspan fill="${TERM.v}">~</tspan><tspan fill="${TERM.muted}">$</tspan>`;
  const cmdX = r2(lx + 18 * tcw);
  const K = (s) => [s, TERM.c], S = (s) => [s, TERM.g], U = (s) => [s, TERM.muted];
  const lines = [
    { at: 300, cmd: 'whoami' },
    { at: 1300, segs: [['Elenio García', TERM.text], [' · ', TERM.muted], ['Backend Developer', TERM.c]] },
    { at: 1900, cmd: 'cat stack.json' },
    { at: 3250, segs: [U('{ '), K('"back"'), U(': ['), S('"Node.js"'), U(', '), S('"Express"'), U(', '), S('"FastAPI"'), U('],')] },
    { at: 3500, segs: [U('  '), K('"db"'), U(':   ['), S('"PostgreSQL"'), U(', '), S('"MySQL"'), U(', '), S('"MongoDB"'), U('],')] },
    { at: 3750, segs: [U('  '), K('"ai"'), U(':   ['), S('"scikit-learn"'), U(', '), S('"RAG"'), U(', '), S('"Ollama"'), U('] }')] },
    { at: 4500, cmd: 'echo $MOOD' },
    { at: 5650, segs: [['shipping to production, mate in hand ', TERM.ok]], emoji: '🧉' },
    { at: 6300, cursor: true },
  ];
  let term = `
<g filter="url(#sh)"><rect x="${TX}" y="${TY}" width="${TW}" height="${TH}" rx="16" fill="${TERM.bg}"/></g>
<path d="M${TX} ${TY + 16}a16 16 0 0 1 16-16h${TW - 32}a16 16 0 0 1 16 16v20h-${TW}z" fill="${TERM.bar}"/>
<path d="M${TX} ${TY + 36}h${TW}" stroke="${TERM.border}"/>
<rect x="${TX + 0.5}" y="${TY + 0.5}" width="${TW - 1}" height="${TH - 1}" rx="15.5" stroke="${TERM.border}"/>
<circle cx="${TX + 20}" cy="${TY + 18}" r="6" fill="#ff5f57"/><circle cx="${TX + 40}" cy="${TY + 18}" r="6" fill="#febc2e"/><circle cx="${TX + 60}" cy="${TY + 18}" r="6" fill="#28c840"/>
<text x="${TX + TW / 2}" y="${TY + 22}" text-anchor="middle" class="mono" font-size="12" fill="#6f7c99">elenio@sanluis: ~</text>`;
  lines.forEach((ln, i) => {
    const y = r2(TY + 62 + i * 24);
    css += `\n.tl${i}{animation:tl${i} ${CYCLE}ms linear infinite}@keyframes tl${i}{0%,${pct(ln.at, CYCLE)}%{opacity:0;transform:translateY(5px)}${pct(ln.at + 260, CYCLE)}%,${pct(OUT_AT, CYCLE)}%{opacity:1;transform:translateY(0)}${pct(GONE_AT, CYCLE)}%,100%{opacity:0;transform:translateY(0)}}`;
    let inner = '';
    if (ln.cmd !== undefined || ln.cursor) {
      inner += `<text x="${lx}" y="${y}" class="mono" font-size="${tfs}" textLength="${r2(17 * tcw)}" lengthAdjust="spacing">${P}</text>`;
    }
    if (ln.cmd) {
      const n = len(ln.cmd), start = ln.at + 300, pts = [];
      for (let k = 0; k <= n; k++) pts.push([start + k * 85, k]);
      defs += `\n<clipPath id="cmd${i}"><rect x="${cmdX}" y="${y - 14}" width="0" height="20">${smilDiscrete('width', pts, CYCLE, (k) => (k ? r2(k * tcw + 1) : 0))}</rect></clipPath>`;
      inner += `<text x="${cmdX}" y="${y}" class="mono" font-size="${tfs}" fill="${TERM.text}" textLength="${r2(n * tcw)}" lengthAdjust="spacing" clip-path="url(#cmd${i})">${esc(ln.cmd)}</text>`;
    }
    if (ln.cursor) inner += `<rect class="blink" x="${cmdX}" y="${y - 12}" width="8" height="15" rx="1.5" fill="${TERM.c}"/>`;
    if (ln.segs) {
      const plain = ln.segs.map((s) => s[0]).join('');
      const tl = ln.emoji ? '' : ` textLength="${r2(len(plain) * tcw)}" lengthAdjust="spacing"`;
      inner += `<text x="${lx}" y="${y}" class="mono" font-size="${tfs}" xml:space="preserve" style="white-space:pre"${tl}>${ln.segs.map(([s, c]) => `<tspan fill="${c}">${esc(s)}</tspan>`).join('')}${ln.emoji ? `<tspan fill="#fff">${ln.emoji}</tspan>` : ''}</text>`;
    }
    term += `\n<g class="tl${i}">${inner}</g>`;
  });
  body += `\n<g class="rise" style="animation-delay:.3s">${term}\n</g>`;

  // Chips flotantes con íconos reales.
  const chip = (x, y, ic, label, cls) => {
    const w = r2(50 + len(label) * 7.7);
    return `<g class="${cls}"><g transform="translate(${x} ${y})" filter="url(#sh2)">
  <rect width="${w}" height="40" rx="12" fill="${t.panel}" stroke="${t.border}"/>
  ${icon(ic, t, 12, 9, 22)}
  <text x="42" y="25" class="sans" font-size="14" font-weight="600" fill="${t.text}">${esc(label)}</text>
</g></g>`;
  };
  body += `
<g class="rise" style="animation-delay:.7s">
${chip(1028, 50, 'nodejs', 'Node.js', 'f1')}
${chip(1052, 318, 'python', 'Python', 'f2')}
${chip(584, 102, 'postgresql', 'PostgreSQL', 'f3')}
</g>`;

  // Notificaciones que van rotando.
  const notifs = [
    ['💳', 'Payment approved', 'Mercado Pago webhook verified'],
    ['🛒', 'New order', 'SimpleBuy · online store'],
    ['✅', 'E2E tests passing', 'Playwright · GitHub Actions'],
  ];
  const NC = notifs.length * 4000;
  notifs.forEach(([emo, title, sub], i) => {
    const s = i * 4000;
    css += `\n.n${i}{opacity:${i ? 0 : 1};animation:n${i} ${NC}ms ease-in-out infinite}@keyframes n${i}{0%,${pct(s + 60, NC)}%{opacity:0;transform:translateY(14px)}${pct(s + 520, NC)}%,${pct(s + 3480, NC)}%{opacity:1;transform:translateY(0)}${pct(s + 3920, NC)}%,100%{opacity:0;transform:translateY(-10px)}}`;
    body += `
<g class="n${i}"><g transform="translate(632 344)" filter="url(#sh2)">
  <rect width="292" height="60" rx="14" fill="${t.panel}" stroke="${t.border}"/>
  <rect x="11" y="11" width="38" height="38" rx="10" fill="${t.panel2}"/>
  <text x="30" y="36.5" text-anchor="middle" font-size="19" fill="#000">${emo}</text>
  <text x="61" y="27" class="sans" font-size="15" font-weight="700" fill="${t.text}">${esc(title)}</text>
  <text x="61" y="46" class="sans" font-size="13" fill="${t.muted}">${esc(sub)}</text>
</g></g>`;
  });

  return svgDoc(W, H, 'Elenio García Bustamante — Backend Developer · Node.js · Python · SQL', css, `<defs>${defs}\n</defs>${body}`);
}

/* ------------------------------------------------------------------ */
/* Botones                                                             */
/* ------------------------------------------------------------------ */
function button(kind, t) {
  const W = 240, H = 60;
  const isP = kind === 'portfolio';
  const css = `
.shine{animation:shine 4.2s ease-in-out infinite}
@keyframes shine{0%,55%{transform:translateX(-140px)}85%,100%{transform:translateX(300px)}}
.nudge{animation:nudge 1.8s ease-in-out infinite}
@keyframes nudge{0%,100%{transform:translate(0,0)}50%{transform:translate(3px,-3px)}}`;
  const defs = `
<clipPath id="btn"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16"/></clipPath>
<linearGradient id="fill" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">${stops(t.btnGrad)}</linearGradient>
<linearGradient id="edge" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse">${stops(t.grad)}</linearGradient>
<linearGradient id="shineG" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${isP ? 0.45 : t.id === 'dark' ? 0.12 : 0.7}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const ink = isP ? t.btnText : t.text;
  const glyph = isP
    ? `<g transform="translate(24 18)" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></g>`
    : `<g transform="translate(24 18)"><rect x="2" y="2" width="20" height="20" rx="3" fill="#ffffff"/><path d="${ICON_PATHS.linkedin}" fill="#0A66C2"/></g>`;
  const body = `
<g clip-path="url(#btn)">
  <rect width="${W}" height="${H}" fill="${isP ? 'url(#fill)' : t.panel}"/>
  <g class="shine"><rect x="0" y="-20" width="90" height="${H + 40}" fill="url(#shineG)" transform="skewX(-20)"/></g>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" stroke="${isP ? '#ffffff' : 'url(#edge)'}" stroke-opacity="${isP ? 0.25 : 0.9}" stroke-width="1.5"/>
${glyph}
<text x="60" y="36.5" class="sans" font-size="18" font-weight="700" fill="${ink}">${isP ? 'My portfolio' : 'LinkedIn'}</text>
<g class="nudge"><path d="M${W - 40} 36l8-8m0 0h-6.5m6.5 0v6.5" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return svgDoc(W, H, isP ? 'Visit my portfolio' : 'Connect on LinkedIn', css, `<defs>${defs}\n</defs>${body}`);
}

/* ------------------------------------------------------------------ */
/* Encabezados de sección                                              */
/* ------------------------------------------------------------------ */
function header(num, title, t) {
  const W = 860, H = 96, cx = W / 2;
  const css = `
.grow{animation:grow 1.1s cubic-bezier(.2,.8,.2,1) both}
@keyframes grow{from{transform:scaleX(0)}}
.rise{animation:rise .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
.glint{animation:glint 3.6s ease-in-out infinite}
@keyframes glint{0%,15%{transform:translateX(-46px);opacity:0}30%{opacity:1}70%{opacity:1}85%,100%{transform:translateX(46px);opacity:0}}`;
  const defs = `
<linearGradient id="l" x1="${cx - 150}" y1="0" x2="${cx - 40}" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${t.c}" stop-opacity="0"/><stop offset="1" stop-color="${t.c}"/></linearGradient>
<linearGradient id="r" x1="${cx + 40}" y1="0" x2="${cx + 150}" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${t.v}"/><stop offset="1" stop-color="${t.v}" stop-opacity="0"/></linearGradient>
<linearGradient id="u" x1="${cx - 40}" y1="0" x2="${cx + 40}" y2="0" gradientUnits="userSpaceOnUse">${stops(t.grad)}</linearGradient>
<radialGradient id="dot"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  const body = `
<path class="grow fb" d="M${cx - 150} 20.5H${cx - 40}" stroke="url(#l)" stroke-width="1.5" stroke-linecap="round"/>
<path class="grow fb" d="M${cx + 40} 20.5H${cx + 150}" stroke="url(#r)" stroke-width="1.5" stroke-linecap="round"/>
<text x="${cx}" y="25" text-anchor="middle" class="mono rise" font-size="13" font-weight="600" letter-spacing="2" fill="${t.c}">// ${num}</text>
<text x="${cx}" y="66" text-anchor="middle" class="sans rise" style="animation-delay:.12s" font-size="31" font-weight="800" letter-spacing="-.6" fill="${t.text}">${esc(title)}</text>
<rect class="grow fb" style="animation-delay:.25s" x="${cx - 40}" y="80" width="80" height="4" rx="2" fill="url(#u)"/>
<ellipse class="glint" cx="${cx}" cy="82" rx="12" ry="3" fill="url(#dot)" fill-opacity=".9"/>`;
  return svgDoc(W, H, `${num} · ${title}`, css, `<defs>${defs}\n</defs>${body}`);
}

/* ------------------------------------------------------------------ */
/* Números (con efecto "cuentakilómetros")                             */
/* ------------------------------------------------------------------ */
function numbers(t) {
  const W = 860, gap = 16, TW = (W - 2 * gap) / 3, TH = 124, H = TH * 2 + gap;
  const stats = [
    { v: '1.5+', a: 'years building systems', b: 'in production', e: '🚀' },
    { v: '4', a: 'systems in real-world use', b: '(SaaS, e-commerce, desktop)', e: '🧩' },
    { v: '~200', a: 'orders per month', b: 'on SimpleBuy', e: '🛒' },
    { v: '600', a: 'products digitized', b: 'for Mielissimo', e: '🍬' },
    { v: '105', a: 'members managed', b: 'at Club Judicial', e: '🏛️' },
    { v: '0.83', a: 'AUC on my dropout', b: 'prediction model', e: '🎯' },
  ];
  let css = `
.up{animation:up .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes up{from{opacity:0;transform:translateY(16px)}}
.sweep{animation:sweep 7s ease-in-out 2.2s infinite}
@keyframes sweep{0%{transform:translateX(-260px)}35%,100%{transform:translateX(${W + 60}px)}}`;
  let defs = `
<linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${t.shine}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  let tilesClip = '', body = '';
  const fsz = 44, lh = 52;
  stats.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = r2(col * (TW + gap)), y = row * (TH + gap);
    tilesClip += `<rect x="${x}" y="${y}" width="${r2(TW)}" height="${TH}" rx="18"/>`;
    // Cada tarjeta tiene su propio degradé para que el color no se corte.
    defs += `\n<linearGradient id="num${i}" x1="${r2(x + 24)}" y1="0" x2="${r2(x + 154)}" y2="0" gradientUnits="userSpaceOnUse">${stops(t.grad)}</linearGradient>`;
    // Columnas de dígitos que ruedan hasta su valor final.
    let cx = x + 24, digits = '';
    [...s.v].forEach((ch, j) => {
      const isD = /\d/.test(ch);
      const cwid = isD ? fsz * 0.62 : ch === '.' ? fsz * 0.3 : fsz * 0.6;
      const mid = r2(cx + cwid / 2);
      const base = y + 62;
      if (isD) {
        const d = +ch, off = (10 + d) * lh, id = `c${i}_${j}`;
        defs += `\n<clipPath id="${id}"><rect x="${r2(cx - 2)}" y="${base - 42}" width="${r2(cwid + 4)}" height="${lh}"/></clipPath>`;
        let strip = '';
        for (let k = 0; k <= 10 + d; k++) strip += `<text x="${mid}" y="${base + k * lh}" text-anchor="middle">${k % 10}</text>`;
        css += `\n.${id}{transform:translateY(-${off}px);animation:${id} ${r2(1.5 + j * 0.25)}s cubic-bezier(.15,.85,.25,1) ${r2(0.35 + i * 0.12)}s both}@keyframes ${id}{from{transform:translateY(0)}}`;
        digits += `<g clip-path="url(#${id})"><g class="${id}">${strip}</g></g>`;
      } else {
        digits += `<text x="${mid}" y="${base}" text-anchor="middle">${esc(ch)}</text>`;
      }
      cx += cwid;
    });
    body += `
<g class="up" style="animation-delay:${r2(i * 0.1)}s">
  <rect x="${x + 0.75}" y="${y + 0.75}" width="${r2(TW - 1.5)}" height="${TH - 1.5}" rx="17.25" fill="${t.panel}" stroke="${t.border}" stroke-width="1.5"/>
  <text x="${r2(x + TW - 30)}" y="${y + 46}" text-anchor="middle" font-size="24" fill="#000">${s.e}</text>
  <g class="sans" font-size="${fsz}" font-weight="800" fill="url(#num${i})">${digits}</g>
  <text x="${x + 24}" y="${y + 88}" class="sans" font-size="14.5" fill="${t.muted}">${esc(s.a)}</text>
  <text x="${x + 24}" y="${y + 107}" class="sans" font-size="14.5" fill="${t.muted}">${esc(s.b)}</text>
</g>`;
  });
  defs += `\n<clipPath id="tiles">${tilesClip}</clipPath>`;
  body += `\n<g clip-path="url(#tiles)"><g class="sweep"><rect x="0" y="-40" width="200" height="${H + 80}" fill="url(#sw)" transform="skewX(-18)"/></g></g>`;
  return svgDoc(W, H, 'By the numbers: 1.5+ years in production, 4 live systems, ~200 orders/month, 600 products, 105 members, AUC 0.83', css, `<defs>${defs}\n</defs>${body}`);
}

/* ------------------------------------------------------------------ */
/* Tarjetas de proyectos                                               */
/* ------------------------------------------------------------------ */
const PROJECTS = [
  {
    id: 'simplebuy', title: 'SimpleBuy', emoji: '🛒', accent: '#ff7a1a', status: 'prod', role: 'Co-founder · Backend / Full Stack',
    tagline: 'Multi-tenant SaaS for online stores',
    desc: ['Every store gets its own subdomain and goes live in', '3 minutes. Mercado Pago webhooks with zero lost', 'payments, plus Telegram and email notifications.'],
    tags: ['Node.js', 'Express', 'MongoDB', 'React', 'AWS S3'], link: 'simplebuy.com.ar',
  },
  {
    id: 'mielissimo', title: 'Mielissimo', emoji: '🍬', accent: '#f472b6', status: 'prod', role: 'Freelance',
    tagline: 'Online store + point of sale',
    desc: ['Digitized a candy store with 600 products: an', 'e-commerce site and a barcode point of sale, all', 'on a REST API with PostgreSQL (Supabase).'],
    tags: ['Node.js', 'Express', 'PostgreSQL', 'Railway', 'Vercel'], link: 'mielissimo.com.ar',
  },
  {
    id: 'club', title: 'Club Judicial VM', emoji: '🏛️', accent: '#60a5fa', status: 'prod', role: 'Internship · Database lead',
    tagline: 'Members, rentals, dues and payments',
    desc: ['I owned the database: MySQL 8 in 3NF for 105', 'members, 31 use cases, scheduled events, FULLTEXT', 'indexes and an Excel import with rollback.'],
    tags: ['MySQL 8', 'SQL', 'GitFlow', 'GitHub Actions', 'Playwright'], link: 'clubjudicialvm.com.ar',
  },
  {
    id: 'panaderia', title: 'Panadería Catalina', emoji: '🥐', accent: '#f59e0b', status: 'done', role: 'Freelance · Desktop app',
    tagline: 'Recipe costs, cash register & QR payments',
    desc: ['A desktop app that let a bakery know the real cost', 'of every recipe for the first time, with cash register,', 'sales and Mercado Pago QR. Shipped in 2 months.'],
    tags: ['Electron', 'SQLite', 'JavaScript', 'Mercado Pago'],
  },
  {
    id: 'tesis', title: 'Dropout early warning', emoji: '🎓', accent: '#a78bfa', status: 'wip', role: 'Final project · UNViMe',
    tagline: 'Detect early, reach out in time',
    desc: ['ML model (AUC 0.83) on real SIU-Guaraní data that', 'catches 4 out of 5 dropouts contacting half the', 'cohort, plus a local RAG so tutors can ask questions.'],
    tags: ['Python', 'scikit-learn', 'PostgreSQL', 'ChromaDB', 'Ollama'],
  },
  {
    id: 'arbitraje', title: 'ArbitrajeBot', emoji: '🤖', accent: '#34d399', status: 'side', role: 'Personal project',
    tagline: 'A 24/7 crypto opportunity hunter',
    desc: ['Watches 10 exchanges in parallel and verifies every', 'opportunity against the live API before alerting on', 'Telegram/WhatsApp. Backoff, rate limits and dedup.'],
    tags: ['Python', 'asyncio', 'FastAPI', 'Docker', 'pytest'],
  },
];

const STATUS = {
  prod: { label: 'In production', key: 'ok' },
  done: { label: 'Delivered', key: 'c' },
  wip: { label: 'Thesis in progress', key: 'g' },
  side: { label: 'Side project', key: 'v' },
};

function card(p, t, idx) {
  const W = 440, H = 272;
  const st = STATUS[p.status], sc = t[st.key];
  const css = `
.pulse{animation:pulse 2s cubic-bezier(0,0,.2,1) infinite}
@keyframes pulse{0%{transform:scale(1);opacity:.6}80%,100%{transform:scale(2.6);opacity:0}}
.bob{animation:bob 4.5s ease-in-out infinite}
@keyframes bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(-4deg)}}
.shine{animation:shine 8s ease-in-out ${r2(1 + idx * 0.9)}s infinite}
@keyframes shine{0%{transform:translateX(-220px)}30%,100%{transform:translateX(${W + 120}px)}}
.go{animation:go 1.8s ease-in-out infinite}
@keyframes go{0%,100%{transform:translate(0,0)}50%{transform:translate(2px,-2px)}}`;
  const defs = `
<clipPath id="cl"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="19"/></clipPath>
<linearGradient id="bd" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="${H}">
  <stop stop-color="${t.c}"/><stop offset=".35" stop-color="${t.border}"/><stop offset=".65" stop-color="${t.border}"/><stop offset="1" stop-color="${p.accent}"/>
  <animateTransform attributeName="gradientTransform" type="rotate" from="0 ${W / 2} ${H / 2}" to="360 ${W / 2} ${H / 2}" dur="9s" repeatCount="indefinite"/>
</linearGradient>
<radialGradient id="glow" cx="${W - 30}" cy="10" r="230" gradientUnits="userSpaceOnUse"><stop stop-color="${p.accent}" stop-opacity="${t.glowOp}"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.accent}" stop-opacity=".28"/><stop offset="1" stop-color="${t.v}" stop-opacity=".14"/></linearGradient>
<linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${t.id === 'dark' ? 0.06 : 0.5}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const pillW = r2(34 + len(st.label) * 6.9);
  let tags = '', tx = 24;
  for (const tg of p.tags) {
    const w = r2(16 + len(tg) * 6.75);
    tags += `<rect x="${tx}" y="206" width="${w}" height="24" rx="7" fill="${t.c}" fill-opacity="${t.id === 'dark' ? 0.1 : 0.07}" stroke="${t.c}" stroke-opacity=".25"/><text x="${r2(tx + w / 2)}" y="222" text-anchor="middle" class="mono" font-size="11.2" fill="${t.c}">${esc(tg)}</text>`;
    tx = r2(tx + w + 6);
  }
  if (tx > W - 18) throw new Error(`Las etiquetas de ${p.id} no entran (${tx}px)`);
  const linkText = p.link ? p.link : `more on ${PORTFOLIO}`;
  const body = `
<g clip-path="url(#cl)">
  <rect width="${W}" height="${H}" fill="${t.panel}"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g class="shine"><rect x="0" y="-30" width="140" height="${H + 60}" fill="url(#sw)" transform="skewX(-18)"/></g>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="19" stroke="url(#bd)" stroke-width="1.5"/>
<rect x="24" y="22" width="${pillW}" height="26" rx="13" fill="${sc}" fill-opacity=".12" stroke="${sc}" stroke-opacity=".35"/>
<circle class="pulse fb" cx="39" cy="35" r="4" fill="${sc}"/><circle cx="39" cy="35" r="4" fill="${sc}"/>
<text x="51" y="39.5" class="sans" font-size="12.5" font-weight="600" fill="${sc}">${esc(st.label)}</text>
<text x="${W - 24}" y="39" text-anchor="end" class="mono" font-size="11" fill="${t.faint}">${esc(p.role)}</text>
<rect x="24" y="64" width="52" height="52" rx="15" fill="url(#tile)" stroke="${t.border}"/>
<text class="bob fb" x="50" y="99" text-anchor="middle" font-size="26" fill="#000">${p.emoji}</text>
<text x="92" y="89" class="sans" font-size="22.5" font-weight="800" letter-spacing="-.4" fill="${t.text}">${esc(p.title)}</text>
<text x="92" y="111" class="sans" font-size="13.5" font-weight="600" fill="${t.c}">${esc(p.tagline)}</text>
${p.desc.map((l, i) => `<text x="24" y="${148 + i * 20}" class="sans" font-size="13.5" fill="${t.muted}">${esc(l)}</text>`).join('\n')}
${tags}
<g class="go"><path d="M24 255l7-7m0 0h-5.5m5.5 0v5.5" stroke="${t.c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>
<text x="38" y="256" class="mono" font-size="11.5" fill="${t.c}">${esc(linkText)}</text>`;
  return svgDoc(W, H, `${p.title} — ${p.tagline}`, css, `<defs>${defs}\n</defs>${body}`);
}

/* ------------------------------------------------------------------ */
/* Stack                                                               */
/* ------------------------------------------------------------------ */
const STACK = [
  ['nodejs', 'Node.js'], ['express', 'Express'], ['python', 'Python'], ['fastapi', 'FastAPI'],
  ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'],
  ['mongodb', 'MongoDB'], ['sqlite', 'SQLite'], ['supabase', 'Supabase'], ['pandas', 'pandas'],
  ['scikitlearn', 'scikit-learn'], ['ollama', 'Ollama'], ['pytest', 'pytest'], ['playwright', 'Playwright'],
  ['react', 'React'], ['vitejs', 'Vite'], ['electron', 'Electron'], ['docker', 'Docker'],
  ['linux', 'Linux'], ['git', 'Git'], ['githubactions', 'GitHub Actions'], ['vercel', 'Vercel'],
];

function stack(t) {
  const COLS = 8, CW = 102, W = 860, TS = 64, RH = 112, top = 22;
  const rows = Math.ceil(STACK.length / COLS), H = top + rows * RH - 4;
  const x0 = (W - COLS * CW) / 2;
  let css = `
.pop{animation:pop .7s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes pop{from{opacity:0;transform:scale(.5) translateY(14px)}}
.fl{animation:fl 3.6s ease-in-out infinite}
@keyframes fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}`;
  let body = '';
  STACK.forEach(([ic, label], i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    const cx = x0 + col * CW + CW / 2, y = top + row * RH;
    const tx = r2(cx - TS / 2);
    body += `
<g class="pop fb" style="animation-delay:${r2(0.15 + (row + col) * 0.07)}s"><g class="fl" style="animation-delay:-${r2(col * 0.32 + row * 0.5)}s">
  <rect x="${tx}" y="${y}" width="${TS}" height="${TS}" rx="18" fill="${t.panel}" stroke="${t.border}" stroke-width="1.2"/>
  ${icon(ic, t, r2(tx + 14), y + 14, 36)}
  <text x="${r2(cx)}" y="${y + TS + 22}" text-anchor="middle" class="sans" font-size="12.5" font-weight="500" fill="${t.muted}">${esc(label)}</text>
</g></g>`;
  });
  return svgDoc(W, H, `Tech stack: ${STACK.map((s) => s[1]).join(', ')}`, css, body);
}

/* ------------------------------------------------------------------ */
/* Footer con olas                                                     */
/* ------------------------------------------------------------------ */
function footer(t) {
  const W = 860, H = 170;
  const wave = (amp, wl, y, phase) => {
    let d = `M${-wl} ${H}`;
    for (let x = -wl; x <= W + wl; x += 10) d += `L${x} ${r2(y + amp * Math.sin(((x + phase) / wl) * Math.PI * 2))}`;
    return `${d}L${W + wl} ${H}Z`;
  };
  const css = `
.w1{animation:w1 9s linear infinite}
.w2{animation:w2 13s linear infinite}
.w3{animation:w1 17s linear infinite}
@keyframes w1{from{transform:translateX(0)}to{transform:translateX(220px)}}
@keyframes w2{from{transform:translateX(0)}to{transform:translateX(-260px)}}
.rise{animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
.steam{animation:steam 2.6s ease-in infinite}
@keyframes steam{0%{opacity:0;transform:translateY(6px) scaleX(.6)}35%{opacity:.5}100%{opacity:0;transform:translateY(-16px) scaleX(1.3)}}`;
  const defs = `
<linearGradient id="g1" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse">${stops(t.grad, 0.22)}</linearGradient>
<linearGradient id="g2" x1="${W}" y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">${stops(t.grad, 0.16)}</linearGradient>
<linearGradient id="g3" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse">${stops(t.grad, 0.1)}</linearGradient>
<linearGradient id="fadeX" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="m"><rect width="${W}" height="${H}" fill="url(#fadeX)"/></mask>`;
  const body = `
<g mask="url(#m)">
  <path class="w3" d="${wave(9, 260, 118, 40)}" fill="url(#g3)"/>
  <path class="w2" d="${wave(7, 260, 128, 120)}" fill="url(#g2)"/>
  <path class="w1" d="${wave(6, 220, 138, 0)}" fill="url(#g1)"/>
</g>
<g class="rise">
  <text x="${W / 2}" y="46" text-anchor="middle" class="sans" font-size="26" font-weight="800" letter-spacing="-.4" fill="${t.text}">Thanks for stopping by!</text>
  <text x="${W / 2}" y="76" text-anchor="middle" class="sans" font-size="15" fill="${t.muted}">¡Gracias por pasar! Have a great one, mate in hand</text>
</g>
<g transform="translate(${W / 2 - 13} 84)">
  <ellipse class="steam fb" cx="10" cy="4" rx="2.5" ry="6" fill="${t.faint}"/>
  <ellipse class="steam fb" style="animation-delay:.9s" cx="17" cy="2" rx="2.5" ry="6" fill="${t.faint}"/>
</g>
<text x="${W / 2}" y="124" text-anchor="middle" font-size="26" fill="#000">🧉</text>`;
  return svgDoc(W, H, 'Thanks for stopping by! ¡Gracias por pasar!', css, `<defs>${defs}\n</defs>${body}`);
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */
const HEADERS = [
  ['about', '01', 'About me'],
  ['numbers', '02', 'By the numbers'],
  ['projects', '03', "Things I've built"],
  ['stack', '04', 'My toolbox'],
  ['activity', '05', 'Coding activity'],
  ['contact', '06', "Let's talk"],
];

await loadIcons([...new Set([...STACK.map((s) => s[0]), 'nodejs', 'python', 'postgresql'])]);

const files = {};
for (const t of Object.values(THEMES)) {
  files[`banner-${t.id}.svg`] = banner(t);
  files[`btn-portfolio-${t.id}.svg`] = button('portfolio', t);
  files[`btn-linkedin-${t.id}.svg`] = button('linkedin', t);
  for (const [id, num, title] of HEADERS) files[`h-${id}-${t.id}.svg`] = header(num, title, t);
  files[`numbers-${t.id}.svg`] = numbers(t);
  PROJECTS.forEach((p, i) => { files[`card-${p.id}-${t.id}.svg`] = card(p, t, i); });
  files[`stack-${t.id}.svg`] = stack(t);
  files[`footer-${t.id}.svg`] = footer(t);
}

for (const [name, svg] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), svg);
  console.log(`${name.padEnd(30)} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
}
console.log(`\n${Object.keys(files).length} SVG generados en ${path.relative(process.cwd(), OUT) || OUT}`);
