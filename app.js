'use strict';
/* ==========================================================================
   FleetHub — Fleet, rentals, inspections & contracts (proof of concept)
   Plain HTML/CSS/JS. All data is DUMMY data stored in this browser only
   (localStorage). In the real product this moves to a backend + database.
   ========================================================================== */

const APP_NAME = 'FleetHub';
const STORE_KEY = 'fleethub-demo-v1';
const DATA_VERSION = 4; // bump when the dummy data changes shape
const SERVICE_INTERVAL = 15000;

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const num = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const money = n => (n < 0 ? '−R ' : 'R ') + num(Math.abs(n));
const moneyK = n => n >= 1000 ? 'R' + (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.0', '') + 'k' : 'R' + Math.round(n);
const fmtKm = n => num(n) + ' km';
const sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TODAY = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
const addDays = (n, b = TODAY) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + n);
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const TODAY_ISO = iso(TODAY);
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmtDate = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const fmtShort = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const fmtTs = ts => { const d = new Date(ts); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const nowTs = () => { const d = new Date(); return `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const rel = s => {
  const n = diffDays(TODAY_ISO, s);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
};
const monthKey = s => s.slice(0, 7);
const CUR_MONTH = monthKey(TODAY_ISO);
const monthLabel = (k, long) => { const [y, m] = k.split('-').map(Number); return `${(long ? MONTHS_LONG : MONTHS)[m - 1]} ${y}`; };
const daysInMonth = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const lastMonths = n => Array.from({ length: n }, (_, i) => iso(new Date(TODAY.getFullYear(), TODAY.getMonth() - (n - 1 - i), 1)).slice(0, 7));
const maxS = (a, b) => (a > b ? a : b);
const minS = (a, b) => (a < b ? a : b);
const overlapDays = (aS, aE, bS, bE) => Math.max(0, diffDays(maxS(aS, bS), minS(aE, bE)));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const initials = name => String(name).split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const maskId = id => id ? `${id.slice(0, 6)} •••• ${id.slice(-3)}` : '—';
const intlPhone = p => '27' + String(p).replace(/\D/g, '').replace(/^27/, '').replace(/^0/, '');

function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = p < 0 ? 0 : 255, f = Math.abs(p) / 100;
  r = Math.round((t - r) * f + r); g = Math.round((t - g) * f + g); b = Math.round((t - b) * f + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- icons (stroke icons, 24x24) ---------- */
const I = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  fuel: '<path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  back: '<path d="m12 19-7-7 7-7M19 12H5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  pen: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  trend: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  swap: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  id: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  bus: '<path d="M4 17V6a2 2 0 0 1 2-2h11a3 3 0 0 1 3 2.6l1 5.4v5h-2M9 17h6M4 17H3M4 11h16.5M10 4v7M15 4v7"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
};
const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[name] || ''}</svg>`;
const chip = (label, cls = 'grey') => `<span class="chip ${cls}">${esc(label)}</span>`;
const avatar = (name, size = '') => `<span class="avatar ${size}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;

/* ---------- car illustration ---------- */
const BODIES = {
  sedan: {
    shell: 'M16 72 C14 62 18 56 30 54 L60 50 L84 32 C90 28 96 26 104 26 L140 26 C148 26 154 28 160 33 L180 50 C196 52 206 57 206 66 L206 72 C206 75 204 76 201 76 L182 76 A17 17 0 0 0 148 76 L72 76 A17 17 0 0 0 38 76 L20 76 C17 76 16 74 16 72 Z',
    windows: ['M90 50 L101 34 C103 31 106 30 110 30 L120 30 L120 50 Z', 'M126 30 L140 30 C146 30 150 32 154 36 L167 50 L126 50 Z'],
    door: 'M123 52 L123 74', line: 'M30 61 L200 61',
  },
  suv: {
    shell: 'M14 72 C12 60 13 46 17 34 C19 26 25 21 35 21 L148 21 C158 21 163 23 168 29 L186 48 C198 50 208 55 208 64 L208 72 C208 75 206 76 203 76 L182 76 A17 17 0 0 0 148 76 L72 76 A17 17 0 0 0 38 76 L18 76 C15 76 14 74 14 72 Z',
    windows: ['M24 46 L27 31 C28 27 31 25 35 25 L82 25 L82 46 Z', 'M88 25 L122 25 L122 46 L88 46 Z', 'M128 25 L148 25 C155 25 159 27 163 31 L176 46 L128 46 Z'],
    door: 'M125 48 L125 74 M85 48 L85 74', line: 'M18 58 L202 58', rail: 'M30 18 L150 18',
  },
  van: {
    shell: 'M12 72 L12 34 C12 24 18 18 30 18 L160 18 C172 18 180 24 186 34 L200 54 C206 56 210 60 210 66 L210 72 C210 75 208 76 205 76 L182 76 A17 17 0 0 0 148 76 L72 76 A17 17 0 0 0 38 76 L16 76 C13 76 12 75 12 72 Z',
    windows: ['M24 26 h30 v19 h-30 z', 'M62 26 h30 v19 h-30 z', 'M100 26 h30 v19 h-30 z', 'M138 26 h20 C166 26 172 30 176 36 L184 46 L138 46 Z'],
    door: 'M134 50 L134 74', line: 'M14 56 L206 56',
  },
};
BODIES.hatch = {
  shell: 'M18 72 C16 62 17 52 21 46 L33 31 C37 27 43 24 51 24 L132 24 C142 24 148 27 154 33 L176 50 C192 52 204 57 204 66 L204 72 C204 75 202 76 199 76 L182 76 A17 17 0 0 0 148 76 L72 76 A17 17 0 0 0 38 76 L22 76 C19 76 18 74 18 72 Z',
  windows: ['M33 48 L42 33 C45 29 49 28 54 28 L98 28 L98 48 Z', 'M104 28 L132 28 C140 28 145 30 149 34 L163 48 L104 48 Z'],
  door: 'M101 50 L101 74', line: 'M22 61 L198 61',
};
let gradSeq = 0;
function carSVG(v) {
  const g = 'cg' + (++gradSeq);
  const c = v.colourHex || '#9aa3b2';
  const b = BODIES[v.body] || BODIES.sedan;
  const wheel = x => `<g><circle cx="${x}" cy="76" r="13.5" fill="#0d0f14"/><circle cx="${x}" cy="76" r="8" fill="url(#${g}r)"/><circle cx="${x}" cy="76" r="2.6" fill="#2b313c"/></g>`;
  return `<svg class="car-svg" viewBox="0 0 220 96" aria-hidden="true">
    <defs>
      <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, 14)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -22)}"/></linearGradient>
      <radialGradient id="${g}r"><stop offset="0" stop-color="#d6dbe4"/><stop offset="1" stop-color="#717a89"/></radialGradient>
      <linearGradient id="${g}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b4a6b"/><stop offset="1" stop-color="#0f1626"/></linearGradient>
    </defs>
    <ellipse cx="110" cy="90" rx="94" ry="4.5" fill="rgba(16,24,40,.16)"/>
    ${b.rail ? `<path d="${b.rail}" stroke="#20242c" stroke-width="3" stroke-linecap="round"/>` : ''}
    <path d="${b.shell}" fill="url(#${g})" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
    ${b.windows.map(w => `<path d="${w}" fill="url(#${g}w)" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`).join('')}
    <path d="${b.line}" stroke="rgba(255,255,255,.28)" stroke-width="1.2" fill="none"/>
    <path d="${b.door}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>
    <path d="M${v.body === 'van' ? 200 : 194} 58 l10 3 l-1 4 l-10 -2 z" fill="#fff7d6"/>
    <rect x="${v.body === 'van' ? 12 : 15}" y="${v.body === 'van' ? 50 : 58}" width="6" height="7" rx="1.5" fill="#ef4444"/>
    ${wheel(55)}${wheel(165)}
  </svg>`;
}

const carPic = v => v.photo ? `<img src="${esc(v.photo)}" alt="" decoding="sync">` : `<span class="nopic">${carSVG(v)}</span>`;

/* ==========================================================================
   DUMMY DATA
   ========================================================================== */
const COLOURS = { White: '#eef1f5', Silver: '#b9c1cc', Grey: '#7d8696', Black: '#2a2e35', Red: '#d9434b', Blue: '#3a6ad6', Navy: '#1f3a6e', Green: '#2f8f62', Orange: '#e07b2e', Gold: '#c9a24a' };

const SEED = {
  ismail: {
    id: 'ismail', code: 'ICH', name: "Ismail's Car Hire", owner: 'Ismail', city: 'Johannesburg', phone: '082 555 0142', seed: 4242,
    vehicles: [
      { make: 'Toyota', model: 'Corolla Quest', year: 2021, colour: 'White', plate: 'JK 42 PL GP', photo: 'img/corolla-quest.jpg', body: 'sedan', type: 'rental', rate: 450, deposit: 2500, odo: 68200, licDays: 19, sinceService: 9100, insurance: 1150, loc: 'Sandton City, Sandton' },
      { make: 'Volkswagen', model: 'Polo Vivo', year: 2022, colour: 'Silver', plate: 'HT 18 ZW GP', photo: 'img/polo-vivo.jpg', body: 'hatch', type: 'rental', rate: 420, deposit: 2500, odo: 41300, licDays: 133, sinceService: 7400, insurance: 1080, loc: 'Rosebank Mall, Rosebank' },
      { make: 'Suzuki', model: 'Swift', year: 2023, colour: 'Blue', plate: 'LM 07 RX GP', photo: 'img/swift.jpg', demo: 'pickup-today', body: 'hatch', type: 'rental', rate: 380, deposit: 2000, odo: 21900, licDays: 241, sinceService: 4200, insurance: 960, loc: 'Mall of Africa, Midrand' },
      { make: 'Toyota', model: 'Fortuner', year: 2020, colour: 'Black', plate: 'FV 55 KD GP', photo: 'img/fortuner.jpg', body: 'suv', type: 'rental', rate: 950, deposit: 5000, odo: 112400, licDays: 88, sinceService: 12800, insurance: 1890, loc: 'Fourways Mall, Fourways' },
      { make: 'Hyundai', model: 'Grand i10', year: 2022, colour: 'Grey', plate: 'KX 91 BN GP', photo: 'img/grand-i10.jpg', demo: 'free', body: 'hatch', type: 'rental', rate: 350, deposit: 2000, odo: 35800, licDays: 302, sinceService: 14550, insurance: 890, loc: 'OR Tambo Airport, Kempton Park' },
    ],
    customers: [
      ['Thabo Nkosi', '072 418 9921', '14 Rivonia Rd, Sandton'],
      ['Lerato Mokoena', '083 227 4410', '22 Jan Smuts Ave, Rosebank'],
      ['Sipho Dlamini', '061 903 5512', '8 Main St, Midrand'],
      ['Ayesha Patel', '082 771 3049', '31 Oak Ave, Ferndale'],
      ['Johan van der Merwe', '079 355 1180', '5 Kingfisher Cres, Fourways'],
      ['Nomvula Khumalo', '076 612 0874', '17 Vilakazi St, Orlando West'],
      ['Kagiso Molefe', '084 190 6623', '40 Republic Rd, Randburg'],
      ['Fatima Essop', '073 508 2216', '9 Mint Rd, Fordsburg'],
      ['Pieter Botha', '071 244 7789', '3 Koppie St, Roodepoort', 'Returned vehicle 2 days late and has 3 unpaid traffic fines. Do not rent without approval.'],
      ['Zanele Mahlangu', '062 877 4301', '12 Bree St, Johannesburg CBD'],
    ],
    issues: [
      ['Dent on driver door', 'Client says it happened in a parking lot. Getting a panel beater quote.', 'high', 'open', 3800],
      ['Scratch on rear bumper', 'Not on the handover photos. Client agreed to pay from deposit.', 'medium', 'open', 1200],
      ['Windscreen chip, passenger side', 'Small stone chip. Repair before it spreads.', 'low', 'open', 450],
      ['Cigarette smell inside', 'Smoking is not allowed. R500 cleaning fee taken from deposit.', 'medium', 'resolved', 500],
      ['Returned with quarter tank', 'Contract says full tank. Fuel charged from deposit.', 'low', 'resolved', 650],
    ],
  },
  mohammed: {
    id: 'mohammed', code: 'MSR', name: "Mo's Shuttle & Rentals", owner: 'Mohammed', city: 'Durban', phone: '083 555 0198', seed: 7777,
    vehicles: [
      { make: 'Toyota', model: 'Quantum 2.5 D-4D', year: 2019, colour: 'White', plate: 'ND 482-117', photo: 'img/quantum.jpg', body: 'van', type: 'shuttle', rate: 0, deposit: 0, odo: 196000, licDays: 74, sinceService: 11200, insurance: 1650, loc: 'King Shaka International Airport', seats: 14 },
      { make: 'Toyota', model: 'Corolla Cross', year: 2022, colour: 'Grey', plate: 'ND 905-336', photo: 'img/corolla-cross.jpg', body: 'suv', type: 'rental', rate: 650, deposit: 3500, odo: 47500, licDays: 160, sinceService: 6000, insurance: 1350, loc: 'Gateway Theatre of Shopping, Umhlanga' },
    ],
    customers: [
      ['Priya Naidoo', '083 664 2190', '45 Chartwell Dr, Umhlanga'],
      ['Sibusiso Zulu', '072 903 1147', '11 Florida Rd, Morningside'],
      ['Ruan Pretorius', '082 410 7765', '7 Ocean Way, Ballito'],
      ['Yusuf Moosa', '076 288 5013', '28 Grey St, Durban CBD'],
      ['Nandi Ngcobo', '061 745 3388', '16 Jan Hofmeyr Rd, Westville'],
    ],
    issues: [
      ['Kerbed front-left rim', 'Scuffed rim, not on the handover photos. Quote requested.', 'medium', 'open', 900],
      ['Sand all over the interior', 'Beach trip. Valet booked and charged to client.', 'low', 'resolved', 350],
    ],
  },
};
const ROUTES = [
  ['King Shaka Airport', 'Umhlanga Rocks', 22, 450], ['Durban CBD', 'King Shaka Airport', 36, 600], ['Ballito', 'King Shaka Airport', 18, 400],
  ['King Shaka Airport', 'Westville', 48, 750], ['Durban CBD', 'Pietermaritzburg', 80, 1400], ['Umhlanga Rocks', 'uShaka Marine World', 20, 420],
  ['King Shaka Airport', 'Durban CBD', 36, 600], ['Umhlanga Rocks', 'King Shaka Airport', 22, 450],
];
const SHUTTLE_CLIENTS = ['Walk-in', 'Coastal Breeze Guesthouse', 'Ndlovu Logistics (account)', 'Private booking', 'Sea Point Lodge', 'Online airport transfer'];
const OUT_NOTES = ['No new damage. Spare wheel & jack present.', 'Clean inside and out, full tank.', 'Existing scuff on rear bumper noted (see photo).', 'All good. Client walked around the car with us.', 'Tyres checked. Existing small chip on windscreen.'];
const IN_NOTES = ['Returned in good condition.', 'Returned slightly dirty, valet booked.', 'No new damage. Fuel topped up by client.', 'Returned on time, all good.', 'Small stone chip on bonnet, within fair wear.'];

function buildTenant(cfg) {
  const r = rng(cfg.seed);
  const pick = a => a[Math.floor(r() * a.length)];
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  let n = 0;
  const id = p => `${p}${++n}`;
  const t = {
    id: cfg.id, code: cfg.code, name: cfg.name, owner: cfg.owner, city: cfg.city, phone: cfg.phone,
    vehicles: [], customers: [], rentals: [], inspections: [], contracts: [], issues: [], expenses: [], trips: [], blocks: [], activity: [], contractSeq: 0,
  };

  cfg.customers.forEach(c => {
    const yy = between(70, 99), mm = between(1, 12), dd = between(1, 28);
    t.customers.push({
      id: id('c'), name: c[0], phone: c[1], email: c[0].toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com',
      idNumber: `${yy}${pad(mm)}${pad(dd)}${between(1000, 9999)}08${between(0, 9)}`,
      licence: `${between(1000, 9999)}0000${between(10000, 99999)}`,
      address: c[2], since: iso(addDays(-between(200, 700))), flagged: !!c[3], flagNote: c[3] || '', notes: '',
      docs: { id: true, licence: true, address: r() > 0.3 }, demo: true,
    });
  });

  cfg.vehicles.forEach(v => {
    t.vehicles.push({
      id: id('v'), make: v.make, model: v.model, year: v.year, colour: v.colour, colourHex: COLOURS[v.colour], plate: v.plate, photo: v.photo, body: v.body,
      type: v.type, rate: v.rate, deposit: v.deposit, odometer: v.odo, licenceExpiry: iso(addDays(v.licDays)), insurance: v.insurance,
      location: v.loc, seats: v.seats || 5, vin: 'AHT' + Array.from({ length: 14 }, () => '0123456789ABCDEFGHJKLMNPRSTUVWXYZ'[between(0, 32)]).join(''),
      _since: v.sinceService, _demo: v.demo,
    });
  });

  const rentable = t.customers.filter(c => !c.flagged);
  for (const v of t.vehicles) {
    let odo = v.odometer - 14000 - between(0, 4000);
    if (v.type === 'rental') {
      let d = -178 + between(0, 6);
      while (d < 20) {
        const len = between(2, 9), now = d + len > 0;
        if (now && v._demo === 'free') break;
        const pickup = now && v._demo === 'pickup-today', s = pickup ? 0 : d, e = s + len;
        const c = pick(rentable);
        const status = e <= 0 ? 'completed' : s <= 0 && !pickup ? 'active' : 'upcoming';
        const kmDriven = len * between(70, 170);
        const created = Math.min(0, s - between(1, 5));
        const rent = {
          id: id('r'), vehicleId: v.id, customerId: c.id, start: iso(addDays(s)), end: iso(addDays(e)), rate: v.rate, deposit: v.deposit,
          status, odoOut: status === 'upcoming' ? null : odo, odoIn: null, fuelOut: 100, fuelIn: null, createdAt: iso(addDays(created)),
        };
        rent.total = len * v.rate;
        t.contractSeq++;
        const signed = status !== 'upcoming' || pickup || r() < 0.35;
        const base = rent.createdAt;
        const k = {
          id: id('k'), number: `${cfg.code}-${String(t.contractSeq).padStart(4, '0')}`, rentalId: rent.id,
          createdAt: `${base}T08:${pad(between(10, 50))}:00`, status: signed ? 'signed' : (r() < 0.6 ? 'sent' : 'draft'),
          sentAt: null, viewedAt: null, signedAt: null, signerName: c.name, signature: null, signerDevice: 'Mobile browser (WhatsApp link)',
        };
        if (k.status !== 'draft') k.sentAt = `${base}T09:${pad(between(0, 30))}:00`;
        if (signed) { k.viewedAt = `${base}T10:${pad(between(0, 20))}:00`; k.signedAt = `${base}T10:${pad(between(25, 59))}:00`; }
        rent.contractId = k.id;
        t.contracts.push(k);
        if (status !== 'upcoming') {
          t.inspections.push({ id: id('i'), vehicleId: v.id, rentalId: rent.id, type: 'out', date: rent.start, time: `${pad(between(7, 10))}:${pad(between(0, 59))}`, odo, fuel: 100, photos: [], notes: pick(OUT_NOTES), by: cfg.owner });
        }
        if (status === 'completed') {
          odo += kmDriven;
          rent.odoIn = odo; rent.fuelIn = pick([100, 100, 100, 75, 50]);
          t.inspections.push({ id: id('i'), vehicleId: v.id, rentalId: rent.id, type: 'in', date: rent.end, time: `${pad(between(14, 18))}:${pad(between(0, 59))}`, odo, fuel: rent.fuelIn, photos: [], notes: pick(IN_NOTES), by: cfg.owner });
        }
        t.rentals.push(rent);
        d = e + between(0, 4);
        if (status === 'upcoming') break;
      }
    } else {
      for (let d = -178; d <= 0; d++) {
        const date = addDays(d);
        if (d % 7 === 0) t.inspections.push({ id: id('i'), vehicleId: v.id, rentalId: null, type: 'check', date: iso(date), time: '06:10', odo, fuel: pick([100, 75, 75]), photos: [], notes: pick(['Weekly check: tyres, oil, lights OK.', 'Weekly check: cleaned interior, all seatbelts OK.', 'Weekly check: coolant topped up.']), by: cfg.owner });
        if ((date.getDay() === 0 && r() < 0.6) || r() < 0.16) continue;
        const nTrips = d === 0 ? 1 : between(1, 3);
        const times = Array.from({ length: nTrips }, () => between(5, 19)).sort((a, b) => a - b);
        for (const h of times) {
          const rt = pick(ROUTES);
          const pax = between(1, 12);
          const tkm = rt[2] + between(-2, 5);
          t.trips.push({ id: id('t'), vehicleId: v.id, date: iso(date), time: `${pad(h)}:${pick(['00', '15', '30', '45'])}`, from: rt[0], to: rt[1], km: tkm, amount: rt[3] + (pax > 6 ? 200 : 0), pax, client: pick(SHUTTLE_CLIENTS), paid: r() > 0.08, method: ['Cash', 'EFT', 'Cash', 'Card'][(h + pax) % 4] });
          odo += tkm * 2;
        }
      }
    }
    v.odometer = odo;
    v.lastServiceOdo = odo - v._since;
    delete v._since;

    for (const key of lastMonths(6)) {
      const cur = key === CUR_MONTH;
      const maxDay = cur ? TODAY.getDate() : daysInMonth(key);
      const dt = dd => `${key}-${pad(Math.min(dd, maxDay))}`;
      const add = (date, category, amount, note) => t.expenses.push({ id: id('e'), vehicleId: v.id, date, category, amount, note });
      add(dt(1), 'Insurance', v.insurance, 'Monthly premium');
      add(dt(3), 'Tracker', 189, 'Tracking subscription');
      if (v.type === 'shuttle') add(dt(maxDay), 'Fuel', Math.round(between(5200, 7400) * (cur ? maxDay / daysInMonth(key) : 1)), 'Diesel, month total');
      if (r() < 0.22) add(dt(between(4, 26)), 'Service', between(2600, 4800), 'Minor service');
      if (r() < 0.12) add(dt(between(4, 26)), 'Tyres', between(2800, 5200), 'Tyre replacement');
      if (r() < 0.45) add(dt(between(4, 26)), 'Cleaning', between(250, 600), 'Valet between rentals');
    }
  }

  // give the flagged customer one older rental
  const flagged = t.customers.find(c => c.flagged);
  if (flagged) {
    const old = t.rentals.find(x => x.status === 'completed');
    if (old) { old.customerId = flagged.id; const k = t.contracts.find(x => x.id === old.contractId); if (k) k.signerName = flagged.name; }
  }

  // problems are reported when a car is returned
  const returns = t.rentals.filter(x => x.status === 'completed').sort((a, b) => b.end.localeCompare(a.end));
  cfg.issues.forEach(([title, desc, priority, status, cost], n) => {
    const r = returns[n * 2 + (status === 'resolved' ? 6 : 0)] || returns[n];
    const ins = t.inspections.find(i => i.rentalId === r.id && i.type === 'in');
    if (ins) ins.notes = title + '. ' + ins.notes;
    t.issues.push({ id: id('x'), vehicleId: r.vehicleId, rentalId: r.id, customerId: r.customerId, inspectionId: ins ? ins.id : null, title, description: desc, priority, status, createdAt: r.end, cost, resolvedAt: status === 'resolved' ? iso(addDays(2, parse(r.end))) : null });
  });
  t.vehicles.forEach(v => { if (v._demo === 'free') t.blocks.push({ id: id('b'), vehicleId: v.id, start: iso(addDays(6)), end: iso(addDays(8)), why: 'Service' }); delete v._demo; });

  // payments use their own random numbers, so the rest of the dummy data stays the same
  const pr = rng(cfg.seed + 31), how = () => ['EFT', 'EFT', 'Cash', 'Card'][Math.floor(pr() * 4)];
  const owing = returns.slice(1, 5).filter((x, i) => i % 3 === 0); // two recent rentals still owe money
  t.rentals.forEach(x => {
    x.payments = [];
    if (x.status === 'upcoming') return;
    const method = how(), k = t.contracts.find(y => y.id === x.contractId), ref = method === 'EFT' ? k.number : '', late = owing.indexOf(x);
    const amount = late === 0 ? 0 : late > 0 ? Math.round(x.total / 200) * 100 : x.total;
    if (amount) x.payments.push({ what: 'rental', amount, method, date: x.start, ref });
    x.payments.push({ what: 'deposit', amount: x.deposit, method, date: x.start, ref });
    const back = iso(addDays(1 + Math.floor(pr() * 4), parse(x.end)));
    if (x.status === 'completed' && back <= TODAY_ISO && late < 0) x.payments.push({ what: 'refund', amount: x.deposit, method: method === 'Cash' ? 'Cash' : 'EFT', date: back, ref: '' });
  });
  return t;
}

function seedData() {
  return { version: DATA_VERSION, seededOn: TODAY_ISO, dirty: false, session: null, tenants: { ismail: buildTenant(SEED.ismail), mohammed: buildTenant(SEED.mohammed) } };
}

/* ---------- persistence ---------- */
function load() { try { const s = localStorage.getItem(STORE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }
function commit() { state.dirty = true; if (!save()) toast('Storage is full. Changes will be kept for this session only.', 'error'); }

let state = load();
if (!state || state.version !== DATA_VERSION || (!state.dirty && state.seededOn !== TODAY_ISO)) {
  const session = state && state.session;
  state = seedData();
  state.session = session || null;
  save();
}

try { document.documentElement.dataset.theme = localStorage.getItem('fleethub-theme') || 'light'; } catch (e) { document.documentElement.dataset.theme = 'light'; }

const ui = { av: { from: TODAY_ISO, to: iso(addDays(3)) }, custQ: '', rVeh: 'all', rMonth: CUR_MONTH };

/* ---------- data accessors ---------- */
const T = () => state.tenants[state.session.tenant];
const veh = (t, id) => t.vehicles.find(v => v.id === id);
const cust = (t, id) => t.customers.find(c => c.id === id) || { name: 'Unknown', phone: '', id: '' };
/* A business can run rentals, a shuttle, or both. The signed-in person works in
   one side at a time, and every page only shows vehicles from that side. */
const mode = () => state.session.mode;
const fleet = t => t.vehicles.filter(v => v.type === mode());
const hasRentals = t => t.vehicles.some(v => v.type === 'rental');
const hasShuttle = t => t.vehicles.some(v => v.type === 'shuttle');
const activeRental = (t, vid) => t.rentals.find(r => r.vehicleId === vid && r.status === 'active');
const nextRental = (t, vid) => t.rentals.filter(r => r.vehicleId === vid && r.status === 'upcoming').sort((a, b) => a.start.localeCompare(b.start))[0];
const vName = v => v ? `${v.make} ${v.model}` : '';

function vStatus(t, v) {
  if (v.type === 'shuttle') return { key: 'shuttle', label: 'In service', cls: 'green' };
  const a = activeRental(t, v.id);
  if (a) return a.end < TODAY_ISO ? { key: 'overdue', label: 'Overdue', cls: 'red' } : { key: 'rented', label: 'On rental', cls: 'blue' };
  const b = blockedNow(t, v.id);
  if (b) return { key: 'blocked', label: b.why, cls: 'grey' };
  return { key: 'available', label: 'Available', cls: 'green' };
}
const K_STATUS = { draft: ['Unsigned', 'amber'], sent: ['Awaiting signature', 'amber'], signed: ['Signed', 'green'] };
const R_STATUS = { upcoming: ['Booked', 'violet'], active: ['On rental', 'blue'], completed: ['Completed', 'grey'] };
const P_CLS = { high: 'red', medium: 'amber', low: 'blue' };

/* ---------- Cartrack (dummy) ----------
   In the real build this comes from the Cartrack API. Here it is generated
   from the vehicle id so it stays the same between refreshes. */
const PLACES = {
  Johannesburg: [['Sandton City', 58, 32], ['Rosebank', 44, 54], ['Midrand, N1 North', 62, 14], ['Fourways', 30, 22], ['OR Tambo Airport', 84, 56], ['Soweto', 18, 74], ['Randburg', 34, 38], ['Melrose Arch', 64, 68]],
  Durban: [['King Shaka Airport', 70, 12], ['Umhlanga Rocks', 62, 34], ['Gateway, Umhlanga', 54, 30], ['Durban CBD', 48, 66], ['Westville', 28, 58], ['Ballito', 80, 6], ['uShaka Marine World', 54, 78]],
};
function tracker(t, v) {
  const r = rng(hue(v.id + v.plate) * 97 + TODAY.getDate());
  const pick = a => a[Math.floor(r() * a.length)];
  const places = PLACES[t.city] || PLACES.Johannesburg;
  const a = activeRental(t, v.id);
  const busy = !!a || v.type === 'shuttle';
  const hr = new Date().getHours();
  const moving = busy && hr >= 6 && hr <= 21 && r() < 0.55;
  const idx = Math.max(0, t.vehicles.indexOf(v));
  const p = places[(idx * 3 + TODAY.getDate()) % places.length]; // every car gets its own spot
  const daysOut = a ? Math.max(0, diffDays(a.start, TODAY_ISO)) : 0;
  const odometer = v.odometer + (a ? daysOut * (70 + Math.floor(r() * 80)) : 0);
  const kmToday = busy ? 12 + Math.floor(r() * 140) : 0;
  const events = [];
  if (a && r() < 0.55) events.push({ icon: 'gauge', cls: 'red', t: `Speeding: ${118 + Math.floor(r() * 30)} km/h`, s: 'N1 · 120 zone', when: 'Yesterday, 17:42' });
  if (a && r() < 0.35) events.push({ icon: 'pin', cls: 'amber', t: `Left ${t.city === 'Durban' ? 'KwaZulu-Natal' : 'Gauteng'}`, s: 'Geofence alert', when: 'Today, 07:15' });
  if (busy && r() < 0.4) events.push({ icon: 'alert', cls: 'amber', t: 'Harsh braking', s: p[0], when: 'Today, 08:03' });
  if (!busy) events.push({ icon: 'check', cls: 'green', t: 'Parked at base', s: 'Ignition off since return', when: 'Today' });
  const trips = busy ? Array.from({ length: 2 + Math.floor(r() * 2) }, (_, n) => { const from = pick(places), to = pick(places); const h = 7 + n * 4 + Math.floor(r() * 3); return { from: from[0], to: to[0], start: `${pad(h)}:${pad(Math.floor(r() * 60))}`, km: 6 + Math.floor(r() * 40), max: 60 + Math.floor(r() * 65) }; }) : [];
  return { place: p[0], x: Math.min(94, Math.max(6, p[1] + (idx % 3 - 1) * 4)), y: Math.min(90, Math.max(8, p[2] + (idx % 2 ? 5 : -3))), moving, speed: moving ? 40 + Math.floor(r() * 70) : 0, ignition: moving, updated: 1 + Math.floor(r() * 4), odometer, kmToday, events, trips, battery: (12.4 + r() * 0.4).toFixed(1) };
}
function trackerMap(t, list, big) {
  return `<div class="map ${big ? 'big' : ''}">${list.map(({ v, tr }) => `<a class="mpin ${tr.moving ? 'moving' : ''}" href="#/car/${v.id}/tracker" aria-label="${esc(vName(v))}" style="left:${tr.x}%;top:${tr.y}%"><span class="mdot"></span>${big ? `<span class="mlabel">${esc(v.model)}</span>` : ''}</a>`).join('')}</div>`;
}

/* ---------- metrics (reports) ---------- */
function metrics(t, vid, key) {
  const vs = vid === 'all' ? fleet(t) : t.vehicles.filter(v => v.id === vid);
  const [y, m] = key.split('-').map(Number);
  const mStart = `${key}-01`;
  const cur = key === CUR_MONTH;
  const mEndEx = cur ? iso(addDays(1)) : iso(new Date(y, m, 1));
  const periodDays = cur ? TODAY.getDate() : daysInMonth(key);
  const out = { income: 0, expenses: 0, km: 0, daysRented: 0, trips: 0, rentals: 0, cap: 0, periodDays };
  for (const v of vs) {
    if (v.type === 'rental') {
      out.cap += periodDays;
      for (const r of t.rentals) {
        if (r.vehicleId !== v.id || r.status === 'upcoming') continue;
        const ov = overlapDays(r.start, r.end, mStart, mEndEx);
        if (ov > 0) { out.daysRented += ov; out.income += ov * r.rate; out.rentals++; }
        if (r.status === 'completed' && r.odoIn != null && monthKey(r.end) === key) out.km += r.odoIn - r.odoOut;
      }
    } else {
      for (const tr of t.trips) if (tr.vehicleId === v.id && monthKey(tr.date) === key) { out.income += tr.amount; out.km += tr.km * 2; out.trips++; }
    }
    out.expenses += sum(t.expenses.filter(e => e.vehicleId === v.id && monthKey(e.date) === key), e => e.amount);
  }
  out.profit = out.income - out.expenses;
  out.util = out.cap ? out.daysRented / out.cap : null;
  return out;
}


/* ==========================================================================
   SHELL & ROUTER
   ========================================================================== */
const NAV = {
  rental: [['home', 'Home', 'home'], ['bookings', 'Bookings', 'calendar'], ['history', 'History', 'clock'], ['cars', 'Vehicles', 'car'], ['customers', 'Clients', 'users']],
  shuttle: [['home', 'Home', 'home'], ['trips', 'Trips', 'route'], ['cars', 'Shuttle', 'bus']],
};
const NAV_PARENT = { car: 'cars', map: 'cars', problems: 'cars', booking: 'bookings', customer: 'customers' };
const DEEP = ['car', 'booking', 'customer'];
const RENTAL_ONLY = ['history', 'bookings', 'booking', 'customers', 'customer'];
const MODES = [['rental', 'Rentals', 'key'], ['shuttle', 'Shuttle', 'bus']];

// #/page/id/tab
function route() {
  const [page = '', id = '', tab = ''] = location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'home', id: decodeURIComponent(id), tab };
}

/* ---------- motion ----------
   Each kind of move looks different, so it shows where you went:
   side  another item in the nav: content glides in from that side
   open  into one car, booking or client: its picture grows into the page
   back  out again: the picture shrinks back into its row
   tab   inside a page: only the part under the tabs moves */
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// A soft spring: quick start, then it settles with almost no bounce
const SPRING = CSS.supports('transition-timing-function', 'linear(0, 1)')
  ? `linear(${Array.from({ length: 31 }, (_, i) => { const x = i / 30; return i === 30 ? 1 : (1 - Math.exp(-7 * x) * Math.cos(4 * x)).toFixed(3); }).join(', ')})` : 'cubic-bezier(.2, .9, .3, 1)';
document.documentElement.style.setProperty('--spring', SPRING);

// Number the parts of a page so CSS can bring them in one after the other
function cascade(el) {
  if (reduceMotion()) return;
  $$(':scope > *', el).forEach((x, i) => x.style.setProperty('--i', Math.min(i, 7)));
  $$('.list, .car-grid, .problem-grid, .quick, .stats, .free-cars', el).forEach(l => [...l.children].slice(0, 10).forEach((x, i) => { x.style.setProperty('--n', i); x.classList.add('item'); }));
  el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
}
function countUp(el) {
  const target = Number(el.dataset.count) || 0, t0 = performance.now();
  const step = now => { const p = Math.min(1, Math.max(0, now - t0) / 520); el.textContent = money(target * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* Pill switcher: main nav, Rentals/Shuttle and all tabs. The highlight belongs to
   the active item. After a redraw it starts from where it was and springs across,
   and the icons and labels glide to their new places with it. */
function pills(key, items, active, cls = '') {
  return `<div class="pills ${cls}" data-pill="${key}" style="--n:${items.length}">${items.map(x =>
    `<a ${x.href ? `href="${x.href}"` : `href="#" data-action="${x.action}" data-v="${x.k}"`} data-k="${x.k}" aria-label="${esc(x.label)}${x.n ? `, ${x.n}` : ''}" class="${x.k === active ? 'on' : ''}" ${x.k === active ? 'aria-current="true"' : ''}>${x.icon ? ic(x.icon) : ''}<span>${esc(x.label)}</span>${x.n ? `<em>${x.n}</em>` : ''}</a>`).join('')}</div>`;
}
function readPills() {
  const out = {};
  $$('[data-pill]').forEach(p => {
    const on = $('a.on', p), x0 = p.getBoundingClientRect().left, box = on && getComputedStyle(on, '::before'), kids = {};
    $$('a', p).forEach(a => [...a.children].forEach(c => { const r = c.getBoundingClientRect(); if (r.width) kids[a.dataset.k + c.tagName] = r.left - x0; }));
    out[p.dataset.pill] = { i: on ? $$('a', p).indexOf(on) : -1, left: on ? on.offsetLeft + (parseFloat(box.left) || 0) : null, width: on ? parseFloat(box.width) : 0, kids };
  });
  return out;
}
function slidePills(prev) {
  if (reduceMotion()) return;
  $$('[data-pill]').forEach(p => {
    const was = prev[p.dataset.pill], on = $('a.on', p); if (!was) return;
    const x0 = p.getBoundingClientRect().left, opts = { duration: 440, easing: SPRING };
    if (on && was.left != null && Math.abs(was.left - on.offsetLeft) + Math.abs(was.width - on.offsetWidth) > 1)
      on.animate([{ left: `${was.left - on.offsetLeft}px`, width: `${was.width}px` }, { left: '0px', width: `${on.offsetWidth}px` }], { ...opts, pseudoElement: '::before' });
    $$('a', p).forEach(a => [...a.children].forEach(c => {
      const r = c.getBoundingClientRect(); if (!r.width) return;
      const old = was.kids[a.dataset.k + c.tagName], dx = old == null ? 0 : old - (r.left - x0);
      if (old == null) c.animate([{ opacity: 0, transform: 'translateX(-5px)' }, { opacity: 0, transform: 'translateX(-5px)', offset: .25 }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      else if (Math.abs(dx) > .5) c.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], opts);
    }));
  });
}

let last = { key: null, nav: 0, deep: false }, tapped = null;
const scrolls = {};
const baseOf = hash => hash.split('/').slice(0, 3).join('/'); // '#/car/v1/photos' -> '#/car/v1'

/* Draw the page for the new address. Where the browser supports it, a view
   transition connects the old and new page, otherwise the page is just redrawn. */
function navigate() {
  closeModal();
  const { page, id } = route(), deep = DEEP.includes(page);
  const same = deep === last.deep && (deep ? last.page === page && last.id === id : (NAV_PARENT[page] || page) === last.parent);
  if (last.hash != null) scrolls[last.hash] = window.scrollY;
  if (same || !document.startViewTransition || reduceMotion() || document.hidden || page === 'sign' || !$('.page')) { render(); return; }
  const picOf = el => el && (el.querySelector('img') || el.querySelector('.nopic')), seen = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight ? el : null; };
  const from = seen(deep ? tapped && tapped.isConnected ? tapped : null : picOf($('.hero-pic'))), was = last.hash || ''; tapped = null;
  if (from) from.style.viewTransitionName = 'car-pic';
  let to = null;
  const vt = document.startViewTransition(() => {
    if (from) from.style.viewTransitionName = '';
    render();
    to = seen(deep ? picOf($('.hero-pic')) : picOf($$('.page a[href]').find(a => baseOf(a.getAttribute('href')) === baseOf(was) && picOf(a) && seen(a))));
    if (from && to) to.style.viewTransitionName = 'car-pic';
  });
  const done = () => { if (to) to.style.viewTransitionName = ''; };
  vt.ready.catch(() => {}); vt.finished.then(done, done);
}

function render() {
  const { page, id, tab } = route(), root = document.documentElement;
  document.body.classList.remove('print-paper');
  if (page === 'sign') { delete root.dataset.mode; return renderSign(id); }
  if (!state.session || !state.tenants[state.session.tenant]) { delete root.dataset.mode; last = { key: null, nav: 0, deep: false }; return renderLogin(); }
  const t = T();
  if (!NAV[mode()] || (mode() === 'shuttle' ? !hasShuttle(t) : !hasRentals(t))) state.session.mode = hasRentals(t) ? 'rental' : 'shuttle';

  let p = PAGES[page] ? page : 'home';
  const v = p === 'car' && veh(t, id);
  if (v && v.type !== mode()) { state.session.mode = v.type; save(); }
  if (mode() === 'shuttle' ? RENTAL_ONLY.includes(p) : p === 'trips') p = 'home';
  root.dataset.mode = mode();

  // keep a history search while opening its results, start fresh from anywhere else
  if (p === 'history' && !ui.keepSearch && !['history', 'booking'].includes(last.page)) ui.h = { ...NO_FILTER };
  ui.keepSearch = false;
  // Back from a rental returns to the page it was opened from
  if (p === 'booking' && last.page !== 'booking') ui.back = ['history', 'customer', 'car', 'bookings', 'home'].includes(last.page) ? last.hash : '';

  const out = PAGES[p](t, id, tab);
  const deep = DEEP.includes(p), key = `${mode()}/${p}/${deep ? id : ''}`, past = p === 'booking' && (bookingOf(t, id) || {}).status === 'completed';
  const navKey = past ? 'history' : NAV_PARENT[p] || p, parent = NAV_PARENT[p] || p, nav = NAV[mode()].findIndex(n => n[0] === navKey);
  const moved = key !== last.key, first = last.key === null, back = !first && (last.deep && !deep || last.deep && location.hash === last.from);
  const prev = readPills(), n = alertsFor(t).length;
  $('#app').innerHTML = shell(t, navKey, out, n);
  slidePills(prev);
  if (first && n) $('.bell').classList.add('ring');

  const el = $('.page'), tabs = $('.tabs', el), tabWas = tabs && prev[tabs.dataset.pill];
  const tabNow = tabs ? $$('a', tabs).findIndex(a => a.classList.contains('on')) : -1, tabMove = !first && tabWas && tabWas.i !== tabNow && (!moved || !deep && !last.deep);
  const move = first ? 'first' : tabMove ? 'tab' : !moved ? '' : back ? 'back' : deep ? 'open' : 'side';
  if (move && !reduceMotion()) {
    el.dataset.move = move;
    if (move === 'tab') { const dx = Math.sign(tabNow - tabWas.i) * 14; let x = tabs, i = 0; while ((x = x.nextElementSibling)) { x.style.setProperty('--dx', `${dx}px`); x.style.setProperty('--i', i++); x.classList.add('tab-in'); } }
    else { el.style.setProperty('--dx', `${(nav >= last.nav ? 1 : -1) * 16}px`); cascade(el); $$('[data-count]', el).forEach(countUp); }
  }
  if (moved && move !== 'tab') window.scrollTo(0, back && scrolls[location.hash] || 0);
  if (!moved || location.hash !== last.hash) last = { key, nav, deep, page: p, id, parent, hash: location.hash, from: location.hash === last.hash ? last.from : last.hash };
  if (out.after) out.after();
}

function alertsPanel(t) {
  return `<div class="menu alerts" id="alerts"><div class="menu-h"><b>Notifications</b></div>${alertsFor(t).map(x => `<a class="row" href="${x.go}" ${x.act ? `data-action="${x.act}"` : ''}><span class="ricon ${x.cls}">${ic(x.icon)}</span><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></a>`).join('') || empty('check', 'You have no notifications.')}</div>`;
}
function shell(t, navKey, out, n) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const both = hasRentals(t) && hasShuttle(t);
  return `
  <header class="top">
    <a class="brand" href="#/home" aria-label="${APP_NAME} home"><span class="brand-mark">${ic('car')}</span><b>${APP_NAME}</b></a>
    <div class="top-right">
      ${both ? pills('mode', MODES.map(([k, label, icon]) => ({ k, label, icon, action: 'mode' })), mode(), 'mode') : ''}
      <div class="pop-wrap"><button class="bell" data-action="pop" data-pop="alerts" aria-label="${n ? plural(n, 'notification') : 'No notifications'}">${ic('bell')}${n ? `<em>${n}</em>` : ''}</button>${alertsPanel(t)}</div>
      <div class="pop-wrap"><button class="acct-btn" data-action="pop" data-pop="menu" aria-label="Account menu">${avatar(t.owner)}</button>
        <div class="menu" id="menu"><div class="menu-h"><b>${esc(t.name)}</b><small>${esc(t.city)} · Demo</small></div>
          <a href="#/reports">${ic('chart')}Reports</a>
          <button data-action="toggle-theme">${ic(dark ? 'sun' : 'moon')}${dark ? 'Light mode' : 'Dark mode'}</button>
          <button data-action="reset-demo">${ic('refresh')}Reset demo data</button>
          <button data-action="credits">${ic('image')}Photo credits</button>
          <button data-action="logout">${ic('logout')}Sign out</button></div></div>
    </div>
  </header>
  <nav class="nav" aria-label="Main">${pills('nav-' + mode(), NAV[mode()].map(([k, label, icon]) => ({ k, label, icon, href: '#/' + k })), navKey, 'main-nav')}</nav>
  <main class="page">
    <div class="page-head"><div class="grow">${out.back ? `<a class="back" href="${out.back}">${ic('back')}Back</a>` : ''}<h1>${esc(out.title)}</h1>${out.sub ? `<p>${esc(out.sub)}</p>` : ''}</div>${out.action || ''}</div>
    ${out.html}
  </main>`;
}

/* ==========================================================================
   PAGES
   ========================================================================== */
const PAGES = {};
const empty = (icon, text, extra = '') => `<div class="empty">${ic(icon)}<span>${text}</span>${extra}</div>`;
const thumb = v => `<span class="thumb-car">${carPic(v)}</span>`;
const plate = v => `<span class="plate">${esc(v.plate)}</span>`;
const bigBtn = (action, icon, label, sub, attrs = '') => `<button class="qa" data-action="${action}" ${attrs}><span class="qa-ic">${ic(icon)}</span><span><b>${label}</b><small>${sub}</small></span></button>`;
const bookingOf = (t, id) => t.rentals.find(r => r.id === id);
const contractOf = (t, r) => t.contracts.find(k => k.id === r.contractId);
const openProblems = t => t.issues.filter(i => i.status !== 'resolved' && fleet(t).some(v => v.id === i.vehicleId));
// bookings that can be handed over now: not while the car is still out with someone else
const toHandOver = t => t.rentals.filter(r => r.status === 'upcoming' && !activeRental(t, r.vehicleId)).sort((a, b) => a.start.localeCompare(b.start));
const toReturn = t => t.rentals.filter(r => r.status === 'active').sort((a, b) => a.end.localeCompare(b.end));

const speeding = (t, v) => tracker(t, v).events.find(e => e.icon === 'gauge');

function alertsFor(t) {
  const out = [], n = openProblems(t).length;
  const owe = mode() === 'rental' ? payingClients(t) : [];
  if (owe.length) out.push({ cls: 'red', icon: 'wallet', t: `${money(sum(owe, rentalOwed))} outstanding`, s: owe.map(r => cust(t, r.customerId).name).join(', '), go: '#/history', act: 'owed' });
  const docs = mode() === 'rental' ? t.rentals.filter(r => outstanding(t, r).length) : [];
  if (docs.length) out.push({ cls: 'amber', icon: 'id', t: 'Required documents outstanding', s: [...new Set(docs.map(r => cust(t, r.customerId).name))].join(', '), go: docs.length === 1 ? `#/booking/${docs[0].id}` : '#/bookings/upcoming' });
  if (n) out.push({ cls: 'red', icon: 'alert', t: `${plural(n, 'vehicle issue')} to resolve`, s: 'Reported at return', go: '#/problems' });
  fleet(t).forEach(v => {
    const dl = diffDays(TODAY_ISO, v.licenceExpiry), ns = v.lastServiceOdo + SERVICE_INTERVAL - v.odometer;
    if (dl <= 45) out.push({ cls: dl <= 21 ? 'red' : 'amber', icon: 'id', t: `Licence disc ${dl < 0 ? 'expired' : 'expires'} ${rel(v.licenceExpiry)}`, s: vName(v), go: `#/car/${v.id}` });
    if (ns <= 1500) out.push({ cls: ns <= 500 ? 'red' : 'amber', icon: 'wrench', t: ns <= 0 ? 'Service overdue' : `Service due in ${fmtKm(ns)}`, s: vName(v), go: `#/car/${v.id}` });
  });
  const fast = fleet(t).filter(v => speeding(t, v));
  if (fast.length) out.push({ cls: 'amber', icon: 'gauge', t: fast.length === 1 ? speeding(t, fast[0]).t : `${fast.length} vehicles exceeded the speed limit`, s: fast.map(v => v.model).join(', '), go: fast.length === 1 ? `#/car/${fast[0].id}/tracker` : '#/map' });
  return out;
}
const greeting = t => { const h = new Date().getHours(); return `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${t.owner}`; };

PAGES.home = t => mode() === 'shuttle' ? shuttleHome(t) : rentalHome(t);

function rentalHome(t) {
  const m = metrics(t, 'all', CUR_MONTH), out = toReturn(t), ready = toHandOver(t), soon = iso(addDays(4));
  const todo = [
    ...out.filter(r => r.end <= soon).map(r => ({ d: r.end, r, t: 'Return' })),
    ...t.rentals.filter(r => r.status === 'upcoming' && r.start <= soon).map(r => ({ d: r.start, r, t: 'Collection' })),
  ].sort((a, b) => a.d.localeCompare(b.d));
  const free = fleet(t).filter(v => !clash(t, v.id, TODAY_ISO, iso(addDays(1))));
  return {
    title: greeting(t), sub: fmtDate(TODAY_ISO),
    html: `
    <section class="card free-card"><div class="card-h"><h2>${free.length ? `${plural(free.length, 'vehicle')} available today` : 'No vehicles available today'}</h2><a class="btn sm" href="#/bookings">${ic('calendar')}Calendar</a></div>
      ${free.length ? `<div class="free-cars">${free.map(v => { const u = freeUntil(t, v.id, TODAY_ISO); return `<button data-action="new-booking" data-vid="${v.id}" data-from="${TODAY_ISO}">${thumb(v)}<b>${esc(v.model)}</b><small>${u ? `until ${fmtDay(u)}` : 'no upcoming bookings'}</small></button>`; }).join('')}</div>` : ''}
      <div class="asks-row"><span>Check other dates</span><div class="asks">${askChips(false).replace(/<button[^>]*>Today<\/button>/, '')}<button type="button" class="ask" data-action="ask" data-from="${TODAY_ISO}" data-to="${iso(addDays(3))}">Choose dates</button></div></div></section>
    <div class="quick">
      ${bigBtn('new-booking', 'plus', 'New booking', 'Reserve a vehicle', 'data-main')}
      ${bigBtn('pick-move', 'key', 'Vehicle handover', ready.length ? `${ready.length} scheduled` : 'None scheduled', 'data-type="out"')}
      ${bigBtn('pick-move', 'flag', 'Vehicle return', out.length ? `${out.length} on rental` : 'None on rental', 'data-type="in"')}
    </div>
    <div class="cols">
      <div class="card"><h2>Upcoming</h2><div class="list">${todo.map(e => { const v = veh(t, e.r.vehicleId), k = contractOf(t, e.r);
        return `<a class="row" href="#/booking/${e.r.id}">${thumb(v)}<span class="grow"><b>${esc(cust(t, e.r.customerId).name)}</b><small>${e.t} ${e.d < TODAY_ISO ? 'was due ' : ''}${rel(e.d)} · ${esc(v.model)}</small></span>${k.status !== 'signed' ? chip('Unsigned', 'amber') : ic('chev', 'go')}</a>`; }).join('') || empty('calendar', 'No collections or returns in the next few days.')}</div></div>
      <div class="stats tall">
        <a class="stat" href="#/reports"><span>Income in ${MONTHS_LONG[TODAY.getMonth()]}</span><b data-count="${Math.round(m.income)}">${money(m.income)}</b><small>View reports</small></a>
        <a class="stat" href="#/bookings/active"><span>Vehicles on rental</span><b>${out.length} of ${fleet(t).length}</b><small>View current rentals</small></a>
      </div>
    </div>`,
  };
}

function shuttleHome(t) {
  const m = metrics(t, 'all', CUR_MONTH), trips = shuttleTrips(t), today = trips.filter(x => x.date === TODAY_ISO), unpaid = trips.filter(x => !x.paid);
  return {
    title: greeting(t), sub: fmtDate(TODAY_ISO),
    html: `
    <div class="quick two">
      ${bigBtn('new-trip', 'plus', 'Log a trip', 'Record a completed trip', 'data-main')}
      ${bigBtn('move', 'check', 'Weekly inspection', 'Photos, odometer and fuel', `data-type="check" data-vid="${fleet(t)[0].id}"`)}
    </div>
    <div class="stats">
      <a class="stat" href="#/reports"><span>Income in ${MONTHS_LONG[TODAY.getMonth()]}</span><b data-count="${Math.round(m.income)}">${money(m.income)}</b></a>
      <a class="stat" href="#/trips/unpaid"><span>Outstanding payments</span><b>${money(sum(unpaid, x => x.amount))}</b></a>
    </div>
    <div class="card"><h2>Trips today</h2>${tripList(today, 'No trips recorded today.')}</div>`,
  };
}

/* ---------- cars, map, problems ---------- */
const carPills = (t, on) => pills('cars', [
  { k: 'cars', label: 'Vehicles', href: '#/cars' }, { k: 'map', label: 'Map', href: '#/map' }, { k: 'problems', label: 'Issues', href: '#/problems', n: openProblems(t).length },
], on, 'tabs');
const carsTitle = () => mode() === 'shuttle' ? 'Shuttle' : 'Vehicles';

function carLine(t, v) {
  const a = activeRental(t, v.id), nx = nextRental(t, v.id);
  if (v.type === 'shuttle') return `${metrics(t, v.id, CUR_MONTH).trips} trips this month`;
  if (a) return `${cust(t, a.customerId).name} · due back ${rel(a.end)}`;
  return nx ? `Next booking ${rel(nx.start)}` : 'No upcoming bookings';
}
PAGES.cars = t => ({
  title: carsTitle(),
  action: `<button class="btn" data-action="new-car">${ic('plus')}Add vehicle</button>`,
  html: `${carPills(t, 'cars')}<div class="car-grid">${fleet(t).map(v => { const st = vStatus(t, v);
    return `<a class="car-card" href="#/car/${v.id}"><span class="pic">${carPic(v)}${chip(st.label, st.cls)}</span>
      <span class="car-body"><span class="grow"><b>${esc(vName(v))}</b><small>${esc(carLine(t, v))}</small></span>${v.type === 'rental' ? `<span class="price"><b>${money(v.rate)}</b><small>per day</small></span>` : ''}</span></a>`; }).join('')}</div>`,
});

PAGES.map = t => {
  const list = fleet(t).map(v => ({ v, tr: tracker(t, v) }));
  return {
    title: carsTitle(),
    html: `${carPills(t, 'map')}<div class="card">${trackerMap(t, list, true)}<div class="list">${list.map(({ v, tr }) => `<a class="row" href="#/car/${v.id}/tracker">${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>${esc(tr.place)}${speeding(t, v) ? ` · <span class="neg">${speeding(t, v).t.toLowerCase()} yesterday</span>` : ''}</small></span>${chip(tr.moving ? `${tr.speed} km/h` : 'Parked', tr.moving ? 'green' : 'grey')}</a>`).join('')}</div><p class="note">Sample data. The live system receives this from Cartrack.</p></div>`,
  };
};

function problemCard(t, i) {
  const v = veh(t, i.vehicleId), done = i.status === 'resolved';
  return `<div class="problem ${done ? 'done' : ''}">
    <div class="problem-h">${thumb(v)}<span class="grow"><b>${esc(i.title)}</b><small>${esc(vName(v))}${i.customerId ? ' · ' + esc(cust(t, i.customerId).name) : ''}</small></span>${i.cost ? `<b>${money(i.cost)}</b>` : ''}</div>
    ${i.description ? `<p>${esc(i.description)}</p>` : ''}${i.photo ? `<img class="problem-pic" src="${i.photo}" alt="Photo of the issue">` : ''}
    <button class="btn ${done ? 'ghost' : ''} sm" data-action="problem" data-id="${i.id}">${done ? 'Reopen' : ic('check') + 'Mark as resolved'}</button></div>`;
}
PAGES.problems = t => {
  const all = t.issues.filter(i => fleet(t).some(v => v.id === i.vehicleId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = all.filter(i => i.status !== 'resolved'), done = all.filter(i => i.status === 'resolved');
  return {
    title: carsTitle(),
    html: `${carPills(t, 'problems')}${open.length ? `<div class="problem-grid">${open.map(i => problemCard(t, i)).join('')}</div>` : `<div class="card">${empty('check', 'There are no open issues.')}</div>`}
    ${done.length ? `<details class="fold"><summary>${ic('chev')}Resolved (${done.length})</summary><div class="problem-grid">${done.map(i => problemCard(t, i)).join('')}</div></details>` : ''}`,
  };
};

const MOVE = { out: ['Handed over', 'blue'], in: ['Returned', 'green'], check: ['Weekly inspection', 'violet'] };
const fuelLabel = f => ['Empty', '¼ tank', '½ tank', '¾ tank', 'Full tank'][Math.round(f / 25)];
function moveCard(t, i) {
  const r = i.rentalId && bookingOf(t, i.rentalId), v = veh(t, i.vehicleId);
  const pics = i.photos.length ? i.photos.map((p, n) => `<button class="ph" data-action="photo" data-iid="${i.id}" data-n="${n}"><img src="${p.src}" alt="${esc(p.label)}"></button>`).join('') : `<span class="ph">${carPic(v)}</span>`;
  return `<div class="move"><div class="move-pics">${pics}</div><div class="grow"><div class="flex">${chip(...MOVE[i.type])}<b>${fmtDate(i.date)}</b></div>
    <small>${r ? esc(cust(t, r.customerId).name) + ' · ' : ''}${fmtKm(i.odo)} · ${fuelLabel(i.fuel)}</small>${i.notes ? `<p>${esc(i.notes)}</p>` : ''}</div></div>`;
}

PAGES.car = (t, id, tab) => {
  const v = veh(t, id);
  if (!v) return notFound('Vehicle not found');
  const shuttle = v.type === 'shuttle', st = vStatus(t, v), a = activeRental(t, v.id);
  const tabs = [['info', 'Details'], ['tracker', 'Tracker'], ['photos', 'Photos'], ['history', shuttle ? 'Trips' : 'History']];
  const on = tabs.some(x => x[0] === tab) ? tab : 'info';
  const ns = v.lastServiceOdo + SERVICE_INTERVAL - v.odometer, dl = diffDays(TODAY_ISO, v.licenceExpiry);
  let body;
  if (on === 'info') {
    const probs = t.issues.filter(i => i.vehicleId === v.id && i.status !== 'resolved');
    const facts = [['Registration', plate(v)], ['Odometer', fmtKm(v.odometer)], ...(shuttle ? [['Seats', v.seats]] : [['Daily rate', money(v.rate)], ['Deposit', money(v.deposit)]]),
      ['Next service', `<span class="${ns <= 1000 ? 'neg' : ''}">${ns <= 0 ? 'Overdue' : 'in ' + fmtKm(ns)}</span>`], ['Licence disc', `<span class="${dl <= 21 ? 'neg' : ''}">${fmtDate(v.licenceExpiry)}</span>`], ...(v.year ? [['Year and colour', `${v.year} · ${esc(v.colour)}`]] : [])];
    body = `${shuttle ? '' : `<div class="card"><div class="card-h"><h2>Next 4 weeks</h2><button class="btn sm" data-action="block" data-vid="${v.id}">${ic('wrench')}Block dates</button></div>${planner(t, [v])}</div>`}${probs.length ? `<div class="problem-grid">${probs.map(i => problemCard(t, i)).join('')}</div>` : ''}<div class="card"><dl class="kv">${facts.map(([k, x]) => `<dt>${k}</dt><dd>${x}</dd>`).join('')}</dl></div>`;
  } else if (on === 'tracker') {
    const tr = tracker(t, v);
    body = `<div class="cols"><div class="card">${trackerMap(t, [{ v, tr }])}<dl class="kv"><dt>Location</dt><dd>${esc(tr.place)}</dd><dt>Status</dt><dd>${tr.moving ? `Moving at ${tr.speed} km/h` : 'Parked'}</dd><dt>Distance today</dt><dd>${fmtKm(tr.kmToday)}</dd></dl><p class="note">Sample data. The live system receives this from Cartrack.</p></div>
      <div class="card"><h2>Recent activity</h2><div class="list">${tr.events.map(e => `<div class="row"><span class="ricon ${e.cls}">${ic(e.icon)}</span><span class="grow"><b>${esc(e.t)}</b><small>${esc(e.when)}</small></span></div>`).join('')}${tr.trips.map(x => `<div class="row"><span class="ricon">${ic('route')}</span><span class="grow"><b>${esc(x.from)} → ${esc(x.to)}</b><small>Today, ${x.start} · ${fmtKm(x.km)}</small></span></div>`).join('')}</div></div></div>`;
  } else if (on === 'photos') {
    const list = t.inspections.filter(i => i.vehicleId === v.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).slice(0, 12);
    body = `<div class="card">${list.map(i => moveCard(t, i)).join('') || empty('camera', 'Inspection photos will appear here after the first handover.')}</div>`;
  } else {
    body = `<div class="card">${shuttle ? tripList(shuttleTrips(t).filter(x => x.vehicleId === v.id).slice(0, 30), 'No trips recorded.') : `<div class="card-h"><h2>Rental history</h2><button class="btn sm" data-action="h-car" data-vid="${v.id}">${ic('search')}Search by date</button></div>${bookingList(t, t.rentals.filter(r => r.vehicleId === v.id).sort((x, y) => y.start.localeCompare(x.start)).slice(0, 15), 'No rentals recorded')}`}</div>`;
  }
  return {
    title: vName(v), back: '#/cars',
    html: `<div class="hero"><div class="hero-pic">${carPic(v)}</div><div class="hero-info"><div class="flex">${chip(st.label, st.cls)}${plate(v)}</div><p>${esc(carLine(t, v))}</p>
      ${shuttle ? `<button class="btn primary big" data-action="new-trip">${ic('route')}Log a trip</button><button class="btn big" data-action="move" data-type="check" data-vid="${v.id}">${ic('check')}Weekly inspection</button>`
      : `${a ? `<button class="btn primary big" data-action="move" data-type="in" data-rid="${a.id}">${ic('flag')}Return vehicle</button>` : ''}<button class="btn ${a ? '' : 'primary'} big" data-action="new-booking" data-vid="${v.id}">${ic('calendar')}New booking</button>`}</div></div>
      ${pills('car-tabs', tabs.map(([k, label]) => ({ k, label, href: `#/car/${v.id}/${k}` })), on, 'tabs')}<div class="stack">${body}</div>`,
  };
};

/* ---------- payments ----------
   r.payments holds { what: 'rental' | 'deposit' | 'refund', amount, method, date, ref } */
const PAY_WHAT = { rental: 'Rental', deposit: 'Deposit', refund: 'Deposit refund' };
const paidFor = (r, what) => sum(r.payments.filter(p => p.what === what), p => p.amount);
const rentalOwed = r => Math.max(0, r.total - paidFor(r, 'rental'));
const depositOwed = r => r.status === 'completed' ? 0 : Math.max(0, r.deposit - paidFor(r, 'deposit'));
const depositHeld = r => paidFor(r, 'refund') ? 0 : paidFor(r, 'deposit');
const payMethods = r => [...new Set(r.payments.filter(p => p.what === 'rental').map(p => p.method))];
// Money goes to the rental first, then to the deposit
function addPayment(r, amount, method, date = TODAY_ISO, ref = '') {
  const rental = Math.min(amount, rentalOwed(r)), rest = amount - rental;
  if (rental) r.payments.push({ what: 'rental', amount: rental, method, date, ref });
  if (rest) r.payments.push({ what: r.status === 'completed' ? 'rental' : 'deposit', amount: rest, method, date, ref });
}
function payChip(r) {
  const owed = rentalOwed(r);
  return owed ? chip(`${money(owed)} due`, 'red') : chip(`Paid · ${payMethods(r).join(' + ')}`, 'green');
}
const payingClients = t => t.rentals.filter(r => r.status !== 'upcoming' && rentalOwed(r) > 0);

function paymentCard(t, r) {
  const owed = rentalOwed(r) + depositOwed(r), held = r.status === 'completed' ? depositHeld(r) : 0, back = paidFor(r, 'refund'), kept = back ? paidFor(r, 'deposit') - back : 0;
  return `<div class="card"><div class="card-h"><h2>Payment</h2>${r.status === 'upcoming' && owed ? chip('Payment pending', 'amber') : payChip(r)}</div>
    <dl class="kv"><dt>${plural(diffDays(r.start, r.end), 'day')} at ${money(r.rate)}</dt><dd>${money(r.total)}</dd><dt>Deposit (refundable)</dt><dd>${money(r.deposit)}</dd></dl>
    ${r.payments.length ? `<h3>Transactions</h3><div class="list">${r.payments.map(p => `<div class="row"><span class="ricon ${p.what === 'refund' ? '' : 'green'}">${ic(p.what === 'refund' ? 'swap' : 'wallet')}</span><span class="grow"><b>${PAY_WHAT[p.what]}</b><small>${esc(p.method)} · ${fmtDate(p.date)}${p.ref ? ` · ref ${esc(p.ref)}` : ''}</small></span><b>${p.what === 'refund' ? '−' : ''}${money(p.amount)}</b></div>`).join('')}</div>` : ''}
    ${kept > 0 ? `<p class="note">${money(kept)} of the deposit was retained.</p>` : ''}
    ${owed ? `<p class="owed">${r.status === 'upcoming' ? 'Due at collection' : 'Outstanding'}: <b>${money(owed)}</b></p><button class="btn big" data-action="pay" data-rid="${r.id}">${ic('plus')}Record payment</button>` : ''}
    ${held ? `<p class="owed">Deposit held: <b>${money(held)}</b></p><button class="btn big" data-action="refund" data-rid="${r.id}">${ic('swap')}Refund deposit</button>` : ''}</div>`;
}

/* ---------- client documents ---------- */
const DOCS = { id: 'ID or passport copy', licence: "Driver's licence copy" };
// Uploaded documents are stored as pictures. Dummy clients get a plain sample card.
function docPic(c, kind) {
  if (typeof c.docs[kind] === 'string') return c.docs[kind];
  const no = kind === 'id' ? c.idNumber : c.licence;
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250" font-family="Arial, sans-serif"><rect width="400" height="250" fill="#eef1f3"/><rect width="400" height="46" fill="#cfd8dd"/><text x="20" y="31" font-size="19" font-weight="700" fill="#2b363c">${esc(DOCS[kind])}</text><text x="380" y="30" font-size="14" text-anchor="end" fill="#55636b">DEMO SAMPLE</text><rect x="20" y="66" width="104" height="132" rx="8" fill="#dbe2e6"/><circle cx="72" cy="116" r="24" fill="#a9b6bd"/><path d="M32 198c0-30 18-46 40-46s40 16 40 46z" fill="#a9b6bd"/><g fill="#55636b" font-size="14"><text x="146" y="84">Name</text><text x="146" y="144">Number</text></g><g fill="#11191c" font-size="19" font-weight="700"><text x="146" y="108">${esc(c.name)}</text><text x="146" y="168">${esc(no || '—')}</text></g><text x="20" y="230" font-size="13" fill="#7c8a92">Sample document for demonstration</text></svg>`);
}
const docTile = (c, kind) => c.docs[kind]
  ? `<button class="doc" data-action="doc" data-cid="${c.id}" data-kind="${kind}"><img src="${docPic(c, kind)}" alt="${esc(DOCS[kind])} of ${esc(c.name)}"><span>${esc(DOCS[kind])}</span></button>`
  : `<label class="doc add"><input type="file" accept="image/*" data-doc="${kind}" data-cid="${c.id}"><span class="doc-add">${ic('camera')}Upload</span><span>${esc(DOCS[kind])}</span></label>`;
const clientFacts = c => `<dl class="kv"><dt>Mobile</dt><dd><a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${esc(c.phone)}</a></dd><dt>ID or passport number</dt><dd>${esc(c.idNumber) || '—'}</dd><dt>Licence number</dt><dd>${esc(c.licence) || '—'}</dd><dt>Address</dt><dd>${esc(c.address) || '—'}</dd></dl>`;

/* ---------- Cartrack trips for one rental (dummy) ----------
   Built from the rental, so it is the same every time, and the trips add up to
   the km on the clock between handover and return. */
function rentalTrips(t, r) {
  if (r.odoOut == null) return [];
  const v = veh(t, r.vehicleId), done = r.status === 'completed';
  const km = done ? r.odoIn - r.odoOut : Math.max(0, tracker(t, v).odometer - r.odoOut);
  const first = minS(hadFrom(r), TODAY_ISO), end = done ? minS(hadUntil(r), TODAY_ISO) : TODAY_ISO, days = Math.max(0, diffDays(first, end)) + 1;
  if (km < 5) return [];
  const rand = rng(hue(r.id + v.plate + r.start) * 131 + r.odoOut), places = (PLACES[t.city] || PLACES.Johannesburg).map(p => p[0]), out = [];
  let at = places[Math.floor(rand() * places.length)];
  for (let i = 0; i < days; i++) {
    let h = i === 0 ? 10 : 7;
    for (let n = 1 + Math.floor(rand() * 3); n > 0; n--) {
      const to = places[(places.indexOf(at) + 1 + Math.floor(rand() * (places.length - 1))) % places.length];
      h += Math.floor(rand() * 3);
      out.push({ d: iso(addDays(i, parse(first))), time: `${pad(h)}:${pad(Math.floor(rand() * 60))}`, from: at, to, w: .4 + rand(), max: 62 + Math.floor(rand() * 68) });
      at = to; h += 2;
    }
  }
  const all = sum(out, x => x.w); let left = km;
  out.forEach((x, i) => { x.km = i === out.length - 1 ? left : Math.min(left, Math.round(x.w / all * km)); left -= x.km; });
  return out;
}

/* ---------- rental history ---------- */
// The days the client really had the car. r.outOn and r.inOn are saved at handover
// and return, and can differ from the booked dates (picked up early, returned late).
const hadFrom = r => r.outOn || r.start;
const hadUntil = r => r.status === 'active' ? maxS(r.end, TODAY_ISO) : r.inOn || r.end; // a late car is still out today
const lateDays = r => { const x = (r.ext || []).find(y => y.late); return x ? diffDays(x.from, x.to) : Math.max(0, diffDays(r.end, hadUntil(r))); };
const fmtRange = r => { const a = hadFrom(r), b = r.inOn || r.end; return a === b ? fmtDate(a) : `${fmtShort(a)} to ${b.slice(0, 4) === TODAY_ISO.slice(0, 4) && a.slice(0, 4) === b.slice(0, 4) ? fmtShort(b) : fmtDate(b)}`; };
const NO_FILTER = { q: '', car: 'all', pay: 'all', from: '', to: '', all: false };
ui.h = { ...NO_FILTER };

function historyFind(t) {
  const { car, pay, from, to } = ui.h, q = ui.h.q.trim().toLowerCase(), tight = q.replace(/[\s-]/g, '');
  return t.rentals.filter(r => {
    if (r.status === 'upcoming' || (car !== 'all' && r.vehicleId !== car)) return false;
    if ((from && hadUntil(r) < from) || (to && hadFrom(r) > to)) return false;
    if (pay === 'owed' ? !rentalOwed(r) : pay !== 'all' && !payMethods(r).includes(pay)) return false;
    if (!q) return true;
    const c = cust(t, r.customerId), v = veh(t, r.vehicleId), k = contractOf(t, r);
    return [c.name, vName(v), k.number].some(x => x.toLowerCase().includes(q)) || [c.phone, c.idNumber || '', c.licence || '', v.plate].some(x => x.replace(/[\s-]/g, '').toLowerCase().includes(tight));
  }).sort((a, b) => hadFrom(b).localeCompare(hadFrom(a)));
}
function rentalRow(t, r) {
  const v = veh(t, r.vehicleId), k = contractOf(t, r), late = r.status === 'active' && r.end < TODAY_ISO;
  const tag = r.status === 'upcoming' ? (k.status === 'signed' ? chip('Booked', 'violet') : chip('Unsigned', 'amber')) : payChip(r);
  return `<a class="row rental" href="#/booking/${r.id}">${thumb(v)}<span class="grow"><b>${esc(cust(t, r.customerId).name)}</b><small>${esc(v.model)} · ${fmtRange(r)}${r.status === 'active' ? ` · <span class="${late ? 'neg' : 'out-now'}">${late ? 'overdue' : 'on rental'}</span>` : ''}</small></span><span class="end">${tag}<small>${money(r.total)}</small></span></a>`;
}
const bookingList = (t, rs, none) => `<div class="list">${rs.map(r => rentalRow(t, r)).join('') || empty('calendar', none)}</div>`;

function historyResults(t) {
  const list = historyFind(t), show = ui.h.all ? list : list.slice(0, 30), h = ui.h;
  const on = Object.keys(NO_FILTER).some(k => k !== 'all' && h[k] !== NO_FILTER[k]);
  const groups = {};
  show.forEach(r => { (groups[monthKey(hadFrom(r))] = groups[monthKey(hadFrom(r))] || []).push(r); });
  return `<div class="found"><b>${plural(list.length, 'rental')}</b>${on ? `<button class="link" data-action="h-clear">Clear filters</button>` : ''}${list.length ? `<button class="btn sm ghost" data-action="h-csv">${ic('download')}Export</button>` : ''}</div>
    ${Object.entries(groups).map(([k, rs]) => `<h2 class="month-h">${monthLabel(k, true)}</h2><div class="card">${bookingList(t, rs)}</div>`).join('') || `<div class="card">${empty('search', 'No rentals match your search criteria.')}</div>`}
    ${list.length > show.length ? `<button class="btn big" data-action="h-all">Show all ${list.length}</button>` : ''}`;
}
PAGES.history = t => {
  const h = ui.h, opt = (v, l, on) => `<option value="${esc(v)}" ${v === on ? 'selected' : ''}>${esc(l)}</option>`;
  return {
    title: 'Rental history', sub: 'Search by client, vehicle or date',
    html: `<div class="card filters"><div class="search">${ic('search')}<input id="h-q" class="input" aria-label="Search rentals" placeholder="Client, mobile, ID or registration" value="${esc(h.q)}" autocomplete="off"></div>
      <div class="filter-row"><label class="field"><span class="label">Vehicle</span><select class="input" id="h-car">${opt('all', 'All vehicles', h.car)}${fleet(t).map(v => opt(v.id, `${vName(v)} · ${v.plate}`, h.car)).join('')}</select></label>
      <label class="field"><span class="label">Payment</span><select class="input" id="h-pay">${[['all', 'Any'], ['Cash', 'Cash'], ['EFT', 'EFT'], ['Card', 'Card'], ['owed', 'Outstanding']].map(([v, l]) => opt(v, l, h.pay)).join('')}</select></label>
      <label class="field"><span class="label">From</span><input type="date" class="input" id="h-from" value="${h.from}"></label><label class="field"><span class="label">To</span><input type="date" class="input" id="h-to" value="${h.to}"></label></div></div>
      <div id="h-out">${historyResults(t)}</div>`,
    after() {
      const draw = () => { h.all = false; $('#h-out').innerHTML = historyResults(t); };
      $('#h-q').addEventListener('input', e => { h.q = e.target.value; draw(); });
      $('#h-car').addEventListener('change', e => { h.car = e.target.value; draw(); });
      $('#h-pay').addEventListener('change', e => { h.pay = e.target.value; draw(); });
      // choosing one date searches that single day; change the other one for a longer period
      const date = (me, other, wrong) => $('#h-' + me).addEventListener('change', e => { h[me] = e.target.value; if (h[me] && (!h[other] || wrong())) { h[other] = h[me]; $('#h-' + other).value = h[me]; } draw(); });
      date('from', 'to', () => h.to < h.from); date('to', 'from', () => h.from > h.to);
    },
  };
};

/* ---------- availability ----------
   A car is taken while it is booked, out, or blocked (service, private use).
   The day a car comes back counts as free, because it can go out again. A late
   car is not free today, because nobody knows when it will be back. */
const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtDay = s => `${DAY3[parse(s).getDay()]} ${fmtShort(s)}`;
const isLate = r => r.status === 'active' && r.end < TODAY_ISO;
const takenList = (t, vid, skip) => [
  ...t.rentals.filter(r => r.vehicleId === vid && r.status !== 'completed' && r.id !== skip).map(r => ({ start: hadFrom(r), end: isLate(r) ? iso(addDays(1)) : r.end, r })),
  ...t.blocks.filter(b => b.vehicleId === vid).map(b => ({ start: b.start, end: b.end, b })),
].sort((a, b) => a.start.localeCompare(b.start));
const clash = (t, vid, from, to, skip) => takenList(t, vid, skip).find(x => overlapDays(x.start, x.end, from, to) > 0);
const blockedNow = (t, vid) => t.blocks.find(b => b.vehicleId === vid && b.start <= TODAY_ISO && b.end > TODAY_ISO);
function nextFree(t, vid, from, days) {
  for (let i = 0; i < 180; i++) { const s = iso(addDays(i, parse(from))); if (!clash(t, vid, s, iso(addDays(days, parse(s))))) return s; }
  return null;
}
const freeUntil = (t, vid, from) => (takenList(t, vid).find(x => x.start > from) || {}).start;
const whyTaken = (t, x) => x.b ? `${x.b.why} until ${fmtDay(x.b.end)}`
  : isLate(x.r) ? `Overdue from ${cust(t, x.r.customerId).name}`
  : x.r.status === 'active' ? `On rental to ${cust(t, x.r.customerId).name} until ${fmtDay(x.end)}` : `Booked by ${cust(t, x.r.customerId).name}, ${fmtShort(x.start)} to ${fmtShort(x.end)}`;

// The dates people usually ask for on the phone
function askDates() {
  const dow = TODAY.getDay(), fri = [5, 6, 0].includes(dow) ? 0 : 5 - dow, mon = (8 - dow) % 7 || 7, d = n => iso(addDays(n));
  return [['Today', d(0), d(1)], ['Tomorrow', d(1), d(2)], ['Weekend', d(fri), d(mon)], ['Next week', d(mon), d(mon + 7)]];
}
const askChips = on => askDates().map(([label, from, to]) => `<button type="button" class="ask ${on && ui.av.from === from && ui.av.to === to ? 'on' : ''}" data-action="ask" data-from="${from}" data-to="${to}">${label}</button>`).join('');

function freeResults(t) {
  const { from, to } = ui.av, days = from && to ? diffDays(from, to) : 0;
  if (days <= 0) return `<p class="note">The return date must be after the collection date.</p>`;
  const all = fleet(t).map(v => ({ v, x: clash(t, v.id, from, to) })), free = all.filter(a => !a.x), taken = all.filter(a => a.x);
  return `<div class="av-sum"><span class="grow"><b>${free.length ? `${free.length} of ${plural(all.length, 'vehicle')} available` : 'No vehicles available'}</b><small>${fmtDay(from)} to ${fmtDay(to)}, ${plural(days, 'day')}</small></span>${free.length ? `<button class="btn sm wa" data-action="quote">${ic('chat')}Send quote</button>` : ''}</div>
    <div class="list">${free.map(({ v }, i) => `${i === 8 ? `<details class="fold"><summary>${ic('chev')}Show ${free.length - 8} more</summary>` : ''}<div class="row">${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>${all.length > 6 ? `${esc(v.plate)} · ` : ''}${money(v.rate * days)} + ${money(v.deposit)} deposit</small></span><button class="btn sm primary" data-action="new-booking" data-vid="${v.id}" data-from="${from}" data-to="${to}">Book</button></div>${i >= 8 && i === free.length - 1 ? '</details>' : ''}`).join('')}
    ${free.length && all.length > 6 && taken.length ? `<details class="fold"><summary>${ic('chev')}Unavailable (${taken.length})</summary>` : ''}${taken.map(({ v, x }) => { const n = nextFree(t, v.id, from, days); return `<div class="row taken">${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>${esc(whyTaken(t, x))}</small></span>${n ? `<button class="btn sm" data-action="ask" data-from="${n}" data-to="${iso(addDays(days, parse(n)))}">From ${fmtShort(n)}</button>` : ''}</div>`; }).join('')}${free.length && all.length > 6 && taken.length ? '</details>' : ''}</div>`;
}

/* Planner: one row per car, one column per day. Tap an empty day to book that
   car from that day, or a bar to open the booking. */
const PLAN_DAYS = 28;
const BAR = { active: ['out', 'On rental'], signed: ['booked', 'Booked'], unsigned: ['unsigned', 'Agreement unsigned'], block: ['block', 'Unavailable'] };
function planner(t, cars, range) {
  const days = Array.from({ length: PLAN_DAYS }, (_, i) => iso(addDays(i))), last = days[PLAN_DAYS - 1];
  const cls = d => `${[0, 6].includes(parse(d).getDay()) ? 'we' : ''} ${d === TODAY_ISO ? 'now' : ''}`;
  const pos = (s, e) => { const a = s < TODAY_ISO ? 0 : diffDays(TODAY_ISO, s) + .5, b = e > last ? PLAN_DAYS : diffDays(TODAY_ISO, e) + .5; return `--a:${a};--w:${Math.max(.5, b - a)}`; };
  const bars = v => takenList(t, v.id).filter(x => x.start <= last && x.end >= TODAY_ISO).map(x => {
    const [c] = x.b ? BAR.block : x.r.status === 'active' ? BAR.active : contractOf(t, x.r).status === 'signed' ? BAR.signed : BAR.unsigned, name = x.b ? x.b.why : cust(t, x.r.customerId).name;
    const look = `class="p-bar ${c} ${x.start < TODAY_ISO ? 'cut-l' : ''} ${x.end > last ? 'cut-r' : ''}" style="${pos(x.start, x.end)}" title="${esc(name)}, ${fmtShort(x.start)} to ${fmtShort(x.end)}"`;
    return x.b ? `<button ${look} data-action="unblock" data-id="${x.b.id}"><span>${esc(name)}</span></button>` : `<a ${look} href="#/booking/${x.r.id}"><span>${esc(name)}</span></a>`;
  }).join('');
  return `<div class="plan" tabindex="0" aria-label="Planner for the next ${PLAN_DAYS} days" style="--days:${PLAN_DAYS}"><div class="p-row p-head"><span class="p-car"></span><div class="p-days">${days.map(d => `<span class="p-day ${cls(d)}"><small>${DAY3[parse(d).getDay()]}</small><b>${parse(d).getDate()}</b>${d === TODAY_ISO || parse(d).getDate() === 1 ? `<i>${d === TODAY_ISO ? 'Today' : MONTHS[parse(d).getMonth()]}</i>` : ''}</span>`).join('')}</div></div>
    ${cars.map(v => `<div class="p-row"><a class="p-car" href="#/car/${v.id}">${thumb(v)}<b>${esc(v.model)}</b></a><div class="p-days">${range ? `<i class="p-range" style="${pos(range.from, range.to)}"></i>` : ''}${days.map(d => `<button class="p-cell ${cls(d)}" tabindex="-1" data-action="new-booking" data-vid="${v.id}" data-from="${d}" aria-label="Book ${esc(v.model)} from ${fmtDay(d)}"></button>`).join('')}${bars(v)}</div></div>`).join('')}</div>
    <div class="p-key">${Object.values(BAR).map(([c, l]) => `<span class="${c}">${l}</span>`).join('')}</div>`;
}
const calendarHtml = t => `<div id="av-out" class="card">${freeResults(t)}</div>
  <div class="card"><div class="card-h"><h2>Next 4 weeks</h2><div class="flex"><button class="btn icon" data-action="plan-go" data-d="-1" aria-label="Earlier">${ic('back')}</button><button class="btn icon flip" data-action="plan-go" data-d="1" aria-label="Later">${ic('back')}</button></div></div><div id="plan-out">${planner(t, fleet(t), ui.av)}</div></div>`;
function planTo(date, smooth) {
  const el = $('#plan-out .plan'), cell = el && $('.p-cell', el); if (!cell) return;
  el.scrollTo({ left: Math.max(0, (diffDays(TODAY_ISO, date) - 1) * cell.offsetWidth), behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' });
}

/* ---------- bookings ---------- */
PAGES.bookings = (t, id) => {
  const on = ['active', 'upcoming'].includes(id) ? id : 'calendar', next = t.rentals.filter(r => r.status === 'upcoming').sort((a, b) => a.start.localeCompare(b.start)), out = toReturn(t);
  return {
    title: 'Bookings', action: `<button class="btn primary" data-action="new-booking">${ic('plus')}New booking</button>`,
    html: `${pills('bookings', [{ k: 'calendar', label: 'Calendar', href: '#/bookings' }, { k: 'active', label: 'On rental', href: '#/bookings/active', n: out.length }, { k: 'upcoming', label: 'Upcoming', href: '#/bookings/upcoming', n: next.length }], on, 'tabs')}
      ${on === 'calendar' ? `<div class="stack"><div class="card ask-card"><h2>Check availability</h2><div class="asks">${askChips(true)}</div><div class="two">${input('from', 'Collection', `type="date" id="av-from" min="${TODAY_ISO}" value="${ui.av.from}"`)}${input('to', 'Return', `type="date" id="av-to" min="${TODAY_ISO}" value="${ui.av.to}"`)}</div></div>${calendarHtml(t)}</div>`
      : `<div class="card">${on === 'active' ? bookingList(t, out, 'No vehicles are currently on rental.') : bookingList(t, next, 'There are no upcoming bookings.')}</div>`}`,
    after() {
      if (on !== 'calendar') return;
      planTo(ui.av.from);
      $('#av-from').addEventListener('change', e => { const days = Math.max(1, diffDays(ui.av.from, ui.av.to)); if (e.target.value) setAsk(e.target.value, iso(addDays(days, parse(e.target.value)))); });
      $('#av-to').addEventListener('change', e => { if (e.target.value) setAsk(ui.av.from, e.target.value); });
    },
  };
};
// Change the dates without redrawing the whole page
function setAsk(from, to) {
  const t = T(); ui.av = { from, to };
  $('#av-from').value = from; $('#av-to').value = to; $('.asks').innerHTML = askChips(true);
  const out = $('#av-out'); out.innerHTML = freeResults(t); cascade(out);
  const at = $('#plan-out .plan').scrollLeft; $('#plan-out').innerHTML = planner(t, fleet(t), ui.av); $('#plan-out .plan').scrollLeft = at; planTo(from, true);
}

/* Keep the car longer. Saved as a change after signing, so the contract still
   shows what the client signed. */
function extend(r, to, late) {
  const amount = diffDays(r.end, to) * r.rate;
  (r.ext = r.ext || []).push({ on: TODAY_ISO, from: r.end, to, amount, late: !!late });
  r.end = to; r.total += amount;
}
function extendModal(rid) {
  const t = T(), r = bookingOf(t, rid), v = veh(t, r.vehicleId), min = maxS(iso(addDays(1, parse(r.end))), TODAY_ISO);
  openModal({
    title: 'Extend rental', sub: `${esc(cust(t, r.customerId).name)} · due back ${fmtDay(r.end)}`, submit: 'Extend rental',
    body: `${input('to', 'New return date', `type="date" min="${min}" value="${min}" required`)}<div id="ext-out"></div>`,
    onOpen(form) {
      const show = () => { const to = form.elements.to.value, n = to ? diffDays(r.end, to) : 0, x = n > 0 && clash(t, v.id, r.end, to, r.id);
        $('#ext-out').innerHTML = x ? `<div class="warn">${ic('alert')}<span>The rental cannot be extended to this date. ${esc(whyTaken(t, x))}.</span></div>` : n > 0 ? `<div class="total"><span>${plural(n, 'additional day')} at ${money(r.rate)}</span><b>${money(n * r.rate)}</b></div>` : ''; };
      form.elements.to.addEventListener('input', show); show();
    },
    onSubmit(d) {
      if (!(d.to > r.end)) { toast('Please select a later return date.', 'error'); return false; }
      if (clash(t, v.id, r.end, d.to, r.id)) { toast('The vehicle is already booked for these dates.', 'error'); return false; }
      extend(r, d.to); commit(); toast(`Rental extended to ${fmtDay(d.to)}`); render();
    },
  });
}
function blockModal(vid) {
  const t = T(), v = veh(t, vid);
  openModal({
    title: 'Block dates', sub: `${esc(vName(v))} will be unavailable for bookings.`, submit: 'Block dates',
    body: `${field('Reason', choice('why', ['Service', 'Repairs', 'Private use'].map(x => [x, x]), 'Service'))}<div class="two">${input('start', 'From', `type="date" min="${TODAY_ISO}" value="${TODAY_ISO}" required`)}${input('end', 'Available again from', `type="date" min="${iso(addDays(1))}" value="${iso(addDays(1))}" required`)}</div>`,
    onSubmit(d) {
      if (!(d.end > d.start)) { toast('The available date must be after the start date.', 'error'); return false; }
      const x = clash(t, vid, d.start, d.end); if (x) { toast(`These dates are not available. ${whyTaken(t, x)}.`, 'error'); return false; }
      t.blocks.push({ id: uid('b'), vehicleId: vid, start: d.start, end: d.end, why: d.why }); commit(); toast('Dates blocked'); render();
    },
  });
}
function unblockModal(id) {
  const t = T(), b = t.blocks.find(x => x.id === id);
  openModal({ title: b.why, sub: `${esc(vName(veh(t, b.vehicleId)))} · ${fmtDay(b.start)} to ${fmtDay(b.end)}`, submit: 'Remove block', onSubmit() { t.blocks = t.blocks.filter(x => x !== b); commit(); toast('The vehicle is available again'); render(); } });
}

/* One page per rental, before, during and after. While it is running it shows the
   next thing to do. Afterwards it is the full record. */
function nextStep(t, r, k) {
  const c = cust(t, r.customerId), v = veh(t, r.vehicleId), first = esc(c.name.split(' ')[0]), busy = activeRental(t, v.id);
  if (r.status === 'completed') return `<h2>Rental completed</h2><p>${fmtDate(hadFrom(r))} to ${fmtDate(hadUntil(r))}. Distance travelled: ${fmtKm(r.odoIn - r.odoOut)}.</p><div class="flex">${payChip(r)}</div>`;
  if (r.status === 'active') return `<h2>${r.end < TODAY_ISO ? 'Return overdue' : 'Currently on rental'}</h2><p>Return due ${rel(r.end)}, ${fmtDate(r.end)}.</p><button class="btn primary big" data-action="move" data-type="in" data-rid="${r.id}">${ic('flag')}Return vehicle</button><button class="btn big" data-action="extend" data-rid="${r.id}">${ic('calendar')}Extend rental</button>`;
  if (k.status !== 'signed') return `<h2>${k.status === 'sent' ? 'Awaiting signature' : 'Signature required'}</h2><p>${k.status === 'sent' ? `The rental agreement was sent to ${first} for electronic signature.` : `Send the rental agreement to ${first} for electronic signature, or complete it in person on this device.`}</p>
    <button class="btn wa big" data-action="k-send" data-id="${k.id}">${ic('chat')}${k.status === 'sent' ? 'Resend on WhatsApp' : 'Send via WhatsApp'}</button><a class="btn big" href="#/sign/${t.id}.${k.id}">${ic('pen')}Sign on this device</a><button class="btn ghost sm" data-action="k-copy" data-id="${k.id}">${ic('link')}Copy signing link</button>`;
  if (busy) return `<h2>Awaiting vehicle return</h2><p>The vehicle is on rental to ${esc(cust(t, busy.customerId).name)} and is due back ${rel(busy.end)}.</p><a class="btn big" href="#/booking/${busy.id}">View current rental</a>`;
  return `<h2>Ready for handover</h2><p>Collection is scheduled for ${rel(r.start)}. Complete the vehicle inspection before releasing the keys.</p><button class="btn primary big" data-action="move" data-type="out" data-rid="${r.id}">${ic('key')}Start handover</button>`;
}
PAGES.booking = (t, id, tab) => {
  const r = bookingOf(t, id);
  if (!r) return notFound('Rental not found');
  const k = contractOf(t, r), v = veh(t, r.vehicleId), c = cust(t, r.customerId), done = r.status === 'completed';
  const at = done ? 4 : r.status === 'active' ? 3 : k.status === 'signed' ? 2 : 1;
  const tabs = [['summary', 'Summary'], ['client', 'Client'], ['trips', 'Trips'], ['contract', 'Agreement']], on = tabs.some(x => x[0] === tab) ? tab : 'summary';
  let body;
  if (on === 'summary') {
    const moves = t.inspections.filter(i => i.rentalId === r.id), probs = t.issues.filter(i => i.rentalId === r.id);
    body = `${outstandingCard(t, r)}<div class="cols even">${paymentCard(t, r)}<div class="stack"><div class="card"><h2>Vehicle and dates</h2><dl class="kv"><dt>Vehicle</dt><dd><a href="#/car/${v.id}">${esc(vName(v))}</a></dd><dt>Registration</dt><dd>${plate(v)}</dd><dt>Booked</dt><dd>${fmtShort(r.start)} to ${fmtDate(r.end)}</dd>${r.status === 'upcoming' ? '' : `<dt>Handed over</dt><dd>${fmtDate(hadFrom(r))}</dd>`}${done ? `<dt>Returned</dt><dd>${fmtDate(hadUntil(r))}${lateDays(r) ? ` <span class="neg">(${plural(lateDays(r), 'day')} overdue)</span>` : ''}</dd>` : ''}${(r.ext || []).filter(x => !x.late).map(x => `<dt>Extended</dt><dd>to ${fmtDate(x.to)}</dd>`).join('')}${r.odoOut != null ? `<dt>Odometer at handover</dt><dd>${fmtKm(r.odoOut)}</dd>` : ''}${r.odoIn != null ? `<dt>Odometer at return</dt><dd>${fmtKm(r.odoIn)}</dd>` : ''}</dl></div>
      <div class="card"><h2>Inspection photos</h2>${moves.map(i => moveCard(t, i)).join('') || empty('camera', 'Photos are added at handover and return.')}</div></div></div>
      ${probs.length ? `<div class="problem-grid">${probs.map(i => problemCard(t, i)).join('')}</div>` : ''}`;
  } else if (on === 'client') {
    const n = t.rentals.filter(x => x.customerId === c.id).length;
    body = `<div class="cols even"><div class="card"><h2>${esc(c.name)}</h2>${clientFacts(c)}<a class="btn big" href="#/customer/${c.id}">View all ${plural(n, 'rental')}</a></div><div class="card"><h2>Documents</h2><div class="docs">${docTile(c, 'id')}${docTile(c, 'licence')}</div></div></div>`;
  } else if (on === 'trips') {
    const ts = rentalTrips(t, r), days = [...new Set(ts.map(x => x.d))];
    body = ts.length ? `<div class="stats three"><div class="stat"><span>Distance</span><b>${fmtKm(sum(ts, x => x.km))}</b></div><div class="stat"><span>Trips</span><b>${ts.length}</b></div><div class="stat"><span>Top speed</span><b class="${Math.max(...ts.map(x => x.max)) > 120 ? 'neg' : ''}">${Math.max(...ts.map(x => x.max))} km/h</b></div></div>
      <div class="card">${days.map(d => `<h3 class="day-h">${fmtDate(d)}<span>${fmtKm(sum(ts.filter(x => x.d === d), x => x.km))}</span></h3>${ts.filter(x => x.d === d).map(x => `<div class="trip"><time>${x.time}</time><span class="grow"><b>${esc(x.from)} → ${esc(x.to)}</b><small>${fmtKm(x.km)} · top speed <span class="${x.max > 120 ? 'neg' : ''}">${x.max} km/h</span></small></span></div>`).join('')}`).join('')}<p class="note">Sample data. The live system receives this from Cartrack.</p></div>`
      : `<div class="card">${empty('route', r.status === 'upcoming' ? 'Cartrack trips will appear here once the rental starts.' : 'No trips were recorded for this rental.')}</div>`;
  } else {
    body = `<div class="contract"><div class="flex contract-h">${chip(...K_STATUS[k.status])}<span class="muted">${k.signedAt ? `Signed ${fmtTs(k.signedAt)}` : ''}</span><button class="btn sm" data-action="k-print">${ic('download')}Print or save as PDF</button></div>${contractDoc(t, k)}</div>`;
  }
  return {
    title: c.name, sub: `${vName(v)} · ${fmtRange(r)}`, back: ui.back ? ui.back : done ? '#/history' : r.status === 'upcoming' ? '#/bookings/upcoming' : '#/bookings',
    html: `${done ? '' : `<ol class="steps">${['Booked', 'Signed', 'Handed over', 'Returned'].map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><i>${i < at ? ic('check') : i + 1}</i><span>${s}</span></li>`).join('')}</ol>`}
    <div class="hero"><div class="hero-pic">${carPic(v)}</div><div class="hero-info">${nextStep(t, r, k)}</div></div>
    ${pills('rental-tabs', tabs.map(([x, label]) => ({ k: x, label, href: `#/booking/${r.id}/${x}` })), on, 'tabs four')}<div class="stack">${body}</div>`,
  };
};

/* ---------- clients ---------- */
function customerRows(t) {
  const q = ui.custQ.trim().toLowerCase(), digits = q.replace(/[\s-]/g, '');
  const list = t.customers.filter(c => {
    if (!q) return true;
    const plates = t.rentals.filter(r => r.customerId === c.id).map(r => veh(t, r.vehicleId).plate.replace(/[\s-]/g, '').toLowerCase()).join(' ');
    return c.name.toLowerCase().includes(q) || (digits && (c.phone.replace(/\s/g, '').includes(digits) || c.idNumber.includes(digits) || plates.includes(digits)));
  }).sort((a, b) => a.name.localeCompare(b.name));
  const more = list.length - 25;
  return (q ? `<p class="found-n">${plural(list.length, 'client')} found</p>` : '') + list.slice(0, ui.custAll ? undefined : 25).map(c => { const rs = t.rentals.filter(r => r.customerId === c.id);
    return `<a class="row" href="#/customer/${c.id}">${avatar(c.name)}<span class="grow"><b>${esc(c.name)}</b><small>${esc(c.phone)} · ${plural(rs.length, 'rental')}</small></span>${c.flagged ? chip('Caution', 'red') : rs.some(r => r.status === 'active') ? chip('On rental', 'blue') : ''}${ic('chev', 'go')}</a>`; }).join('') + (more > 0 && !ui.custAll ? `<button class="btn big" data-action="c-all">Show all ${list.length} clients</button>` : '') + (list.length ? '' : empty('search', 'No clients match your search.'));
}
PAGES.customers = t => ({
  sub: plural(t.customers.length, 'client'),
  title: 'Clients', action: `<button class="btn" data-action="new-customer">${ic('plus')}Add client</button>`,
  html: `<div class="search">${ic('search')}<input id="cust-q" class="input" aria-label="Search clients" placeholder="Name, mobile, ID or registration" value="${esc(ui.custQ)}" autocomplete="off"></div><div class="card"><div class="list" id="cust-list">${customerRows(t)}</div></div>`,
  after() { $('#cust-q').addEventListener('input', e => { ui.custQ = e.target.value; $('#cust-list').innerHTML = customerRows(t); }); },
});
const waLink = (c, msg) => `https://wa.me/${c.demo ? '' : intlPhone(c.phone)}?text=${encodeURIComponent(msg)}`;
PAGES.customer = (t, id) => {
  const c = t.customers.find(x => x.id === id);
  if (!c) return notFound('Client not found');
  const rs = t.rentals.filter(r => r.customerId === c.id).sort((a, b) => b.start.localeCompare(a.start));
  return {
    title: c.name, back: '#/customers',
    html: `${c.flagged ? `<div class="warn">${ic('alert')}<span><b>Caution:</b> ${esc(c.flagNote)}</span></div>` : ''}
    <div class="actions"><button class="btn primary" data-action="new-booking" data-cid="${c.id}">${ic('calendar')}New booking</button><a class="btn wa" href="${waLink(c, `Hi ${c.name.split(' ')[0]}, this is ${t.owner} from ${t.name}.`)}" target="_blank" rel="noopener">${ic('chat')}WhatsApp</a><a class="btn" href="tel:${esc(c.phone.replace(/\s/g, ''))}">${ic('phone')}Call</a></div>
    <div class="cols"><div class="card"><h2>Rental history</h2>${bookingList(t, rs.slice(0, 10), 'No rentals recorded')}${rs.length > 10 ? `<button class="btn big" data-action="h-client" data-cid="${c.id}">View all ${rs.length} rentals</button>` : ''}</div>
      <div class="stack"><div class="card"><h2>Details</h2>${clientFacts(c)}</div><div class="card"><h2>Documents</h2><div class="docs">${docTile(c, 'id')}${docTile(c, 'licence')}</div></div>
      <button class="btn ghost sm danger" data-action="toggle-flag" data-id="${c.id}">${ic('flag')}${c.flagged ? 'Remove caution' : 'Add caution note'}</button></div></div>`,
  };
};

/* ---------- contract ---------- */
const TERMS = [
  'The renter must return the vehicle on the agreed date and time, with the same fuel level as at handover.',
  'Only the renter named in this agreement may drive the vehicle, and must hold a valid driver’s licence at all times.',
  'The renter is responsible for all traffic fines, tolls and e-toll charges incurred during the rental period. An admin fee of R150 applies per fine.',
  'Smoking is not allowed in the vehicle. A cleaning fee of R500 applies if this is breached.',
  'The vehicle may not leave South Africa, be used off-road, or be used for ride-hailing without written permission.',
  'Any accident, damage or mechanical problem must be reported to the owner immediately. The renter is liable for damage not caused by fair wear and tear, up to the excess amount.',
  'Late returns are charged at the daily rate for each day or part of a day.',
  'The deposit is refunded within 7 days after the vehicle is returned in good condition, less any amounts owed.',
  'Handover and return photos and odometer readings form part of this agreement.',
];
function contractDoc(t, k) {
  const r = bookingOf(t, k.rentalId), v = veh(t, r.vehicleId), c = cust(t, r.customerId);
  const ext = r.ext || [], end = ext.length ? ext[0].from : r.end, days = diffDays(r.start, end), total = r.total - sum(ext, x => x.amount); // as signed
  const g = rows => `<div class="paper-grid">${rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
  return `<div class="paper">
    <div class="paper-h"><div><b>${esc(t.name)}</b><small>${esc(t.city)} · ${esc(t.phone)}</small></div><div><h2>Vehicle Rental Agreement</h2><small>No. ${esc(k.number)} · ${fmtDate(k.createdAt)}</small></div></div>
    <h3>Renter</h3>${g([['Full name', esc(c.name)], ['ID number', esc(c.idNumber) || '—'], ['Licence no.', esc(c.licence) || '—'], ['Phone', esc(c.phone)], ['Address', esc(c.address) || '—']])}
    <h3>Vehicle</h3>${g([['Vehicle', `${v.year || ''} ${esc(vName(v))}`], ['Registration', esc(v.plate)], ['Colour', esc(v.colour) || '—'], ['Odometer at handover', r.odoOut != null ? fmtKm(r.odoOut) : 'Recorded at handover']])}
    <h3>Rental period and charges</h3>${g([['From', fmtDate(r.start)], ['To', fmtDate(end)], ['Daily rate', `${money(r.rate)} × ${days} day${days === 1 ? '' : 's'}`], ['Rental total', money(total)], ['Refundable deposit', money(r.deposit)], ['Due at collection', money(total + r.deposit)]])}
    ${ext.length ? `<h3>Changes after signing</h3>${g(ext.map(x => [x.late ? `Late return, ${fmtDate(x.to)}` : `Extended to ${fmtDate(x.to)}`, `+ ${money(x.amount)}`]))}` : ''}
    <h3>Terms and conditions</h3><ol>${TERMS.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="sigs"><div><div class="sig-box">${k.status === 'signed' ? (k.signature ? `<img src="${k.signature}" alt="Signature">` : `<span class="sig-script">${esc(k.signerName)}</span>`) : '<em>Awaiting signature</em>'}</div><small>Renter: ${esc(k.signerName)}${k.signedAt ? ' · ' + fmtTs(k.signedAt) : ''}</small></div>
      <div><div class="sig-box"><span class="sig-script">${esc(t.owner)}</span></div><small>For ${esc(t.name)}</small></div></div>
    <p class="paper-foot">Demo template only. Have the final wording checked by a legal professional.</p></div>`;
}
const signLink = (t, k) => `${location.href.split('#')[0]}#/sign/${t.id}.${k.id}`;

/* ---------- shuttle trips ---------- */
const shuttleTrips = t => t.trips.slice().sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
function tripList(ts, none) {
  return `<div class="list">${ts.map(x => `<div class="row"><span class="ricon">${ic('route')}</span><span class="grow"><b>${esc(x.from)} → ${esc(x.to)}</b><small>${x.date === TODAY_ISO ? 'Today' : fmtShort(x.date)}, ${x.time} · ${x.pax} passenger${x.pax === 1 ? '' : 's'}</small></span><span class="end"><b>${money(x.amount)}</b>${x.paid ? `<small>Paid · ${esc(x.method || 'Cash')}</small>` : `<button class="btn sm" data-action="paid" data-id="${x.id}">Record payment</button>`}</span></div>`).join('') || empty('route', none)}</div>`;
}
PAGES.trips = (t, id) => {
  const on = id === 'unpaid' ? 'unpaid' : 'all', all = shuttleTrips(t), unpaid = all.filter(x => !x.paid);
  return {
    title: 'Trips', action: `<button class="btn primary" data-action="new-trip">${ic('plus')}Log a trip</button>`,
    html: `${pills('trips', [{ k: 'all', label: 'All trips', href: '#/trips' }, { k: 'unpaid', label: 'Outstanding', href: '#/trips/unpaid', n: unpaid.length }], on, 'tabs')}<div class="card">${tripList(on === 'all' ? all.slice(0, 40) : unpaid, on === 'all' ? 'No trips recorded.' : 'There are no outstanding payments.')}</div>`,
  };
};

/* ---------- reports ---------- */
function niceMax(v) { if (v <= 0) return 1000; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
function barChart(labels, a, b, on) {
  const W = 560, H = 220, pl = 46, pr = 4, pt = 12, pb = 28, max = niceMax(Math.max(...a, ...b, 1));
  const ih = H - pt - pb, gw = (W - pl - pr) / labels.length, bw = 24, y = v => pt + ih - (v / max) * ih;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income and expenses for the last 6 months">`;
  for (let i = 0; i <= 2; i++) { const v = max * i / 2; s += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="c-grid"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" class="c-axis">${moneyK(v)}</text>`; }
  labels.forEach((l, i) => {
    const cx = pl + gw * i + gw / 2, bar = (x, v, cls, name) => `<rect x="${x}" y="${y(v)}" width="${bw}" height="${Math.max(0, pt + ih - y(v))}" rx="4" class="${cls}"><title>${l} · ${name}: ${money(v)}</title></rect>`;
    s += `<g class="${i === on ? '' : 'dim'}">${bar(cx - bw - 1, a[i], 'c-in', 'Income')}${bar(cx + 1, b[i], 'c-ex', 'Expenses')}</g><text x="${cx}" y="${H - 8}" text-anchor="middle" class="c-label ${i === on ? 'on' : ''}">${l}</text>`;
  });
  return s + '</svg>';
}
PAGES.reports = t => {
  const months = lastMonths(6);
  if (!months.includes(ui.rMonth)) ui.rMonth = CUR_MONTH;
  if (ui.rVeh !== 'all' && !fleet(t).some(v => v.id === ui.rVeh)) ui.rVeh = 'all';
  const one = ui.rVeh !== 'all' && veh(t, ui.rVeh), i = months.indexOf(ui.rMonth), series = months.map(k => metrics(t, ui.rVeh, k)), m = series[i];
  const ex = t.expenses.filter(e => monthKey(e.date) === ui.rMonth && (one ? e.vehicleId === one.id : fleet(t).some(v => v.id === e.vehicleId))).sort((a, b) => b.date.localeCompare(a.date));
  return {
    title: 'Reports', action: `<button class="btn primary" data-action="new-expense">${ic('plus')}Add expense</button>`,
    html: `<div class="month"><button class="btn icon" data-action="month" data-d="-1" aria-label="Previous month" ${i === 0 ? 'disabled' : ''}>${ic('back')}</button><b>${monthLabel(ui.rMonth, true)}</b><button class="btn icon flip" data-action="month" data-d="1" aria-label="Next month" ${i === months.length - 1 ? 'disabled' : ''}>${ic('back')}</button>
        ${one ? `<button class="btn sm" data-action="r-car" data-vid="all" aria-label="Show all vehicles">${esc(vName(one))}${ic('x')}</button>` : ''}</div>
      <div class="stats three"><div class="stat"><span>Income</span><b>${money(m.income)}</b></div><div class="stat"><span>Expenses</span><b>${money(m.expenses)}</b></div><div class="stat main"><span>Profit</span><b class="${m.profit < 0 ? 'neg' : ''}">${money(m.profit)}</b></div></div>
      <div class="cols even">
        <div class="stack"><div class="card"><div class="card-h"><h2>Last 6 months</h2><div class="legend"><span class="in">Income</span><span class="ex">Expenses</span></div></div>${barChart(months.map(k => monthLabel(k).slice(0, 3)), series.map(x => x.income), series.map(x => x.expenses), i)}</div>
        ${!one && fleet(t).length > 1 ? `<div class="card"><h2>Profit per vehicle</h2><div class="list">${fleet(t).map(v => { const x = metrics(t, v.id, ui.rMonth); return `<button class="row" data-action="r-car" data-vid="${v.id}">${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>Income ${money(x.income)} · Expenses ${money(x.expenses)}</small></span><b class="${x.profit < 0 ? 'neg' : 'pos'}">${money(x.profit)}</b></button>`; }).join('')}</div></div>` : ''}</div>
        <div class="card"><h2>Expenses</h2><div class="list">${ex.map(e => `<div class="row"><span class="grow"><b>${esc(e.category)}</b><small>${esc(vName(veh(t, e.vehicleId)))} · ${fmtShort(e.date)}</small></span><b>${money(e.amount)}</b></div>`).join('') || empty('wallet', 'No expenses recorded this month.')}</div></div>
      </div>
      <button class="btn ghost" data-action="export-csv">${ic('download')}Export to Excel</button>`,
  };
};
function notFound(msg) { return { title: msg, back: '#/home', html: `<div class="card">${empty('search', 'This record may have been removed when the demo data was reset.')}</div>` }; }

/* ==========================================================================
   LOGIN & CUSTOMER SIGNING PAGE
   ========================================================================== */
function renderLogin() {
  const tile = (t, m) => {
    const vs = t.vehicles.filter(x => x.type === m), [, label, icon] = MODES.find(x => x[0] === m);
    return `<button class="side-tile" data-action="login" data-tenant="${t.id}" data-v="${m}">${carPic(vs[0])}<span class="side-cap">${ic(icon)}<span class="grow"><b>${label}</b><small>${vs.length} ${m === 'shuttle' ? 'minibus' + (vs.length > 1 ? 'es' : '') : 'vehicle' + (vs.length > 1 ? 's' : '')}</small></span>${ic('chev')}</span></button>`;
  };
  $('#app').innerHTML = `<main class="login enter">
    <div class="login-h"><span class="brand-mark">${ic('car')}</span><h1>${APP_NAME}</h1><p>Fleet, client and rental management.</p></div>
    <div class="login-list">${Object.values(state.tenants).map(t => `<section class="login-card"><div class="login-who">${avatar(t.owner, 'lg')}<div><h2>${esc(t.owner)}</h2><small>${esc(t.name)}</small></div></div>
      <div class="side-tiles">${MODES.map(x => x[0]).filter(m => t.vehicles.some(v => v.type === m)).map(m => tile(t, m)).join('')}</div></section>`).join('')}</div>
    <p class="note">Demonstration version with sample data. <button class="link" data-action="credits">Photo credits</button></p></main>`;
}

function renderSign(id) {
  const [tid, kid] = String(id).split('.');
  const t = state.tenants[tid], k = t && t.contracts.find(c => c.id === kid);
  if (!k) { $('#app').innerHTML = `<main class="sign"><div class="card center"><h1>Link not found</h1><p>This signing link is no longer valid. Please contact the rental company.</p></div></main>`; return; }
  const owner = state.session && state.session.tenant === tid;
  const r = bookingOf(t, k.rentalId), v = veh(t, r.vehicleId), c = cust(t, r.customerId), days = diffDays(r.start, r.end);
  const back = owner ? `<a class="back" href="#/booking/${r.id}">${ic('back')}Back to ${APP_NAME}</a>` : '';
  const summary = `<div class="sign-car">${thumb(v)}<div class="grow"><b>${esc(vName(v))}</b><small>${fmtShort(r.start)} to ${fmtShort(r.end)} · ${days} day${days === 1 ? '' : 's'}</small></div></div>
    <dl class="kv"><dt>Rental</dt><dd>${money(r.total)}</dd><dt>Deposit (refundable)</dt><dd>${money(r.deposit)}</dd><dt>Due at collection</dt><dd class="strong">${money(r.total + r.deposit)}</dd></dl>`;
  if (k.status === 'signed') {
    $('#app').innerHTML = `<main class="sign">${back}<div class="card"><div class="center"><span class="tick">${ic('check')}</span><h1>Agreement signed</h1><p>Thank you. ${esc(t.name)} has received your signed rental agreement.</p></div>${summary}${owner ? `<a class="btn primary big" href="#/booking/${r.id}">Continue</a>` : ''}</div></main>`;
    return;
  }
  $('#app').innerHTML = `<main class="sign">${back}<form class="card" id="sign-form"><h1>Rental agreement</h1><p>${esc(t.name)} has prepared this agreement for ${esc(c.name)}. Please review and sign below.</p>${summary}
    <details class="fold"><summary>${ic('chev')}View terms and conditions</summary><ol class="terms">${TERMS.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>
    <div class="field"><div class="label">Signature <button type="button" class="link" data-action="sig-clear">Clear</button></div><div class="sig-pad"><canvas id="sig-canvas"></canvas><span>Sign here</span></div></div>
    <label class="check"><input type="checkbox" required><span>I accept the terms and conditions and consent to ${esc(t.name)} processing my personal information for this rental, in line with POPIA.</span></label>
    <button class="btn primary big" type="submit">${ic('pen')}Sign agreement</button></form></main>`;
  const pad = window.__sigPad = sigPad($('#sig-canvas'));
  $('#sign-form').addEventListener('submit', e => {
    e.preventDefault();
    if (!pad.hasInk()) { toast('Please add your signature before continuing.', 'error'); return; }
    Object.assign(k, { status: 'signed', signedAt: nowTs(), signerName: c.name, signature: pad.data() });
    commit(); render(); window.scrollTo(0, 0);
  });
}
function sigPad(canvas) {
  const ctx = canvas.getContext('2d'), b = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  let drawing = false, has = false, at = null;
  canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  Object.assign(ctx, { lineWidth: 2.6, lineCap: 'round', lineJoin: 'round', strokeStyle: '#14213d', fillStyle: '#14213d' });
  const pos = e => { const q = canvas.getBoundingClientRect(); return { x: e.clientX - q.left, y: e.clientY - q.top }; };
  canvas.addEventListener('pointerdown', e => {
    drawing = true; at = pos(e); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    ctx.beginPath(); ctx.arc(at.x, at.y, 1.3, 0, Math.PI * 2); ctx.fill(); has = true; canvas.parentElement.classList.add('inked');
  });
  canvas.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(at.x, at.y); ctx.lineTo(p.x, p.y); ctx.stroke(); at = p; });
  ['pointerup', 'pointercancel'].forEach(ev => canvas.addEventListener(ev, () => { drawing = false; }));
  return { clear() { ctx.clearRect(0, 0, b.width, b.height); has = false; canvas.parentElement.classList.remove('inked'); }, hasInk: () => has, data: () => canvas.toDataURL('image/png') };
}

/* ==========================================================================
   FORMS
   ========================================================================== */
function openModal({ title, sub, body = '', submit, danger, tall, onSubmit, onOpen }) {
  $('#modal-root').innerHTML = `<div class="modal-backdrop"><form class="modal ${tall ? 'tall' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="modal-h"><div class="grow"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="btn icon ghost" data-action="close-modal" aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b">${body}</div>${submit ? `<div class="modal-f"><button class="btn ${danger ? 'red' : 'primary'} big" type="submit">${submit}</button></div>` : ''}</form></div>`;
  const form = $('#modal-root form'), bd = form.parentElement;
  let done = false;
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (done) return; // a double tap must not save twice
    const data = Object.fromEntries(new FormData(form));
    if (onSubmit && onSubmit(data, form) === false) return;
    done = true; closeModal(bd);
  });
  bd.addEventListener('mousedown', e => { if (e.target === bd) closeModal(); });
  if (onOpen) onOpen(form);
}
function closeModal(bd = $('#modal-root .modal-backdrop')) {
  if (!bd || !bd.isConnected) return;
  if (reduceMotion()) { bd.remove(); return; }
  bd.classList.add('closing'); setTimeout(() => bd.remove(), 200);
}
const field = (label, inner, cls = '') => `<div class="field ${cls}"><div class="label">${label}</div>${inner}</div>`;
const input = (name, label, attrs = '') => `<label class="field"><span class="label">${label}</span><input class="input" name="${name}" autocomplete="off" ${attrs}></label>`;
const NUM = 'type="number" min="0" inputmode="numeric"';
const choice = (name, items, on) => `<div class="choice">${items.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${v === on ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const photoSlot = (label, name) => `<label class="pslot"><input type="file" accept="image/*" data-slot="${name}">${ic('camera')}<span>${label}</span></label>`;

function compressImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}
function bindPhotos(form) {
  const photos = {};
  $$('input[type=file]', form).forEach(inp => inp.addEventListener('change', async () => {
    if (!inp.files[0]) return;
    const slot = inp.closest('.pslot');
    try {
      const data = photos[inp.dataset.slot] = await compressImage(inp.files[0]);
      let img = $('img', slot); if (!img) { img = document.createElement('img'); img.alt = ''; slot.appendChild(img); }
      img.src = data; slot.classList.add('filled');
    } catch (err) { toast('This image could not be read. Please try another file.', 'error'); }
  }));
  return photos;
}

/* Choose which booking, then go straight to the hand over / return form */
function pickMove(type) {
  const t = T(), list = type === 'out' ? toHandOver(t) : toReturn(t);
  if (list.length === 1) return moveModal({ type, rid: list[0].id });
  openModal({
    title: type === 'out' ? 'Select a booking for handover' : 'Select a vehicle to return',
    onOpen(form) { const q = $('#pm-q', form); if (q) q.addEventListener('input', () => $$('.list .row', form).forEach(x => { x.hidden = !x.textContent.toLowerCase().includes(q.value.trim().toLowerCase()); })); },
    body: list.length ? `${list.length > 6 ? `<div class="search">${ic('search')}<input class="input" id="pm-q" aria-label="Search" placeholder="Search by client or vehicle" autocomplete="off"></div>` : ''}<div class="list">${list.map(r => { const v = veh(t, r.vehicleId); return `<button type="button" class="row" data-action="move" data-type="${type}" data-rid="${r.id}">${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>${esc(cust(t, r.customerId).name)} · ${type === 'out' ? 'collection' : 'due'} ${rel(type === 'out' ? r.start : r.end)}</small></span>${ic('chev', 'go')}</button>`; }).join('')}</div>`
      : empty(type === 'out' ? 'key' : 'flag', type === 'out' ? 'There are no bookings ready for handover.' : 'No vehicles are currently on rental.', type === 'out' ? `<button type="button" class="btn primary" data-action="new-booking">${ic('plus')}New booking</button>` : ''),
  });
}

const SLOTS = ['Front', 'Back', 'Left', 'Right'];
const METHODS = [['Cash', 'Cash'], ['EFT', 'EFT'], ['Card', 'Card']];
function payModal(rid) {
  const t = T(), r = bookingOf(t, rid), k = contractOf(t, r), owed = rentalOwed(r) + depositOwed(r);
  openModal({
    title: 'Record payment', sub: `${esc(cust(t, r.customerId).name)} · ${money(owed)} due`, submit: 'Save payment',
    body: `${field('Payment method', choice('method', METHODS, 'EFT'))}${input('amount', 'Amount', `type="number" min="1" max="${owed}" inputmode="numeric" value="${owed}" required`)}${input('date', 'Date', `type="date" value="${TODAY_ISO}" max="${TODAY_ISO}" required`)}${input('ref', 'Reference (optional)', `value="${esc(k.number)}"`)}`,
    onSubmit(d) { addPayment(r, Number(d.amount), d.method, d.date, d.method === 'Cash' ? '' : d.ref.trim()); commit(); toast('Payment recorded'); render(); },
  });
}
function refundModal(rid) {
  const t = T(), r = bookingOf(t, rid), held = depositHeld(r);
  openModal({
    title: 'Refund deposit', sub: `${esc(cust(t, r.customerId).name)} · ${money(held)} held`, submit: 'Record refund',
    body: `${field('Refund method', choice('method', METHODS.slice(0, 2), 'EFT'))}${input('amount', 'Refund amount <small>less any deductions</small>', `type="number" min="1" max="${held}" inputmode="numeric" value="${held}" required`)}${input('date', 'Date', `type="date" value="${TODAY_ISO}" max="${TODAY_ISO}" required`)}`,
    onSubmit(d) { r.payments.push({ what: 'refund', amount: Number(d.amount), method: d.method, date: d.date, ref: '' }); commit(); toast('Refund recorded'); render(); },
  });
}
function markPaidModal(id) {
  const x = T().trips.find(y => y.id === id);
  openModal({ title: 'Record payment', sub: `${esc(x.from)} → ${esc(x.to)} · ${money(x.amount)}`, submit: 'Record payment', body: field('Payment method', choice('method', METHODS, 'Cash')), onSubmit(d) { x.paid = true; x.method = d.method; commit(); toast('Payment recorded'); render(); } });
}

function moveModal({ type, rid, vid }) {
  const t = T(), r = rid && bookingOf(t, rid), v = veh(t, r ? r.vehicleId : vid), tr = tracker(t, v);
  const k = r && contractOf(t, r), due = type === 'out' ? rentalOwed(r) + depositOwed(r) : 0, held = type === 'in' ? depositHeld(r) : 0, late = type === 'in' ? Math.max(0, diffDays(r.end, TODAY_ISO)) : 0;
  let photos;
  openModal({
    title: { out: 'Vehicle handover', in: 'Vehicle return', check: 'Weekly inspection' }[type], sub: `${esc(vName(v))}${r ? ' · ' + esc(cust(t, r.customerId).name) : ''}`,
    submit: { out: 'Complete handover', in: 'Complete return', check: 'Save inspection' }[type],
    body: `${type === 'out' && k.status !== 'signed' ? `<div class="warn amber">${ic('pen')}<span>The rental agreement has not been signed. <a href="#/booking/${r.id}" data-action="open-booking" data-rid="${r.id}">Sign now</a></span></div>` : ''}
      ${field('Vehicle photos', `<div class="photo-grid">${SLOTS.map((s, i) => photoSlot(s, i)).join('')}</div>`)}
      ${field('Fuel level', choice('fuel', [['0', 'Empty'], ['25', '¼'], ['50', '½'], ['75', '¾'], ['100', 'Full']], '100'))}
      ${input('odo', 'Odometer (km) <small>from Cartrack</small>', `type="number" inputmode="numeric" value="${tr.odometer}" min="${v.odometer}" required`)}
      ${type === 'out' ? '' : `${field('Vehicle condition', choice('ok', [['yes', 'No new damage'], ['no', 'Report an issue']], 'yes'))}
      <div class="reveal" id="wrong" hidden>${input('what', 'Description', 'placeholder="For example, scratch on rear bumper"')}${input('cost', 'Estimated repair cost (R, optional)', NUM)}</div>`}
      ${late ? field(`Late return: ${plural(late, 'day')} <small>${money(r.rate)} a day</small>`, choice('late', [['yes', `Charge ${money(late * r.rate)}`], ['', 'Waive fee']])) : ''}
      ${due ? field(`Payment <small>${money(r.total)} + ${money(r.deposit)} deposit</small>`, choice('pay', [...METHODS, ['', 'Unpaid']])) : ''}
      ${held ? field(`Deposit refund <small>${money(held)} held</small>`, choice('back', [...METHODS.slice(0, 2), ['', 'Later']])) + `<div class="reveal" id="back-amt" hidden>${input('backAmt', 'Refund amount <small>less any deductions</small>', `type="number" min="1" max="${held}" inputmode="numeric" value="${held}"`)}</div>` : ''}`,
    onOpen(form) {
      photos = bindPhotos(form);
      $$('input[name=back]', form).forEach(x => x.addEventListener('change', () => { $('#back-amt').hidden = !form.elements.back.value; }));
      $$('input[name=ok]', form).forEach(x => x.addEventListener('change', () => { const bad = form.elements.ok.value === 'no'; $('#wrong').hidden = !bad; form.elements.what.required = bad; if (bad) form.elements.what.focus(); }));
    },
    onSubmit(d, form) {
      const shots = SLOTS.filter((x, i) => !photos[i]).length, client = r && cust(t, r.customerId), skipped = [
        ...(type === 'out' ? docsMissing(client) : []), ...(type === 'out' && k.status !== 'signed' ? ['Signed rental agreement'] : []),
        ...(shots ? [shots === SLOTS.length ? 'Vehicle photos' : `Vehicle photos (${SLOTS.length - shots} of ${SLOTS.length} taken)`] : []),
        ...(due && !('pay' in d) ? ['Payment method'] : []), ...(late && !('late' in d) ? ['Late return fee'] : []), ...(held && !('back' in d) ? ['Deposit refund'] : [])];
      if (!passOrAsk(form, type, skipped, r ? undefined : 'You can add photos at the next inspection.')) return false;
      const now = new Date(), odo = Number(d.odo), fuel = Number(d.fuel), bad = d.ok === 'no', what = (d.what || '').trim();
      if (bad && !what) { toast('Please describe the issue.', 'error'); return false; }
      const ins = { id: uid('i'), vehicleId: v.id, rentalId: r ? r.id : null, type, date: TODAY_ISO, time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, odo, fuel, notes: bad ? what : '', by: t.owner, photos: SLOTS.map((label, i) => photos[i] && { label, src: photos[i] }).filter(Boolean) };
      t.inspections.push(ins); v.odometer = odo;
      if (r) recordSkipped(r, type === 'out' ? 'Handover' : 'Return', skipped);
      if (type === 'out') Object.assign(r, { status: 'active', outOn: TODAY_ISO, odoOut: odo, fuelOut: fuel });
      if (late && d.late) extend(r, TODAY_ISO, true);
      if (type === 'in') Object.assign(r, { status: 'completed', inOn: TODAY_ISO, odoIn: odo, fuelIn: fuel });
      if (bad) t.issues.push({ id: uid('x'), vehicleId: v.id, rentalId: ins.rentalId, customerId: r ? r.customerId : null, inspectionId: ins.id, title: what, description: '', priority: 'medium', status: 'open', createdAt: TODAY_ISO, cost: Number(d.cost) || 0, photo: ins.photos[0] ? ins.photos[0].src : null, resolvedAt: null });
      if (due && d.pay) addPayment(r, due, d.pay, TODAY_ISO, d.pay === 'Cash' ? '' : k.number);
      if (held && d.back) r.payments.push({ what: 'refund', amount: Math.min(held, Math.max(1, Number(d.backAmt) || held)), method: d.back, date: TODAY_ISO, ref: '' });
      commit(); toast({ out: 'Handover completed', in: bad ? 'Return completed and issue recorded' : 'Return completed', check: bad ? 'Inspection saved and issue recorded' : 'Inspection saved' }[type]);
      go(r ? `#/booking/${r.id}` : `#/car/${v.id}/photos`);
    },
  });
}

/* ---------- required items ----------
   Some items are required, such as an ID copy, but staff can go on without them
   if they confirm it. What was skipped is saved on the booking. */
const docsMissing = (c, extra = {}) => Object.keys(DOCS).filter(k => !c.docs[k] && !extra[k]).map(k => DOCS[k]);
function confirmMissing(form, items, where) {
  return new Promise(done => {
    const box = document.createElement('div');
    box.className = 'sure';
    box.innerHTML = `<div class="sure-box" role="alertdialog" aria-modal="true" aria-label="Required information missing"><span class="sure-ic">${ic('alert')}</span><h3>Required information missing</h3>
      <p>The following ${items.length === 1 ? 'item has' : 'items have'} not been completed:</p><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <button type="button" class="btn primary big" data-no>Go back and complete</button><button type="button" class="btn big" data-yes>Continue without ${items.length === 1 ? 'it' : 'them'}</button>
      <small>${where}</small></div>`;
    const close = yes => { box.remove(); document.removeEventListener('keydown', key, true); done(yes); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(false); } };
    document.addEventListener('keydown', key, true);
    $('[data-no]', box).addEventListener('click', () => close(false)); $('[data-yes]', box).addEventListener('click', () => close(true));
    form.appendChild(box); $('[data-no]', box).focus();
  });
}
// In a form: returns true when nothing is missing or it was already confirmed
function passOrAsk(form, stage, items, where = 'This will be recorded on the booking.') {
  const sig = stage + ':' + items.join('|');
  if (!items.length || form.dataset.confirmed === sig) return true;
  confirmMissing(form, items, where).then(yes => { if (yes) { form.dataset.confirmed = sig; form.requestSubmit(); } });
  return false;
}
const recordSkipped = (r, stage, items) => { if (items.length) (r.skipped = r.skipped || []).push({ on: TODAY_ISO, stage, items }); };

// What still has to be completed for a booking that is not finished
function outstanding(t, r) {
  if (r.status === 'completed') return [];
  const c = cust(t, r.customerId), k = contractOf(t, r);
  return [...docsMissing(c).map(label => ({ label, go: `#/booking/${r.id}/client`, act: 'Upload' })), ...(k.status !== 'signed' && r.status === 'active' ? [{ label: 'Signed rental agreement', go: `#/sign/${t.id}.${k.id}`, act: 'Sign' }] : [])];
}
function outstandingCard(t, r) {
  const list = outstanding(t, r), was = r.skipped || [];
  if (!list.length && !was.length) return '';
  return `<div class="card todo-card"><h2>${list.length ? 'Outstanding items' : 'Compliance notes'}</h2>${list.length ? `<div class="list">${list.map(x => `<a class="row" href="${x.go}"><span class="ricon amber">${ic('alert')}</span><span class="grow"><b>${esc(x.label)}</b></span><span class="btn sm">${x.act}</span></a>`).join('')}</div>` : ''}
    ${was.map(s => `<p class="note">${esc(s.stage)} completed on ${fmtDate(s.on)} without: ${esc(s.items.join(', ').toLowerCase())}.</p>`).join('')}</div>`;
}

/* ---------- new booking ----------
   Four short steps. Vehicles and clients are found by searching, so it works the
   same with a large fleet and hundreds of clients. */
const BODY_NAME = { hatch: 'Hatchback', sedan: 'Sedan', suv: 'SUV', van: 'Minibus' };
const WIZ = ['Rental dates', 'Select a vehicle', 'Select a client', 'Review and confirm'];
function recentClients(t) {
  const seen = new Map();
  t.rentals.slice().sort((a, b) => (b.createdAt + b.start).localeCompare(a.createdAt + a.start)).forEach(r => { if (!seen.has(r.customerId)) seen.set(r.customerId, 1); });
  const ids = [...seen.keys()];
  return [...t.customers.filter(c => !seen.has(c.id)).reverse(), ...ids.map(id => t.customers.find(c => c.id === id))].filter(Boolean);
}
const clientMatch = (c, q) => { const x = q.trim().toLowerCase(), d = x.replace(/[\s-]/g, ''); return c.name.toLowerCase().includes(x) || (d && [c.phone, c.idNumber || '', c.licence || ''].some(y => y.replace(/[\s-]/g, '').toLowerCase().includes(d))); };

function bookingModal({ vid, cid, from, to } = {}) {
  const t = T(), cars = fleet(t), DAYS = 3, given = !!from;
  if (!from) { // for a chosen vehicle, start on the first day it is available
    let d = 0; if (vid) while (d < 90 && clash(t, vid, iso(addDays(d)), iso(addDays(d + DAYS)))) d++;
    from = iso(addDays(d));
  }
  const next = vid && freeUntil(t, vid, from), usual = iso(addDays(DAYS, parse(from)));
  const b = { from, to: to || (next && next < usual ? next : usual), vid: vid || '', cid: cid || '', isNew: false, name: '', phone: '', idNumber: '', docs: {}, rate: null, deposit: null, q: '', cq: '', type: 'all' };
  let step = given ? (vid ? 2 : 1) : 0, form;
  const days = () => (b.from && b.to ? diffDays(b.from, b.to) : 0), isFree = v => !clash(t, v.id, b.from, b.to), car = () => veh(t, b.vid), client = () => t.customers.find(c => c.id === b.cid);
  const missing = () => b.isNew ? [...(b.idNumber.trim() ? [] : ['ID or passport number']), ...docsMissing({ docs: {} }, b.docs)] : docsMissing(client(), b.docs);

  const docSlots = have => `<div class="photo-grid two-up">${Object.entries(DOCS).map(([k, label]) => have[k] ? `<div class="pslot filled ok">${ic('check')}<span>${label}</span></div>` : `<label class="pslot ${b.docs[k] ? 'filled' : ''}"><input type="file" accept="image/*" data-wdoc="${k}">${ic('camera')}<span>${label}</span>${b.docs[k] ? `<img src="${b.docs[k]}" alt="">` : ''}</label>`).join('')}</div>`;
  const carRow = v => { const x = clash(t, v.id, b.from, b.to), n = x && nextFree(t, v.id, b.from, days());
    return `<button type="button" class="row pick ${b.vid === v.id ? 'sel' : ''} ${x ? 'taken' : ''}" ${x ? 'disabled' : `data-pick-car="${v.id}"`}>${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>${esc(v.plate)} · ${BODY_NAME[v.body] || 'Vehicle'}${x && n ? ` · available ${fmtShort(n)}` : ''}</small></span>${x ? chip('Unavailable', 'grey') : `<span class="end"><b>${money(v.rate * days())}</b><small>${money(v.rate)} per day</small></span>`}</button>`; };
  const carList = () => {
    const q = b.q.trim().toLowerCase(), hit = cars.filter(v => (b.type === 'all' || v.body === b.type) && `${vName(v)} ${v.plate} ${v.plate.replace(/[\s-]/g, '')}`.toLowerCase().includes(q));
    const free = hit.filter(isFree).sort((a, z) => a.rate - z.rate), taken = hit.filter(v => !isFree(v));
    return `${free.length ? `<p class="found-n">${plural(free.length, 'vehicle')} available</p><div class="list">${free.map(carRow).join('')}</div>` : empty('car', hit.length ? 'No matching vehicles are available for these dates.' : 'No vehicles match your search.')}
      ${taken.length ? `<details class="fold" ${free.length ? '' : 'open'}><summary>${ic('chev')}Unavailable (${taken.length})</summary><div class="list">${taken.map(carRow).join('')}</div></details>` : ''}`;
  };
  const clientList = () => {
    const q = b.cq.trim(), all = q ? t.customers.filter(c => clientMatch(c, q)).sort((x, y) => x.name.localeCompare(y.name)) : recentClients(t), show = all.slice(0, q ? 8 : 5);
    return `<p class="found-n">${q ? `${plural(all.length, 'client')} found` : 'Recent clients'}</p><div class="list">${show.map(c => `<button type="button" class="row pick" data-pick-client="${c.id}">${avatar(c.name)}<span class="grow"><b>${esc(c.name)}</b><small>${esc(c.phone)}${c.idNumber ? ` · ID ${esc(maskId(c.idNumber))}` : ''}</small></span>${c.flagged ? chip('Caution', 'red') : docsMissing(c).length ? chip('Documents required', 'amber') : ic('chev', 'go')}</button>`).join('')}</div>${all.length > show.length && q ? '<p class="note">Continue typing to narrow the results.</p>' : ''}
      ${q && !all.length ? `<button type="button" class="btn big" data-new-client>${ic('plus')}Add “${esc(q)}” as a new client</button>` : ''}`;
  };

  const views = [
    () => `<div class="asks">${askDates().map(([label, f, z]) => `<button type="button" class="ask ${b.from === f && b.to === z ? 'on' : ''}" data-dates="${f},${z}">${label}</button>`).join('')}</div>
      <div class="two">${input('start', 'Collection date', `type="date" min="${TODAY_ISO}" value="${b.from}" required`)}${input('end', 'Return date', `type="date" min="${TODAY_ISO}" value="${b.to}" required`)}</div><div id="w-days"></div>`,
    () => `${cars.length > 4 ? `<div class="search">${ic('search')}<input class="input" id="w-q" aria-label="Search vehicles" placeholder="Search by make, model or registration" value="${esc(b.q)}" autocomplete="off"></div>` : ''}
      ${new Set(cars.map(v => v.body)).size > 1 ? `<div class="types">${['all', ...new Set(cars.map(v => v.body))].map(x => `<button type="button" class="ask ${b.type === x ? 'on' : ''}" data-type-f="${x}">${x === 'all' ? 'All' : BODY_NAME[x]}</button>`).join('')}</div>` : ''}<div id="w-list">${carList()}</div>`,
    () => b.isNew ? `<div class="card-h"><h3>New client</h3><button type="button" class="link" data-find-client>Search existing clients</button></div>${input('nName', 'Full name', `value="${esc(b.name)}" required`)}<div class="two">${input('nPhone', 'Mobile number', `inputmode="tel" value="${esc(b.phone)}" required`)}${input('nId', 'ID or passport number', `value="${esc(b.idNumber)}"`)}</div>${field('Required documents', docSlots({}))}<label class="check"><input type="checkbox" name="consent" ${b.consent ? 'checked' : ''} required><span>The client consents to the processing of their personal information for this rental, in line with POPIA.</span></label>`
      : client() ? `<div class="chosen">${avatar(client().name, 'lg')}<span class="grow"><b>${esc(client().name)}</b><small>${esc(client().phone)} · ${plural(t.rentals.filter(r => r.customerId === b.cid).length, 'previous rental')}</small></span><button type="button" class="link" data-find-client>Change</button></div>${client().flagged ? `<div class="warn">${ic('alert')}<span><b>Caution:</b> ${esc(client().flagNote)}</span></div>` : ''}${field('Required documents', docSlots(client().docs))}`
      : `<div class="search">${ic('search')}<input class="input" id="w-cq" aria-label="Search clients" placeholder="Search by name, mobile or ID number" value="${esc(b.cq)}" autocomplete="off"></div><button type="button" class="row pick add" data-new-client><span class="ricon green">${ic('plus')}</span><span class="grow"><b>Add a new client</b></span></button><div id="w-clients">${clientList()}</div>`,
    () => { const v = car(), miss = missing(); return `<div class="chosen">${thumb(v)}<span class="grow"><b>${esc(vName(v))}</b><small>${esc(v.plate)}</small></span><button type="button" class="link" data-step="1">Edit</button></div>
      <dl class="kv"><dt>Client</dt><dd>${esc(b.isNew ? b.name : client().name)} <button type="button" class="link" data-step="2">Edit</button></dd><dt>Rental period</dt><dd>${fmtDay(b.from)} to ${fmtDay(b.to)} <button type="button" class="link" data-step="0">Edit</button></dd><dt>Documents</dt><dd>${miss.length ? `<span class="warn-t">${esc(miss.join(', '))} outstanding</span>` : '<span class="pos">Complete</span>'}</dd></dl>
      <div class="two">${input('rate', 'Daily rate (R)', `${NUM} value="${b.rate}" required`)}${input('deposit', 'Deposit (R)', `${NUM} value="${b.deposit}" required`)}</div><div class="total"><span id="w-calc"></span><b id="w-total"></b></div>`; },
  ];

  // keep what was typed before a step is redrawn
  const keep = () => { const f = form.elements; if (f.nName) { b.name = f.nName.value; b.phone = f.nPhone.value; b.idNumber = f.nId.value; b.consent = f.consent.checked; } if (f.rate) { b.rate = Number(f.rate.value); b.deposit = Number(f.deposit.value); } };
  const dateInfo = () => { const n = days(), k = n > 0 ? cars.filter(isFree).length : 0; $('#w-days').innerHTML = n > 0 ? `<div class="total"><span>${plural(n, 'day')}<br>${k} of ${plural(cars.length, 'vehicle')} available</span></div>` : '<p class="note">The return date must be after the collection date.</p>'; };
  const sums = () => { const n = days(); $('#w-calc').textContent = `${plural(n, 'day')} at ${money(Number(form.elements.rate.value))}, excluding deposit`; $('#w-total').textContent = money(n * Number(form.elements.rate.value)); };
  const show = (n, dir = 0) => {
    step = n; $('.modal-h h2', form).textContent = WIZ[n]; $('.modal-h p', form).textContent = `New booking, step ${n + 1} of ${WIZ.length}`;
    const body = $('.modal-b', form); body.innerHTML = `<div class="wiz-bar" aria-hidden="true">${WIZ.map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div><div class="wiz-view">${views[n]()}</div>`; body.scrollTop = 0;
    if (dir && !reduceMotion()) { const w = $('.wiz-view', form); w.style.setProperty('--dx', `${dir * 18}px`); w.classList.add('tab-in'); }
    $('[data-back]', form).hidden = n === 0;
    const pick = n === 1 || n === 2 && !b.isNew && !client(), btn = $('.modal-f [type=submit]', form);
    btn.textContent = n === 3 ? 'Confirm booking' : 'Continue'; btn.hidden = pick && !(n === 1 && b.vid && isFree(car()));
    if (n === 0) dateInfo();
    if (n === 3) sums();
    const s = $('#w-q, #w-cq', form); if (s && window.matchMedia('(hover: hover)').matches) s.focus();
  };

  openModal({
    title: WIZ[0], sub: ' ', submit: 'Continue', tall: true,
    onOpen(f) {
      form = f; form.noValidate = false;
      $('.modal-f', form).insertAdjacentHTML('afterbegin', `<button type="button" class="btn big" data-back>Back</button>`);
      show(step);
      form.addEventListener('click', e => {
        const el = e.target.closest('[data-back], [data-dates], [data-pick-car], [data-pick-client], [data-new-client], [data-find-client], [data-step], [data-type-f]'); if (!el) return;
        const d = el.dataset; keep();
        if ('back' in d) show(step - 1, -1);
        else if (d.dates) { [b.from, b.to] = d.dates.split(','); show(0); }
        else if (d.pickCar) { if (b.vid !== d.pickCar || b.rate == null) { b.vid = d.pickCar; b.rate = null; } show(2, 1); }
        else if (d.pickClient) { b.cid = d.pickClient; b.isNew = false; b.docs = {}; show(2, 1); }
        else if ('newClient' in d) { const q = b.cq.trim(); b.isNew = true; b.cid = ''; b.docs = {}; if (q && !b.name) { if (/\d{3}/.test(q)) b.phone = b.phone || q; else b.name = q.replace(/(^|\s)\S/g, x => x.toUpperCase()); } show(2, 1); }
        else if ('findClient' in d) { b.isNew = false; b.cid = ''; b.docs = {}; show(2, -1); }
        else if (d.step) show(Number(d.step), -1);
        else if (d.typeF) { b.type = d.typeF; show(1); }
      });
      form.addEventListener('input', e => {
        const x = e.target;
        if (x.id === 'w-q') { b.q = x.value; $('#w-list').innerHTML = carList(); }
        if (x.id === 'w-cq') { b.cq = x.value; $('#w-clients').innerHTML = clientList(); }
        if (x.name === 'start' && x.value) { const n = Math.max(1, days()); b.from = x.value; if (b.to <= b.from) { b.to = iso(addDays(n, parse(b.from))); form.elements.end.value = b.to; } dateInfo(); }
        if (x.name === 'end') { b.to = x.value; dateInfo(); }
        if (x.name === 'rate') sums();
      });
      form.addEventListener('change', async e => {
        const k = e.target.dataset.wdoc, file = e.target.files && e.target.files[0]; if (!k || !file) return;
        try { b.docs[k] = await compressImage(file, 900); keep(); show(2); } catch (err) { toast('This image could not be read. Please try another file.', 'error'); }
      });
    },
    onSubmit() {
      keep();
      if (step === 0) { if (days() <= 0) { toast('The return date must be after the collection date.', 'error'); return false; } if (b.vid && !isFree(car())) b.vid = ''; show(b.vid ? 2 : 1, 1); if (b.vid && b.cid) show(2, 1); return false; }
      if (step === 1) { show(2, 1); return false; }
      if (step === 2) {
        if (b.isNew ? !b.name.trim() || !b.phone.trim() : !client()) { toast(b.isNew ? 'Please enter the client’s full name and mobile number.' : 'Please select a client.', 'error'); return false; }
        if (!passOrAsk(form, 'docs', missing())) return false;
        if (b.rate == null) { b.rate = car().rate; b.deposit = car().deposit; }
        show(3, 1); return false;
      }
      if (!isFree(car())) { toast('This vehicle is no longer available for the selected dates.', 'error'); show(1, -1); return false; }
      const miss = missing(), c = b.isNew ? addCustomer(t, b.name, b.phone, b.idNumber, b.docs) : client();
      if (!b.isNew) Object.assign(c.docs, b.docs);
      const r = { id: uid('r'), vehicleId: b.vid, customerId: c.id, start: b.from, end: b.to, rate: b.rate, deposit: b.deposit, total: days() * b.rate, status: 'upcoming', odoOut: null, odoIn: null, fuelOut: null, fuelIn: null, payments: [], createdAt: TODAY_ISO };
      const k = { id: uid('k'), number: `${t.code}-${String(++t.contractSeq).padStart(4, '0')}`, rentalId: r.id, createdAt: nowTs(), status: 'draft', sentAt: null, signedAt: null, signerName: c.name, signature: null };
      recordSkipped(r, 'Booking', miss);
      r.contractId = k.id; t.rentals.push(r); t.contracts.push(k);
      commit(); toast('Booking confirmed'); go(`#/booking/${r.id}`);
    },
  });
}

function addCustomer(t, name, phone, idNumber, docs = {}) {
  const c = { id: uid('c'), name: name.trim(), phone: phone.trim(), email: '', idNumber: (idNumber || '').trim(), licence: '', address: '', since: TODAY_ISO, flagged: false, flagNote: '', notes: '', docs: { id: docs.id || false, licence: docs.licence || false } };
  t.customers.push(c); return c;
}
function customerModal() {
  const t = T(); let photos;
  openModal({
    title: 'Add client', submit: 'Save client',
    body: `${input('name', 'Full name', 'required')}${input('phone', 'Mobile number', 'required inputmode="tel"')}${input('idNumber', 'ID or passport number')}${input('licence', "Driver's licence number")}${input('address', 'Address')}
      ${field('Required documents', `<div class="photo-grid two-up">${photoSlot(DOCS.id, 'id')}${photoSlot(DOCS.licence, 'licence')}</div>`)}
      <label class="check"><input type="checkbox" required><span>The client consents to the processing of their personal information, in line with POPIA.</span></label>`,
    onOpen(form) { photos = bindPhotos(form); },
    onSubmit(d, form) {
      if (!d.name.trim() || !d.phone.trim()) { toast('Please enter a full name and mobile number.', 'error'); return false; }
      if (!passOrAsk(form, 'client', [...(d.idNumber.trim() ? [] : ['ID or passport number']), ...docsMissing({ docs: {} }, photos)], 'You can add these later on the client’s profile.')) return false;
      const c = addCustomer(t, d.name, d.phone, d.idNumber, photos); c.licence = d.licence.trim(); c.address = d.address.trim(); commit(); toast('Client added'); go(`#/customer/${c.id}`);
    },
  });
}

function tripModal() {
  const t = T(), vs = fleet(t), now = new Date(), routes = ROUTES.slice(0, 4);
  openModal({
    title: 'Log a trip', submit: 'Save trip',
    body: `${field('Route', `<div class="routes">${routes.map((r, i) => `<label><input type="radio" name="route" value="${i}" ${i ? '' : 'checked'}><span>${esc(r[0])} → ${esc(r[1])}</span></label>`).join('')}<label><input type="radio" name="route" value="other"><span>Other route</span></label></div>`)}
      <div class="reveal" id="other" hidden>${input('from', 'From')}${input('to', 'To')}${input('km', 'Distance (km)', NUM)}</div>
      <div class="two">${input('amount', 'Fare (R)', `${NUM} value="${routes[0][3]}" required`)}${field('Passengers', `<div class="stepper"><button type="button" data-action="step" data-d="-1" aria-label="Fewer">−</button><input name="pax" type="number" min="1" max="60" value="1" required aria-label="Passengers"><button type="button" data-action="step" data-d="1" aria-label="More">+</button></div>`)}</div>
      ${field('Payment', choice('paid', [...METHODS, ['', 'Unpaid']], 'Cash'))}
      ${vs.length > 1 ? `<label class="field"><span class="label">Vehicle</span><select class="input" name="vehicleId">${vs.map(v => `<option value="${v.id}">${esc(vName(v))} · ${esc(v.plate)}</option>`).join('')}</select></label>` : `<input type="hidden" name="vehicleId" value="${vs[0].id}">`}
      <details class="fold"><summary>${ic('chev')}Change date and time</summary><div class="two">${input('date', 'Date', `type="date" value="${TODAY_ISO}"`)}${input('time', 'Time', `type="time" value="${pad(now.getHours())}:${pad(now.getMinutes())}"`)}</div></details>`,
    onOpen(form) {
      const f = form.elements;
      $$('input[name=route]', form).forEach(x => x.addEventListener('change', () => { const other = f.route.value === 'other'; $('#other').hidden = !other; f.from.required = f.to.required = other; f.amount.value = other ? '' : routes[f.route.value][3]; if (other) f.from.focus(); }));
    },
    onSubmit(d) {
      const r = d.route === 'other' ? [d.from.trim(), d.to.trim(), Number(d.km) || 0] : routes[d.route];
      if (!r[0] || !r[1]) { toast('Please enter the start and end of the trip.', 'error'); return false; }
      t.trips.push({ id: uid('t'), vehicleId: d.vehicleId, date: d.date || TODAY_ISO, time: d.time || '12:00', from: r[0], to: r[1], km: r[2], amount: Number(d.amount), pax: Number(d.pax), client: 'Walk-in', paid: !!d.paid, method: d.paid });
      veh(t, d.vehicleId).odometer += r[2] * 2;
      commit(); toast('Trip recorded'); render();
    },
  });
}

function expenseModal() {
  const t = T(), vs = fleet(t), on = ui.rVeh;
  openModal({
    title: 'Add expense', submit: 'Save expense',
    body: `${field('Category', choice('category', ['Fuel', 'Service', 'Repairs', 'Tyres', 'Cleaning', 'Other'].map(x => [x, x]), 'Fuel'), 'wrap')}
      ${input('amount', 'Amount (R)', 'type="number" min="1" inputmode="numeric" required')}
      <label class="field"><span class="label">Vehicle</span><select class="input" name="vehicleId">${vs.map(v => `<option value="${v.id}" ${v.id === on ? 'selected' : ''}>${esc(vName(v))}</option>`).join('')}</select></label>${input('date', 'Date', `type="date" value="${TODAY_ISO}" max="${TODAY_ISO}" required`)}`,
    onSubmit(d) {
      t.expenses.push({ id: uid('e'), vehicleId: d.vehicleId, date: d.date, category: d.category, amount: Number(d.amount), note: d.category });
      if (lastMonths(6).includes(monthKey(d.date))) ui.rMonth = monthKey(d.date);
      commit(); toast('Expense recorded'); render();
    },
  });
}

function carModal() {
  const t = T(), shuttle = mode() === 'shuttle'; let photos;
  openModal({
    title: 'Add vehicle', submit: 'Add vehicle',
    body: `${field('Photo (optional)', `<div class="photo-grid one-up">${photoSlot('Upload photo', 'car')}</div>`)}
      <div class="two">${input('make', 'Make', 'placeholder="Toyota" required')}${input('model', 'Model', `placeholder="${shuttle ? 'Quantum' : 'Corolla'}" required`)}
      ${input('plate', 'Registration', 'style="text-transform:uppercase" required')}${input('odometer', 'Odometer (km)', `${NUM} required`)}
      ${shuttle ? '' : `<label class="field"><span class="label">Vehicle type</span><select class="input" name="body">${['hatch', 'sedan', 'suv', 'van'].map(x => `<option value="${x}">${BODY_NAME[x]}</option>`).join('')}</select></label>`}${shuttle ? input('seats', 'Seats', `${NUM} value="14" required`) : input('rate', 'Daily rate (R)', `${NUM} value="400" required`)}${input('licenceExpiry', 'Licence disc expiry', `type="date" value="${iso(addDays(365))}" required`)}</div>`,
    onOpen(form) { photos = bindPhotos(form); },
    onSubmit(d) {
      const v = { id: uid('v'), make: d.make.trim(), model: d.model.trim(), year: '', colour: '', colourHex: COLOURS.Silver, plate: d.plate.trim().toUpperCase(), photo: photos.car || '', body: shuttle ? 'van' : d.body, type: mode(), rate: Number(d.rate) || 0, deposit: shuttle ? 0 : 2500,
        odometer: Number(d.odometer), lastServiceOdo: Number(d.odometer), licenceExpiry: d.licenceExpiry, insurance: 0, location: t.city, seats: Number(d.seats) || 5, vin: '' };
      t.vehicles.push(v); commit(); toast(`${vName(v)} added`); go(`#/car/${v.id}`);
    },
  });
}

/* Car photos are from Wikimedia Commons. These licences require the credit. */
const CREDITS = [
  { car: "Toyota Corolla Quest", author: "Ethan Llamas", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2016_Toyota_Corolla_Altis_2.0_V_in_White_Pearl_Crystal_Shine,_front_right.jpg" },
  { car: "Volkswagen Polo Vivo", author: "OSX", licence: "Public domain", url: "", page: "https://commons.wikimedia.org/wiki/File:2010-2011_Volkswagen_Polo_(6R)_77TSI_Comfortline_5-door_hatchback_(2011-11-18)_01.jpg" },
  { car: "Suzuki Swift", author: "Vauxford", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2018_Suzuki_Swift_SZ5_Boosterjet_SHVS_1.0_Front.jpg" },
  { car: "Toyota Fortuner", author: "オーバードライブ83", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2021_Toyota_Fortuner_2.4_VRZ_4x2_GUN165R_(20220215).jpg" },
  { car: "Hyundai Grand i10", author: "RL GNZLZ", licence: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0", page: "https://commons.wikimedia.org/wiki/File:Hyundai_Grand_i10_1.2_Plus_2022.jpg" },
  { car: "Toyota Quantum", author: "Manoj Prasad", licence: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0", page: "https://commons.wikimedia.org/wiki/File:2014_Toyota_HiAce_Window_Van_(19725566842).jpg" },
  { car: "Toyota Corolla Cross", author: "Celica21gtfour", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:CorollaCrossZSG10Graphite4X7FL.jpg" },
];

/* ==========================================================================
   ACTIONS (event delegation)
   ========================================================================== */
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
const ACTIONS = {
  'login': el => { state.session = { tenant: el.dataset.tenant, mode: el.dataset.v }; ui.rVeh = 'all'; ui.custQ = ''; ui.av = { from: TODAY_ISO, to: iso(addDays(3)) }; ui.h = { ...NO_FILTER }; save(); go('#/home'); },
  'mode': el => { if (el.dataset.v === mode()) return; state.session.mode = el.dataset.v; ui.rVeh = 'all'; ui.h = { ...NO_FILTER }; save(); go('#/home'); },
  'logout': () => { state.session = null; save(); go('#/'); },
  'pop': el => { const m = $('#' + el.dataset.pop), open = !m.classList.contains('open'); $$('.menu.open').forEach(x => x.classList.remove('open')); m.classList.toggle('open', open); },
  'toggle-theme': () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; try { localStorage.setItem('fleethub-theme', d); } catch (e) { /* ignore */ } render(); },
  'reset-demo': () => openModal({ title: 'Reset demo data?', sub: 'All changes will be removed and the original sample data restored.', submit: 'Reset data', danger: true, onSubmit() { const s = state.session; state = seedData(); state.session = s; save(); toast('Demo data reset'); go('#/home'); } }),
  'credits': () => openModal({ title: 'Photo credits', sub: 'Source images: Wikimedia Commons. Backgrounds and number plates have been removed. Images show similar models.', body: `<div class="list">${CREDITS.map(c => `<div class="row"><span class="grow"><b>${esc(c.car)}</b><small>${esc(c.author)} · ${c.url ? `<a href="${c.url}" target="_blank" rel="noopener">${c.licence}</a>` : c.licence} · <a href="${c.page}" target="_blank" rel="noopener">Original</a></small></span></div>`).join('')}</div>` }),
  'close-modal': () => closeModal(),
  'open-booking': el => { closeModal(); go(`#/booking/${el.dataset.rid}`); },
  'new-booking': el => bookingModal({ vid: el.dataset.vid, cid: el.dataset.cid, from: el.dataset.from, to: el.dataset.to }),
  'ask': el => { const { from, to } = el.dataset; if ($('#av-from')) setAsk(from, to); else { ui.av = { from, to }; go('#/bookings'); } },
  'plan-go': el => { const p = $('#plan-out .plan'); p.scrollBy({ left: Number(el.dataset.d) * 7 * $('.p-cell', p).offsetWidth, behavior: reduceMotion() ? 'auto' : 'smooth' }); },
  'quote': () => {
    const t = T(), { from, to } = ui.av, days = diffDays(from, to), free = fleet(t).filter(v => !clash(t, v.id, from, to));
    const text = `Good day. The following vehicles are available from ${fmtDay(from)} to ${fmtDay(to)} (${plural(days, 'day')}):\n\n${free.map(v => `${vName(v)}: ${money(v.rate * days)} + ${money(v.deposit)} refundable deposit`).join('\n')}\n\nPlease let us know which vehicle you would like to reserve.\n\nKind regards\n${t.owner}\n${t.name}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  },
  'extend': el => extendModal(el.dataset.rid),
  'block': el => blockModal(el.dataset.vid),
  'unblock': el => unblockModal(el.dataset.id),
  'pick-move': el => pickMove(el.dataset.type),
  'move': el => moveModal(el.dataset),
  'new-customer': () => customerModal(),
  'new-trip': () => tripModal(),
  'new-expense': () => expenseModal(),
  'new-car': () => carModal(),
  'step': el => { const i = $('input', el.parentElement); i.value = Math.min(60, Math.max(1, (Number(i.value) || 1) + Number(el.dataset.d))); },
  'paid': el => markPaidModal(el.dataset.id),
  'pay': el => payModal(el.dataset.rid),
  'refund': el => refundModal(el.dataset.rid),
  'doc': el => { const c = T().customers.find(x => x.id === el.dataset.cid), kind = el.dataset.kind; openModal({ title: DOCS[kind], sub: esc(c.name), body: `<img class="full-pic" src="${docPic(c, kind)}" alt="${esc(DOCS[kind])}">` }); },
  'c-all': () => { ui.custAll = true; $('#cust-list').innerHTML = customerRows(T()); },
  'h-client': el => { ui.h = { ...NO_FILTER, q: cust(T(), el.dataset.cid).name }; ui.keepSearch = true; go('#/history'); },
  'h-clear': () => { ui.h = { ...NO_FILTER }; render(); },
  'h-all': () => { ui.h.all = true; $('#h-out').innerHTML = historyResults(T()); },
  'h-car': el => { ui.h = { ...NO_FILTER, car: el.dataset.vid }; ui.keepSearch = true; go('#/history'); },
  'owed': () => { ui.h = { ...NO_FILTER, pay: 'owed' }; ui.keepSearch = true; go('#/history'); },
  'h-csv': () => {
    const t = T(), rows = [['Client', 'Phone', 'ID number', 'Vehicle', 'Registration', 'From', 'To', 'Distance (km)', 'Rental', 'Paid', 'Outstanding', 'Payment method', 'Agreement']];
    historyFind(t).forEach(r => { const c = cust(t, r.customerId), v = veh(t, r.vehicleId); rows.push([c.name, c.phone, c.idNumber, vName(v), v.plate, r.start, r.end, r.odoIn == null ? '' : r.odoIn - r.odoOut, r.total, paidFor(r, 'rental'), rentalOwed(r), payMethods(r).join(' + '), contractOf(t, r).number]); });
    saveCsv(rows, `${t.code}-rental-history.csv`);
  },
  'month': el => { const ms = lastMonths(6); ui.rMonth = ms[ms.indexOf(ui.rMonth) + Number(el.dataset.d)] || ui.rMonth; render(); },
  'r-car': el => { ui.rVeh = el.dataset.vid; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  'toggle-flag': el => {
    const c = T().customers.find(x => x.id === el.dataset.id);
    if (c.flagged) { c.flagged = false; c.flagNote = ''; commit(); toast('Caution note removed'); render(); return; }
    openModal({ title: 'Add caution note', sub: `Shown whenever a booking is made for ${esc(c.name)}.`, submit: 'Save note', body: '<label class="field"><span class="label">Reason</span><textarea class="input" name="note" rows="3" required placeholder="For example, unpaid traffic fines"></textarea></label>', onSubmit(d) { c.flagged = true; c.flagNote = d.note.trim(); commit(); toast('Caution note saved'); render(); } });
  },
  'problem': el => { const i = T().issues.find(x => x.id === el.dataset.id), open = i.status !== 'resolved'; i.status = open ? 'resolved' : 'open'; i.resolvedAt = open ? TODAY_ISO : null; commit(); toast(open ? 'Issue resolved' : 'Issue reopened'); render(); },
  'photo': el => { const ins = T().inspections.find(x => x.id === el.dataset.iid), p = ins.photos[Number(el.dataset.n)]; openModal({ title: esc(p.label), sub: fmtDate(ins.date), body: `<img class="full-pic" src="${p.src}" alt="${esc(p.label)}">` }); },
  'k-send': el => {
    const t = T(), k = t.contracts.find(x => x.id === el.dataset.id), r = bookingOf(t, k.rentalId), c = cust(t, r.customerId);
    window.open(waLink(c, `Hi ${c.name.split(' ')[0]}, please find your rental agreement for the ${vName(veh(t, r.vehicleId))} (${fmtShort(r.start)} to ${fmtShort(r.end)}) from ${t.name}. Please review and sign it here: ${signLink(t, k)}`), '_blank', 'noopener');
    markSent(k);
  },
  'k-copy': async el => {
    const t = T(), k = t.contracts.find(x => x.id === el.dataset.id), link = signLink(t, k);
    try { await navigator.clipboard.writeText(link); toast('Signing link copied'); } catch (e) { openModal({ title: 'Signing link', body: `<input class="input" value="${esc(link)}" readonly>` }); }
    markSent(k);
  },
  'k-print': () => { document.body.classList.add('print-paper'); window.print(); setTimeout(() => document.body.classList.remove('print-paper'), 500); },
  'export-csv': () => {
    const t = T(), key = ui.rMonth, rows = [['Vehicle', 'Registration', 'Month', 'Income', 'Expenses', 'Profit', 'Km', 'Days rented', 'Trips']];
    fleet(t).filter(v => ui.rVeh === 'all' || v.id === ui.rVeh).forEach(v => { const m = metrics(t, v.id, key); rows.push([vName(v), v.plate, monthLabel(key, true), m.income, m.expenses, m.profit, m.km, m.daysRented, m.trips]); });
    saveCsv(rows, `${t.code}-${mode()}-report-${key}.csv`);
  },
  'sig-clear': () => window.__sigPad && window.__sigPad.clear(),
};
function saveCsv(rows, name) {
  // a leading = + - @ would run as a formula in Excel, so those cells are kept as text
  const cell = x => `"${(typeof x === 'string' ? x.replace(/^[=+\-@]/, "'$&") : String(x)).replace(/"/g, '""')}"`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('File downloaded');
}
function markSent(k) { if (k.status === 'draft') { k.status = 'sent'; k.sentAt = nowTs(); commit(); render(); } }

document.addEventListener('click', e => {
  if (!e.target.closest('.pop-wrap') || e.target.closest('.menu a, .menu button')) $$('.menu.open').forEach(x => x.classList.remove('open'));
  const link = e.target.closest('a[href]'); tapped = link && link.querySelector('.thumb-car img, .pic img, .thumb-car .nopic, .pic .nopic'); // the picture that grows into the next page
  // History in the nav always starts a new search. The Back link keeps the last one.
  if (e.target.closest('.main-nav a[href="#/history"], .card-h a[href="#/history"]')) { ui.h = { ...NO_FILTER }; if (location.hash === '#/history') render(); }
  const el = e.target.closest('[data-action]');
  if (el && ACTIONS[el.dataset.action]) { e.preventDefault(); ACTIONS[el.dataset.action](el); }
});
// "Add photo" on a client's ID copy or licence
document.addEventListener('change', async e => {
  const inp = e.target.closest('[data-doc]'); if (!inp || !inp.files[0]) return;
  const c = T().customers.find(x => x.id === inp.dataset.cid);
  try { c.docs[inp.dataset.doc] = await compressImage(inp.files[0], 900); commit(); toast('Document uploaded'); render(); } catch (err) { toast('This image could not be read. Please try another file.', 'error'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $$('.menu.open').forEach(x => x.classList.remove('open')); } });
window.addEventListener('hashchange', navigate);

/* ---------- toast ---------- */
function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.innerHTML = `${ic(type === 'error' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2800);
}

render();
