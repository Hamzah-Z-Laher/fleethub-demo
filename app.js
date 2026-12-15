'use strict';
/* ==========================================================================
   FleetHub — Fleet, rentals, inspections & contracts (proof of concept)
   Plain HTML/CSS/JS. All data is DUMMY data stored in this browser only
   (localStorage). In the real product this moves to a backend + database.
   ========================================================================== */

const APP_NAME = 'FleetHub';
const STORE_KEY = 'fleethub-demo-v1';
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

/* ==========================================================================
   DUMMY DATA
   ========================================================================== */
const COLOURS = { White: '#eef1f5', Silver: '#b9c1cc', Grey: '#7d8696', Black: '#2a2e35', Red: '#d9434b', Blue: '#3a6ad6', Navy: '#1f3a6e', Green: '#2f8f62', Orange: '#e07b2e', Gold: '#c9a24a' };

const SEED = {
  ismail: {
    id: 'ismail', code: 'ICH', name: "Ismail's Car Hire", owner: 'Ismail', city: 'Johannesburg', phone: '082 555 0142', seed: 4242,
    vehicles: [
      { make: 'Toyota', model: 'Corolla Quest', year: 2021, colour: 'White', plate: 'JK 42 PL GP', body: 'sedan', type: 'rental', rate: 450, deposit: 2500, odo: 68200, licDays: 19, sinceService: 9100, insurance: 1150, loc: 'Sandton City, Sandton' },
      { make: 'Volkswagen', model: 'Polo Vivo', year: 2022, colour: 'Silver', plate: 'HT 18 ZW GP', body: 'hatch', type: 'rental', rate: 420, deposit: 2500, odo: 41300, licDays: 133, sinceService: 7400, insurance: 1080, loc: 'Rosebank Mall, Rosebank' },
      { make: 'Suzuki', model: 'Swift', year: 2023, colour: 'Red', plate: 'LM 07 RX GP', body: 'hatch', type: 'rental', rate: 380, deposit: 2000, odo: 21900, licDays: 241, sinceService: 4200, insurance: 960, loc: 'Mall of Africa, Midrand' },
      { make: 'Toyota', model: 'Fortuner', year: 2020, colour: 'Black', plate: 'FV 55 KD GP', body: 'suv', type: 'rental', rate: 950, deposit: 5000, odo: 112400, licDays: 88, sinceService: 12800, insurance: 1890, loc: 'Fourways Mall, Fourways' },
      { make: 'Hyundai', model: 'Grand i10', year: 2022, colour: 'Blue', plate: 'KX 91 BN GP', body: 'hatch', type: 'rental', rate: 350, deposit: 2000, odo: 35800, licDays: 302, sinceService: 14550, insurance: 890, loc: 'OR Tambo Airport, Kempton Park' },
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
      ['Dent on driver door', 'Customer says it happened in a parking lot. Getting a panel beater quote.', 'high', 'open', 3800],
      ['Scratch on rear bumper', 'Not on the check-out photos. Customer agreed to pay from deposit.', 'medium', 'open', 1200],
      ['Windscreen chip, passenger side', 'Small stone chip. Repair before it spreads.', 'low', 'open', 450],
      ['Cigarette smell inside', 'Smoking is not allowed. R500 cleaning fee taken from deposit.', 'medium', 'resolved', 500],
      ['Returned with quarter tank', 'Contract says full tank. Fuel charged from deposit.', 'low', 'resolved', 650],
    ],
  },
  mohammed: {
    id: 'mohammed', code: 'MSR', name: "Mo's Shuttle & Rentals", owner: 'Mohammed', city: 'Durban', phone: '083 555 0198', seed: 7777,
    vehicles: [
      { make: 'Toyota', model: 'Quantum 2.5 D-4D', year: 2019, colour: 'White', plate: 'ND 482-117', body: 'van', type: 'shuttle', rate: 0, deposit: 0, odo: 196000, licDays: 74, sinceService: 11200, insurance: 1650, loc: 'King Shaka International Airport', seats: 14 },
      { make: 'Toyota', model: 'Corolla Cross', year: 2022, colour: 'Grey', plate: 'ND 905-336', body: 'suv', type: 'rental', rate: 650, deposit: 3500, odo: 47500, licDays: 160, sinceService: 6000, insurance: 1350, loc: 'Gateway Theatre of Shopping, Umhlanga' },
    ],
    customers: [
      ['Priya Naidoo', '083 664 2190', '45 Chartwell Dr, Umhlanga'],
      ['Sibusiso Zulu', '072 903 1147', '11 Florida Rd, Morningside'],
      ['Ruan Pretorius', '082 410 7765', '7 Ocean Way, Ballito'],
      ['Yusuf Moosa', '076 288 5013', '28 Grey St, Durban CBD'],
      ['Nandi Ngcobo', '061 745 3388', '16 Jan Hofmeyr Rd, Westville'],
    ],
    issues: [
      ['Kerbed front-left rim', 'Scuffed rim, not on check-out photos. Quote requested.', 'medium', 'open', 900],
      ['Sand all over the interior', 'Beach trip. Valet booked and charged to customer.', 'low', 'resolved', 350],
    ],
  },
};
const ROUTES = [
  ['King Shaka Airport', 'Umhlanga Rocks', 22, 450], ['Durban CBD', 'King Shaka Airport', 36, 600], ['Ballito', 'King Shaka Airport', 18, 400],
  ['King Shaka Airport', 'Westville', 48, 750], ['Durban CBD', 'Pietermaritzburg', 80, 1400], ['Umhlanga Rocks', 'uShaka Marine World', 20, 420],
  ['King Shaka Airport', 'Durban CBD', 36, 600], ['Umhlanga Rocks', 'King Shaka Airport', 22, 450],
];
const SHUTTLE_CLIENTS = ['Walk-in', 'Coastal Breeze Guesthouse', 'Ndlovu Logistics (account)', 'Private booking', 'Sea Point Lodge', 'Online airport transfer'];
const OUT_NOTES = ['No new damage. Spare wheel & jack present.', 'Clean inside and out, full tank.', 'Existing scuff on rear bumper noted (see photo).', 'All good. Customer walked around the car with us.', 'Tyres checked. Existing small chip on windscreen.'];
const IN_NOTES = ['Returned in good condition.', 'Returned slightly dirty, valet booked.', 'No new damage. Fuel topped up by customer.', 'Returned on time, all good.', 'Small stone chip on bonnet, within fair wear.'];

function buildTenant(cfg) {
  const r = rng(cfg.seed);
  const pick = a => a[Math.floor(r() * a.length)];
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  let n = 0;
  const id = p => `${p}${++n}`;
  const t = {
    id: cfg.id, code: cfg.code, name: cfg.name, owner: cfg.owner, city: cfg.city, phone: cfg.phone,
    vehicles: [], customers: [], rentals: [], inspections: [], contracts: [], issues: [], expenses: [], trips: [], activity: [], contractSeq: 0,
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
      id: id('v'), make: v.make, model: v.model, year: v.year, colour: v.colour, colourHex: COLOURS[v.colour], plate: v.plate, body: v.body,
      type: v.type, rate: v.rate, deposit: v.deposit, odometer: v.odo, licenceExpiry: iso(addDays(v.licDays)), insurance: v.insurance,
      location: v.loc, seats: v.seats || 5, vin: 'AHT' + Array.from({ length: 14 }, () => '0123456789ABCDEFGHJKLMNPRSTUVWXYZ'[between(0, 32)]).join(''),
      _since: v.sinceService, _maint: !!v.maintenance,
    });
  });

  const rentable = t.customers.filter(c => !c.flagged);
  for (const v of t.vehicles) {
    let odo = v.odometer - 14000 - between(0, 4000);
    if (v.type === 'rental') {
      let d = -178 + between(0, 6);
      while (d < 20) {
        const len = between(2, 9), s = d, e = d + len;
        if (v._maint && e > -4) break;
        const c = pick(rentable);
        const status = e <= 0 ? 'completed' : s <= 0 ? 'active' : 'upcoming';
        const kmDriven = len * between(70, 170);
        const created = Math.min(0, s - between(1, 5));
        const rent = {
          id: id('r'), vehicleId: v.id, customerId: c.id, start: iso(addDays(s)), end: iso(addDays(e)), rate: v.rate, deposit: v.deposit,
          status, odoOut: status === 'upcoming' ? null : odo, odoIn: null, fuelOut: 100, fuelIn: null, createdAt: iso(addDays(created)),
        };
        rent.total = len * v.rate;
        t.contractSeq++;
        const signed = status !== 'upcoming' || r() < 0.35;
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
          rent.odoIn = odo; rent.fuelIn = pick([100, 100, 87.5, 75, 62.5]);
          t.inspections.push({ id: id('i'), vehicleId: v.id, rentalId: rent.id, type: 'in', date: rent.end, time: `${pad(between(14, 18))}:${pad(between(0, 59))}`, odo, fuel: rent.fuelIn, photos: [], notes: pick(IN_NOTES), by: cfg.owner });
        }
        t.rentals.push(rent);
        d = e + between(0, 4);
        if (status === 'upcoming') break;
      }
    } else {
      for (let d = -178; d <= 0; d++) {
        const date = addDays(d);
        if (d % 7 === 0) t.inspections.push({ id: id('i'), vehicleId: v.id, rentalId: null, type: 'check', date: iso(date), time: '06:10', odo, fuel: pick([100, 87.5, 75]), photos: [], notes: pick(['Weekly check: tyres, oil, lights OK.', 'Weekly check: cleaned interior, all seatbelts OK.', 'Weekly check: coolant topped up.']), by: cfg.owner });
        if ((date.getDay() === 0 && r() < 0.6) || r() < 0.16) continue;
        const nTrips = d === 0 ? 1 : between(1, 3);
        const times = Array.from({ length: nTrips }, () => between(5, 19)).sort((a, b) => a - b);
        for (const h of times) {
          const rt = pick(ROUTES);
          const pax = between(1, 12);
          const tkm = rt[2] + between(-2, 5);
          t.trips.push({ id: id('t'), vehicleId: v.id, date: iso(date), time: `${pad(h)}:${pick(['00', '15', '30', '45'])}`, from: rt[0], to: rt[1], km: tkm, amount: rt[3] + (pax > 6 ? 200 : 0), pax, client: pick(SHUTTLE_CLIENTS), paid: r() > 0.08 });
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

  // issues are reported at the check-in (return) of a rental
  const returns = t.rentals.filter(x => x.status === 'completed').sort((a, b) => b.end.localeCompare(a.end));
  cfg.issues.forEach(([title, desc, priority, status, cost], n) => {
    const r = returns[n * 2 + (status === 'resolved' ? 6 : 0)] || returns[n];
    const ins = t.inspections.find(i => i.rentalId === r.id && i.type === 'in');
    if (ins) ins.notes = title + '. ' + ins.notes;
    t.issues.push({ id: id('x'), vehicleId: r.vehicleId, rentalId: r.id, customerId: r.customerId, inspectionId: ins ? ins.id : null, title, description: desc, priority, status, createdAt: r.end, cost, resolvedAt: status === 'resolved' ? iso(addDays(2, parse(r.end))) : null });
  });
  t.vehicles.forEach(v => { if (v._maint) v.location = cfg.vehicles.find(x => x.plate === v.plate).loc; delete v._maint; });
  return t;
}

function seedData() {
  return { version: 1, seededOn: TODAY_ISO, dirty: false, session: null, tenants: { ismail: buildTenant(SEED.ismail), mohammed: buildTenant(SEED.mohammed) } };
}

/* ---------- persistence ---------- */
function load() { try { const s = localStorage.getItem(STORE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }
function commit() { state.dirty = true; if (!save()) toast('Browser storage is full. Changes are kept for this session only.', 'error'); }

let state = load();
if (!state || state.version !== 1 || (!state.dirty && state.seededOn !== TODAY_ISO)) {
  const session = state && state.session;
  state = seedData();
  state.session = session || null;
  save();
}

try { document.documentElement.dataset.theme = localStorage.getItem('fleethub-theme') || 'light'; } catch (e) { document.documentElement.dataset.theme = 'light'; }

const MQ = window.matchMedia('(max-width: 760px)');
const isMobile = () => MQ.matches;

const ui = { iTab: 'open', vTab: 'overview', vTabFor: null, rTab: 'active', custQ: '', custF: 'all', kF: 'all', rVeh: 'all', rMonth: CUR_MONTH };

/* ---------- data accessors ---------- */
const T = () => state.tenants[state.session.tenant];
const veh = (t, id) => t.vehicles.find(v => v.id === id);
const cust = (t, id) => t.customers.find(c => c.id === id) || { name: 'Unknown', phone: '', id: '' };
const hasShuttle = t => t.vehicles.some(v => v.type === 'shuttle');
const activeRental = (t, vid) => t.rentals.find(r => r.vehicleId === vid && r.status === 'active');
const nextRental = (t, vid) => t.rentals.filter(r => r.vehicleId === vid && r.status === 'upcoming').sort((a, b) => a.start.localeCompare(b.start))[0];
const vName = v => v ? `${v.make} ${v.model}` : '';

function vStatus(t, v) {
  if (v.type === 'shuttle') return { key: 'shuttle', label: 'Shuttle duty', cls: 'violet' };
  const a = activeRental(t, v.id);
  if (a) return a.end < TODAY_ISO ? { key: 'overdue', label: 'Overdue', cls: 'red' } : { key: 'rented', label: 'Rented', cls: 'blue' };
  return { key: 'available', label: 'Available', cls: 'green' };
}
const K_STATUS = { draft: ['Draft', 'grey'], sent: ['Awaiting signature', 'amber'], signed: ['Signed', 'green'] };
const R_STATUS = { upcoming: ['Booked', 'violet'], active: ['On rent', 'blue'], completed: ['Completed', 'grey'] };
const P_CLS = { high: 'red', medium: 'amber', low: 'blue' };

/* ---------- Cartrack (dummy) ----------
   In the real build this comes from the Cartrack API. Here it is generated
   from the vehicle id so it stays the same between refreshes. */
const PLACES = {
  Johannesburg: [['Sandton City', 58, 32], ['Rosebank', 44, 46], ['Midrand, N1 North', 62, 14], ['Fourways', 30, 22], ['OR Tambo Airport', 84, 56], ['Soweto', 18, 74], ['Randburg', 34, 38], ['Melrose Arch', 52, 44]],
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
  const p = places[(idx * 3 + (busy ? TODAY.getDate() : 1)) % places.length]; // every car gets its own spot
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
  return `<div class="map ${big ? 'big' : ''}">${list.map(({ v, tr }) => `<a class="mpin ${tr.moving ? 'moving' : ''}" href="#/vehicle/${v.id}" data-tab-go="tracker" style="left:${tr.x}%;top:${tr.y}%"><span class="mdot"></span>${big ? `<span class="mlabel">${esc(v.plate)}</span>` : ''}</a>`).join('')}</div>`;
}

/* ---------- metrics (reports) ---------- */
function metrics(t, vid, key) {
  const vs = vid === 'all' ? t.vehicles : t.vehicles.filter(v => v.id === vid);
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

function logActivity(t, icon, cls, text, go) { t.activity.push({ ts: nowTs(), icon, cls, text, go }); }

/* ==========================================================================
   SHELL & ROUTER
   ========================================================================== */
const NAV = [
  ['dashboard', 'Dashboard', 'dashboard'], ['vehicles', 'Vehicles', 'car'], ['rentals', 'Rentals', 'file'], ['customers', 'Customers', 'users'],
  ['issues', 'Issues', 'alert'], ['trips', 'Shuttle trips', 'route'], ['map', 'Live map', 'pin'], ['reports', 'Reports', 'chart'],
];
const NEW_ITEMS = t => [
  ['new-rental', 'New rental', 'calendar'], ['new-inspection', 'Check-out / check-in', 'camera'],
  ['new-customer', 'Add customer', 'users'], ...(hasShuttle(t) ? [['new-trip', 'Log shuttle trip', 'route']] : []),
];

function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [page = 'dashboard', id = ''] = h.split('/');
  return { page: page || 'dashboard', id: decodeURIComponent(id) };
}

let lastRoute = null;
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el) {
  const target = Number(el.dataset.count) || 0, isMoney = el.hasAttribute('data-money'), dur = 700, t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3), v = Math.round(target * e);
    el.textContent = isMoney ? money(v) : num(v);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function render() {
  const { page, id } = route();
  document.body.classList.remove('print-paper');
  if (page === 'sign') return renderSign(id);
  if (!state.session || !state.tenants[state.session.tenant]) return renderLogin();
  const t = T();
  let p = PAGES[page] ? page : 'dashboard';
  if (p === 'trips' && !hasShuttle(t)) p = 'dashboard';
  const out = PAGES[p](t, id);
  const key = p + '/' + id;
  const navigated = key !== lastRoute;
  lastRoute = key;
  $('#app').innerHTML = shell(t, p, out);
  const pageEl = $('.page');
  if (navigated && !reduceMotion()) {
    pageEl.classList.add('enter');
    $$('.list', pageEl).forEach(l => $$(':scope > .row', l).slice(0, 14).forEach((r, i) => { r.style.setProperty('--i', i); r.classList.add('stagger'); }));
    $$('[data-count]', pageEl).forEach(countUp);
  } else if (ui.soft && !reduceMotion()) pageEl.classList.add('soft');
  ui.soft = false;
  bindShell(t);
  if (out.after) out.after();
}

function shell(t, page, out) {
  const navKey = { vehicle: 'vehicles', customer: 'customers', contract: 'rentals', contracts: 'rentals' }[page] || page;
  const awaiting = t.contracts.filter(k => k.status !== 'signed').length;
  const openI = t.issues.filter(i => i.status !== 'resolved').length;
  const nav = NAV.filter(n => n[0] !== 'trips' || hasShuttle(t)).map(([k, l, i]) =>
    `<a href="#/${k}" class="${navKey === k ? 'active' : ''}">${ic(i)}<span>${l}</span>${k === 'issues' && openI ? `<em class="badge">${openI}</em>` : ''}${k === 'rentals' && awaiting ? `<em class="badge">${awaiting}</em>` : ''}</a>`).join('');
  const inMore = ['issues', 'reports', 'trips', 'map'].includes(navKey);
  const bottom = [['dashboard', 'Home', 'home'], ['vehicles', 'Cars', 'car'], ['rentals', 'Rentals', 'file'], ['customers', 'Clients', 'users']]
    .map(([k, l, i]) => `<a href="#/${k}" class="${navKey === k ? 'active' : ''}">${ic(i)}<span>${l}</span>${k === 'rentals' && awaiting ? '<i class="dot-badge"></i>' : ''}</a>`).join('')
    + `<a href="#" data-action="open-sidebar" class="${inMore ? 'active' : ''}">${ic('menu')}<span>More</span>${openI ? '<i class="dot-badge"></i>' : ''}</a>`;
  return `<div class="layout">
    <div class="scrim" id="scrim" data-action="close-sidebar"></div>
    <aside class="sidebar glass" id="sidebar">
      <a class="brand" href="#/dashboard"><span class="brand-mark">${ic('car')}</span>${APP_NAME}<span class="tag">Demo</span></a>
      <div class="tenant">${avatar(t.owner)}<span class="grow"><b>${esc(t.name)}</b><small>${esc(t.city)} · ${t.vehicles.length} vehicles</small></span></div>
      <nav class="nav">${nav}</nav>
      <div class="side-foot">
        <button class="btn ghost sm" data-action="toggle-theme">${ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}${document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
        <button class="btn ghost sm" data-action="reset-demo">${ic('refresh')}Reset demo data</button>
        <button class="btn ghost sm" data-action="logout">${ic('logout')}Sign out</button>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
                <div class="page-title">
          ${out.back ? `<a class="back" href="${out.back}">${ic('back')}Back</a>` : ''}
          <h1>${esc(out.title)}</h1>${out.sub ? `<p>${esc(out.sub)}</p>` : ''}
        </div>
        <div class="top-actions">
          <div class="page-actions">${out.actions || ''}</div>
          <div class="new-wrap"><button class="btn primary" data-action="new-menu" aria-label="New">${ic('plus')}<span class="hide-m">New</span></button>
            <div class="menu glass" id="new-menu">${NEW_ITEMS(t).map(([a, l, i]) => `<button data-action="${a}">${ic(i)}${l}</button>`).join('')}</div></div>
        </div>
      </header>
      <section class="page">${out.html}</section>
    </main>
    <nav class="bottom-nav glass">${bottom}</nav>
  </div>`;
}

function bindShell(t) {
  const input = $('#gsearch'), box = $('#gs-results');
  if (!input) return;
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { box.classList.remove('open'); return; }
    const digits = q.replace(/\s/g, '');
    const vs = t.vehicles.filter(v => `${v.plate} ${v.make} ${v.model}`.toLowerCase().includes(q) || v.plate.replace(/[\s-]/g, '').toLowerCase().includes(digits)).slice(0, 4);
    const cs = t.customers.filter(c => c.name.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(digits) || c.idNumber.includes(digits) || c.email.includes(q)).slice(0, 5);
    const ks = t.contracts.filter(k => k.number.toLowerCase().includes(q)).slice(0, 4);
    let html = '';
    if (vs.length) html += `<div class="gs-group">Vehicles</div>` + vs.map(v => `<button class="gs-item" data-go="#/vehicle/${v.id}">${ic('car')}<span><b>${esc(vName(v))}</b><small>${esc(v.plate)}</small></span></button>`).join('');
    if (cs.length) html += `<div class="gs-group">Customers</div>` + cs.map(c => `<button class="gs-item" data-go="#/customer/${c.id}">${avatar(c.name)}<span><b>${esc(c.name)}</b><small>${esc(c.phone)} · ${maskId(c.idNumber)}</small></span></button>`).join('');
    if (ks.length) html += `<div class="gs-group">Contracts</div>` + ks.map(k => `<button class="gs-item" data-go="#/contract/${k.id}">${ic('file')}<span><b>${esc(k.number)}</b><small>${esc(k.signerName)}</small></span></button>`).join('');
    box.innerHTML = html || `<div class="empty small">No matches for “${esc(input.value)}”</div>`;
    box.classList.add('open');
  });
  input.addEventListener('blur', () => setTimeout(() => box.classList.remove('open'), 180));
  input.addEventListener('focus', () => { if (input.value.trim().length > 1) box.classList.add('open'); });
}

/* ==========================================================================
   PAGES
   ========================================================================== */
const PAGES = {};

function kpi(label, value, sub, icon, color) {
  return `<div class="kpi glass" style="--k:${color}"><div class="kpi-ic">${ic(icon)}</div><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
}
function vehicleRow(t, v, extra = '') {
  const st = vStatus(t, v);
  const a = activeRental(t, v.id), nx = nextRental(t, v.id);
  let s;
  if (st.key === 'maintenance') s = 'Booked in at workshop';
  else if (v.type === 'shuttle') s = `${metrics(t, v.id, CUR_MONTH).trips} trips this month · ${v.seats} seats`;
  else if (a) s = `${cust(t, a.customerId).name} · ${a.end < TODAY_ISO ? 'was due ' + rel(a.end) : 'returns ' + rel(a.end)}`;
  else if (nx) s = `Next: ${cust(t, nx.customerId).name}, ${rel(nx.start)}`;
  else s = 'Ready to rent';
  if (isMobile()) return `<div class="row" data-go="#/vehicle/${v.id}"><div class="thumb-car sm">${carSVG(v)}</div><div class="grow"><div class="t">${esc(vName(v))}</div><div class="s">${esc(s)}</div></div>${chip(st.label, st.cls)}</div>`;
  return `<div class="row" data-go="#/vehicle/${v.id}">
    <div class="thumb-car" style="--c:${v.colourHex}">${carSVG(v)}</div>
    <div class="grow"><div class="t">${esc(vName(v))} <span class="plate" style="margin-left:6px;font-size:10.5px">${esc(v.plate)}</span></div><div class="s">${esc(s)}</div></div>
    <div class="end hide-m">${chip(st.label, st.cls)}<div class="s">${fmtKm(v.odometer)}</div></div>${extra}
  </div>`;
}

PAGES.dashboard = t => {
  const m = metrics(t, 'all', CUR_MONTH);
  const prevKey = lastMonths(2)[0];
  const prev = metrics(t, 'all', prevKey);
  const rentalCars = t.vehicles.filter(v => v.type === 'rental');
  const active = t.rentals.filter(r => r.status === 'active');
  const openIssues = t.issues.filter(i => i.status !== 'resolved');
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const in7 = iso(addDays(7));

  const coming = [
    ...t.rentals.filter(r => r.status === 'upcoming' && r.start <= in7).map(r => ({ d: r.start, kind: 'Pickup', cls: 'violet', icon: 'key', r })),
    ...t.rentals.filter(r => r.status === 'active' && r.end <= in7).map(r => ({ d: r.end, kind: r.end < TODAY_ISO ? 'Overdue' : 'Return', cls: r.end < TODAY_ISO ? 'red' : 'blue', icon: 'flag', r })),
  ].sort((a, b) => a.d.localeCompare(b.d));

  const alerts = [];
  t.vehicles.forEach(v => {
    const dl = diffDays(TODAY_ISO, v.licenceExpiry);
    if (dl <= 45) alerts.push({ cls: dl <= 21 ? 'red' : 'amber', icon: 'id', t: `Licence disc · ${vName(v)}`, s: `Expires ${rel(v.licenceExpiry)} (${fmtDate(v.licenceExpiry)})`, go: `#/vehicle/${v.id}` });
    const ns = v.lastServiceOdo + SERVICE_INTERVAL - v.odometer;
    if (ns <= 1500) alerts.push({ cls: ns <= 500 ? 'red' : 'amber', icon: 'wrench', t: `Service due · ${vName(v)}`, s: ns <= 0 ? `Overdue by ${fmtKm(-ns)}` : `In ${fmtKm(ns)}`, go: `#/vehicle/${v.id}` });
  });
  t.vehicles.forEach(v => { tracker(t, v).events.filter(e => e.cls !== 'green' && e.icon !== 'alert').forEach(e => alerts.push({ cls: e.cls, icon: e.icon, t: `${e.t} · ${vName(v)}`, s: `Cartrack · ${e.when}`, go: `#/vehicle/${v.id}`, tab: 'tracker' })); });
  t.contracts.filter(k => k.status !== 'signed').forEach(k => {
    const r = t.rentals.find(x => x.id === k.rentalId);
    if (r && r.start <= in7) alerts.push({ cls: 'amber', icon: 'pen', t: `Unsigned contract · ${k.number}`, s: `${k.signerName}, pickup ${rel(r.start)}`, go: `#/contract/${k.id}` });
  });

  if (isMobile()) {
    const shuttle = hasShuttle(t);
    const today = coming.filter(e => e.d <= iso(addDays(2)));
    return {
      title: `${greet}, ${t.owner}`, sub: fmtDate(TODAY_ISO),
      html: `
      <div class="quick">
        <button class="qa" data-action="new-inspection" data-type="out">${ic('key')}<span>Check out</span></button>
        <button class="qa" data-action="new-inspection" data-type="in">${ic('flag')}<span>Check in</span></button>
        <button class="qa" data-action="${shuttle ? 'new-trip' : 'new-rental'}">${ic(shuttle ? 'route' : 'calendar')}<span>${shuttle ? 'Log trip' : 'New rental'}</span></button>
      </div>
      <div class="glass card mt summary-strip">
        <div><span>Income this month</span><b data-count="${Math.round(m.income)}" data-money>${money(m.income)}</b></div>
        <div><span>Cars out</span><b>${active.length}/${rentalCars.length}</b></div>
      </div>
      ${alerts.length ? `<details class="glass card mt attn"><summary>${ic('bell')}<span class="grow"><b>${alerts.length} thing${alerts.length > 1 ? 's' : ''} need${alerts.length > 1 ? '' : 's'} attention</b></span>${ic('chev', 'sm')}</summary>
        <div class="list" style="margin-top:8px">${alerts.map(a => `<div class="row" data-go="${a.go}"${a.tab ? ` data-tab-go="${a.tab}"` : ''}><div class="grow"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></div></div>`).join('')}</div></details>` : ''}
      <h2 class="sec">Next 2 days</h2>
      <div class="glass card flush"><div class="list">${today.length ? today.map(e => { const v = veh(t, e.r.vehicleId), c = cust(t, e.r.customerId);
        return `<div class="row" data-action="new-inspection" data-rid="${e.r.id}" data-type="${e.kind === 'Pickup' ? 'out' : 'in'}"><div class="ricon ${e.cls}">${ic(e.icon)}</div><div class="grow"><div class="t">${esc(e.kind)}: ${esc(c.name)}</div><div class="s">${esc(vName(v))} · ${rel(e.d)}</div></div>${ic('chev', 'sm faint')}</div>`; }).join('') : `<div class="empty">Nothing in the next 2 days</div>`}</div></div>
      <h2 class="sec">Your cars</h2>
      <div class="glass card flush"><div class="list">${t.vehicles.map(v => vehicleRow(t, v, ic('chev', 'sm faint'))).join('')}</div></div>`,
    };
  }

  const html = `
  <div class="grid kpis three">
    ${kpi(`Income · ${MONTHS_LONG[TODAY.getMonth()]}`, `<span data-count="${Math.round(m.income)}" data-money>${money(m.income)}</span>`, `${money(prev.income)} in ${monthLabel(prevKey)}${m.trips ? ` · ${m.trips} shuttle trips` : ''}`, 'wallet', 'var(--accent)')}
    ${kpi('Cars on rent', `${active.length}<span class="faint" style="font-size:18px"> / ${rentalCars.length}</span>`, `${rentalCars.length - active.length} rental cars at base or in workshop`, 'car', 'var(--blue)')}
    ${kpi('Open issues', openIssues.length, 'reported on car returns', 'alert', 'var(--red)')}
  </div>
  <div class="grid two-col mt">
    <div class="stack">
      <div class="glass card">
        <div class="card-h"><h3>${ic('car')}Fleet status</h3><a class="btn sm ghost" href="#/vehicles">All vehicles ${ic('chev')}</a></div>
        <div class="list">${t.vehicles.map(v => vehicleRow(t, v)).join('')}</div>
      </div>
      <div class="glass card">
        <div class="card-h"><h3>${ic('calendar')}Coming up · next 7 days</h3><a class="btn sm ghost" href="#/rentals">Rentals ${ic('chev')}</a></div>
        <div class="list">${coming.length ? coming.map(e => {
          const v = veh(t, e.r.vehicleId), c = cust(t, e.r.customerId);
          const btn = e.kind === 'Pickup' ? `<button class="btn sm" data-action="new-inspection" data-rid="${e.r.id}" data-type="out">${ic('key')}<span class="hide-m">Check out</span></button>` : `<button class="btn sm" data-action="new-inspection" data-rid="${e.r.id}" data-type="in">${ic('flag')}<span class="hide-m">Check in</span></button>`;
          return `<div class="row" data-go="#/customer/${c.id}"><div class="ricon ${e.cls}">${ic(e.icon)}</div><div class="grow"><div class="t">${esc(e.kind)} · ${esc(c.name)}</div><div class="s">${esc(vName(v))} · ${esc(v.plate)} · ${fmtShort(e.d)} (${rel(e.d)})</div></div>${btn}</div>`;
        }).join('') : `<div class="empty">${ic('calendar')}Nothing scheduled this week</div>`}</div>
      </div>
    </div>
    <div class="stack">
      <div class="glass card">
        <div class="card-h"><h3>${ic('bell')}Needs attention</h3>${chip(String(alerts.length), alerts.length ? 'amber' : 'green')}</div>
        <div class="list">${alerts.length ? alerts.slice(0, 6).map(a => `<div class="row" data-go="${a.go}"${a.tab ? ` data-tab-go="${a.tab}"` : ''}><div class="ricon ${a.cls}">${ic(a.icon)}</div><div class="grow"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></div></div>`).join('') : `<div class="empty">${ic('check')}All clear</div>`}</div>
      </div>
    </div>
  </div>`;
  return { title: `${greet}, ${t.owner}`, sub: `${t.name} · ${fmtDate(TODAY_ISO)}`, html };
};

/* ---------- vehicles ---------- */
PAGES.vehicles = t => isMobile() ? ({
  title: 'Cars', sub: `${t.vehicles.length} in your fleet`,
  html: `<div class="glass card flush"><div class="list">${t.vehicles.map(v => vehicleRow(t, v, ic('chev', 'sm faint'))).join('')}</div></div>`,
}) : ({
  title: 'Vehicles', sub: `${t.vehicles.length} vehicles in your fleet`,
  actions: `<button class="btn" data-action="new-vehicle">${ic('plus')}<span>Add vehicle</span></button>`,
  html: `<div class="grid vgrid">${t.vehicles.map(v => {
    const st = vStatus(t, v), m = metrics(t, v.id, CUR_MONTH), a = activeRental(t, v.id), nx = nextRental(t, v.id);
    const sub = st.key === 'maintenance' ? 'Booked in at workshop' : v.type === 'shuttle' ? `${v.seats}-seater · ${m.trips} trips this month` : a ? `${cust(t, a.customerId).name} · back ${rel(a.end)}` : nx ? `Next booking ${rel(nx.start)}` : 'Ready to rent';
    return `<article class="vcard glass" data-go="#/vehicle/${v.id}">
      <div class="vstage" style="--c:${v.colourHex}"><span class="plate">${esc(v.plate)}</span>${chip(st.label, st.cls)}${carSVG(v)}</div>
      <div class="vbody"><div class="vtitle"><b>${esc(vName(v))}</b><span class="muted">${v.year}</span></div><div class="muted small">${esc(sub)}</div>
        <div class="vstats"><div class="vstat"><span>Odometer</span><b>${num(v.odometer)}</b></div><div class="vstat"><span>${v.type === 'shuttle' ? 'Trips' : 'Per day'}</span><b>${v.type === 'shuttle' ? m.trips : money(v.rate)}</b></div><div class="vstat"><span>This month</span><b>${money(m.income)}</b></div></div>
      </div></article>`;
  }).join('')}
  <button class="vcard add glass" data-action="new-vehicle">${ic('plus')}<b>Add a vehicle</b><span class="muted small">Ready for when the fleet grows</span></button></div>`,
});

PAGES.vehicle = (t, id) => {
  const v = veh(t, id);
  if (!v) return notFound('Vehicle not found');
  if (ui.vTabFor !== id) { ui.vTab = 'overview'; ui.vTabFor = id; }
  const st = vStatus(t, v), m = metrics(t, v.id, CUR_MONTH);
  const nextSvc = v.lastServiceOdo + SERVICE_INTERVAL - v.odometer;
  const licN = diffDays(TODAY_ISO, v.licenceExpiry);
  const a = activeRental(t, v.id);
  const shuttle = v.type === 'shuttle';
  const tabs = [['overview', 'Info'], ['tracker', 'Tracker'], ['inspections', 'Photos'], [shuttle ? 'trips' : 'rentals', shuttle ? 'Trips' : 'History'], ['issues', 'Issues']];
  const insps = t.inspections.filter(i => i.vehicleId === v.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
  const issues = t.issues.filter(i => i.vehicleId === v.id);
  let body = '';

  if (ui.vTab === 'overview') {
        body = `<div class="grid half">
      <div class="glass card"><div class="card-h"><h3>${ic('file')}Vehicle details</h3></div>
        <dl class="kv">
          <dt>Make & model</dt><dd>${esc(vName(v))}</dd><dt>Year · colour</dt><dd>${v.year} · ${esc(v.colour)}</dd>
          <dt>Registration</dt><dd><span class="plate">${esc(v.plate)}</span></dd>
          <dt>Use</dt><dd>${shuttle ? `Shuttle · ${v.seats} seats` : 'Rental'}</dd>
          ${shuttle ? '' : `<dt>Daily rate</dt><dd>${money(v.rate)}</dd><dt>Deposit</dt><dd>${money(v.deposit)}</dd>`}
          <dt>Licence disc</dt><dd class="${licN <= 21 ? 'neg' : ''}">${fmtDate(v.licenceExpiry)} (${rel(v.licenceExpiry)})</dd>
          <dt>Last service</dt><dd>at ${fmtKm(v.lastServiceOdo)}</dd>
        </dl></div>
      <div class="stack">
        ${a ? `<div class="glass card"><div class="card-h"><h3>${ic('key')}Current rental</h3>${chip(a.end < TODAY_ISO ? 'Overdue' : 'On rent', a.end < TODAY_ISO ? 'red' : 'blue')}</div>
          <div class="row" data-go="#/customer/${a.customerId}" style="padding-left:0">${avatar(cust(t, a.customerId).name)}<div class="grow"><div class="t">${esc(cust(t, a.customerId).name)}</div><div class="s">${fmtShort(a.start)} → ${fmtShort(a.end)} · returns ${rel(a.end)}</div></div></div>
          <div class="flex" style="margin-top:10px"><button class="btn sm primary" data-action="new-inspection" data-rid="${a.id}" data-type="in">${ic('flag')}Check in</button><a class="btn sm" href="#/contract/${a.contractId}">${ic('file')}Contract</a></div></div>` : `<div class="glass card"><div class="card-h"><h3>${ic('camera')}Latest inspection</h3></div>${insps[0] ? inspectionCard(t, insps[0]) : `<div class="empty">No inspections yet</div>`}</div>`}
      </div>
    </div>`;
  } else if (ui.vTab === 'tracker') {
    const tr = tracker(t, v);
    body = `<div class="grid two-col">
      <div class="glass card"><div class="card-h"><h3>${ic('pin')}Live location</h3>${chip(tr.moving ? 'Moving' : 'Parked', tr.moving ? 'blue' : 'grey')}</div>
        ${trackerMap(t, [{ v, tr }])}
        <div class="tstats">
          <div><span>Where</span><b>${esc(tr.place)}</b></div>
          <div><span>Speed</span><b>${tr.speed} km/h</b></div>
          <div><span>Driven today</span><b>${fmtKm(tr.kmToday)}</b></div>
          <div><span>Odometer</span><b>${fmtKm(tr.odometer)}</b></div>
        </div>
        <p class="tiny" style="margin-top:10px">${ic('clock', 'sm')} Updated ${tr.updated} min ago · Ignition ${tr.ignition ? 'on' : 'off'} · Battery ${tr.battery} V · Demo data from Cartrack</p>
      </div>
      <div class="stack">
        <div class="glass card"><div class="card-h"><h3>${ic('bell')}Alerts</h3></div>
          <div class="list">${tr.events.map(e => `<div class="row"><div class="ricon ${e.cls}">${ic(e.icon)}</div><div class="grow"><div class="t">${esc(e.t)}</div><div class="s">${esc(e.s)} · ${esc(e.when)}</div></div></div>`).join('') || `<div class="empty">No alerts</div>`}</div></div>
        <div class="glass card"><div class="card-h"><h3>${ic('route')}Trips today</h3></div>
          <div class="list">${tr.trips.map(x => `<div class="row"><div class="grow"><div class="t">${esc(x.from)} → ${esc(x.to)}</div><div class="s">${x.start} · ${fmtKm(x.km)} · top speed ${x.max} km/h</div></div></div>`).join('') || `<div class="empty">No trips today</div>`}</div></div>
      </div>
    </div>`;
  } else if (ui.vTab === 'inspections') {
    body = `<div class="glass card"><div class="card-h"><h3>${ic('camera')}Inspections & photos</h3><div class="flex">
      ${shuttle ? '' : `<button class="btn sm" data-action="new-inspection" data-vid="${v.id}" data-type="out">${ic('key')}Check-out</button><button class="btn sm" data-action="new-inspection" data-vid="${v.id}" data-type="in">${ic('flag')}Check-in</button>`}
      ${shuttle ? `<button class="btn sm" data-action="new-inspection" data-vid="${v.id}" data-type="check">${ic('check')}Weekly check</button>` : ''}</div></div>
      ${insps.length ? insps.slice(0, 16).map(i => inspectionCard(t, i)).join('') : `<div class="empty">${ic('camera')}No inspections yet</div>`}</div>`;
  } else if (ui.vTab === 'rentals') {
    const rs = t.rentals.filter(r => r.vehicleId === v.id).sort((x, y) => y.start.localeCompare(x.start));
    body = `<div class="glass card"><div class="card-h"><h3>${ic('calendar')}Rental history</h3><button class="btn sm" data-action="new-rental" data-vid="${v.id}">${ic('plus')}New rental</button></div>${rentalTable(t, rs, false)}</div>`;
  } else if (ui.vTab === 'trips') {
    const ts = t.trips.filter(x => x.vehicleId === v.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).slice(0, 40);
    body = `<div class="glass card"><div class="card-h"><h3>${ic('route')}Recent trips</h3><button class="btn sm" data-action="new-trip">${ic('plus')}Log trip</button></div>${tripTable(ts)}</div>`;
  } else if (ui.vTab === 'issues') {
    body = issues.length ? `<div class="issue-grid">${issues.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(i => issueCard(t, i)).join('')}</div>` : `<div class="glass card"><div class="empty">${ic('check')}No issues reported on returns</div></div>`;
  }

  const html = `
  <div class="glass hero">
    <div class="hero-stage" style="--c:${v.colourHex}"><span class="plate">${esc(v.plate)}</span>${carSVG(v)}</div>
    <div class="hero-info">
      <div class="flex">${chip(st.label, st.cls)}${chip(shuttle ? 'Shuttle' : 'Rental', 'grey')}<span class="muted small">${esc(v.location)}</span></div>
      <div class="hero-stats">
        <div class="hstat"><span>Odometer</span><b>${fmtKm(v.odometer)}</b><small>last recorded</small></div>
        <div class="hstat"><span>Income · ${MONTHS[TODAY.getMonth()]}</span><b>${money(m.income)}</b><small>${shuttle ? m.trips + ' trips' : m.daysRented + ' days rented'}</small></div>
        <div class="hstat"><span>Next service</span><b class="${nextSvc <= 1000 ? 'neg' : ''}">${nextSvc <= 0 ? 'Overdue' : 'in ' + fmtKm(nextSvc)}</b><small>every ${fmtKm(SERVICE_INTERVAL)}</small></div>
        <div class="hstat"><span>Licence disc</span><b class="${licN <= 21 ? 'neg' : ''}">${licN} days</b><small>${fmtDate(v.licenceExpiry)}</small></div>
      </div>
      <div class="flex">
        ${shuttle ? `<button class="btn primary sm" data-action="new-trip">${ic('route')}Log trip</button><button class="btn sm" data-action="new-inspection" data-vid="${v.id}" data-type="check">${ic('camera')}Weekly check</button>`
      : a ? `<button class="btn primary sm" data-action="new-inspection" data-rid="${a.id}" data-type="in">${ic('flag')}Check in</button>` : `<button class="btn primary sm" data-action="new-rental" data-vid="${v.id}">${ic('calendar')}New rental</button><button class="btn sm" data-action="new-inspection" data-vid="${v.id}" data-type="out">${ic('key')}Check out</button>`}
      </div>
    </div>
  </div>
  <div class="mt"><div class="tabs">${tabs.map(([k, l]) => `<button class="${ui.vTab === k ? 'on' : ''}" data-action="vtab" data-tab="${k}">${l}</button>`).join('')}</div></div>
  <div class="mt">${body}</div>`;
  return { title: vName(v), sub: `${v.year} · ${v.colour} · ${v.plate}`, back: '#/vehicles', html };
};

const SLOTS = ['Front', 'Rear', 'Left side', 'Right side', 'Interior', 'Odometer'];
function inspectionCard(t, i) {
  const r = i.rentalId ? t.rentals.find(x => x.id === i.rentalId) : null;
  const c = r ? cust(t, r.customerId) : null;
  const photos = i.photos && i.photos.length
    ? i.photos.map((p, n) => `<button class="ph real" data-action="photo" data-iid="${i.id}" data-n="${n}"><img src="${p.src}" alt="${esc(p.label)}"><span>${esc(p.label)}</span></button>`).join('')
    : SLOTS.map((l, n) => `<div class="ph" style="--h:${(hue(i.id) + n * 38) % 360}">${ic(l === 'Odometer' ? 'gauge' : l === 'Interior' ? 'image' : 'camera')}<span>${l}</span></div>`).join('');
  const typeChip = i.type === 'out' ? chip('Check-out', 'blue') : i.type === 'in' ? chip('Check-in', 'green') : chip('Weekly check', 'violet');
  const fcls = i.fuel < 30 ? 'low' : i.fuel < 60 ? 'mid' : '';
  return `<div class="insp">
    <div class="insp-h">${typeChip}<b>${fmtDate(i.date)}</b><span class="muted small">${esc(i.time || '')}</span><span class="grow"></span>${c ? `<a class="small muted" href="#/customer/${c.id}">${esc(c.name)}</a>` : `<span class="small faint">by ${esc(i.by || '')}</span>`}</div>
    <div class="insp-meta"><span>${ic('gauge')}${fmtKm(i.odo)}</span><span>${ic('fuel')}<span class="fuel"><i class="${fcls}" style="width:${i.fuel}%"></i></span>${Math.round(i.fuel)}%</span><span>${ic('image')}${i.photos && i.photos.length ? i.photos.length + ' photos' : '6 photos'}</span></div>
    <div class="ph-row">${photos}</div>
    <p class="insp-notes">${esc(i.notes)}</p>
  </div>`;
}

/* ---------- rentals ---------- */
function rentalTable(t, rs, showCar = true) {
  if (!rs.length) return `<div class="empty">${ic('calendar')}No rentals here yet</div>`;
  if (isMobile()) return `<div class="list">${rs.map(r => {
    const v = veh(t, r.vehicleId), c = cust(t, r.customerId), k = t.contracts.find(x => x.id === r.contractId);
    const overdue = r.status === 'active' && r.end < TODAY_ISO;
    const st = k && k.status !== 'signed' ? chip('Not signed', 'amber') : overdue ? chip('Overdue', 'red') : chip(...R_STATUS[r.status]);
    return `<div class="row" data-go="#/contract/${r.contractId}">${avatar(c.name)}<div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${showCar ? esc(vName(v)) + ' · ' : ''}${fmtShort(r.start)} – ${fmtShort(r.end)}</div></div><div class="end">${st}<div class="s">${money(r.total)}</div></div></div>`;
  }).join('')}</div>`;
  return `<div class="table-wrap"><table class="table"><thead><tr>${showCar ? '<th>Vehicle</th>' : ''}<th>Customer</th><th>Dates</th><th>Status</th><th>Contract</th><th class="right">Total</th><th></th></tr></thead><tbody>
  ${rs.map(r => {
    const v = veh(t, r.vehicleId), c = cust(t, r.customerId), k = t.contracts.find(x => x.id === r.contractId);
    const days = diffDays(r.start, r.end);
    const overdue = r.status === 'active' && r.end < TODAY_ISO;
    const st = overdue ? chip(`Overdue ${diffDays(r.end, TODAY_ISO)}d`, 'red') : chip(...R_STATUS[r.status]);
    const act = r.status === 'upcoming' ? `<button class="btn sm" data-action="new-inspection" data-rid="${r.id}" data-type="out">${ic('key')}Check out</button>`
      : r.status === 'active' ? `<button class="btn sm" data-action="new-inspection" data-rid="${r.id}" data-type="in">${ic('flag')}Check in</button>` : '';
    return `<tr data-go="#/contract/${r.contractId}">
      ${showCar ? `<td><div class="cell-flex"><div class="thumb-car" style="--c:${v.colourHex};width:64px;height:38px">${carSVG(v)}</div><div><b>${esc(vName(v))}</b><div class="s">${esc(v.plate)}</div></div></div></td>` : ''}
      <td><div class="cell-flex">${avatar(c.name)}<div><b>${esc(c.name)}</b><div class="s">${esc(c.phone)}</div></div></div></td>
      <td class="nowrap">${fmtShort(r.start)} → ${fmtShort(r.end)}<div class="s faint small">${days} day${days === 1 ? '' : 's'} · ${r.status === 'upcoming' ? 'starts ' + rel(r.start) : r.status === 'active' ? 'returns ' + rel(r.end) : 'returned'}</div></td>
      <td>${st}</td><td>${k ? chip(...K_STATUS[k.status]) : '—'}</td>
      <td class="right nowrap"><b>${money(r.total)}</b><div class="s faint small">${money(r.rate)}/day</div></td>
      <td class="right">${act}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

PAGES.rentals = t => {
  const groups = {
    active: t.rentals.filter(r => r.status === 'active').sort((a, b) => a.end.localeCompare(b.end)),
    upcoming: t.rentals.filter(r => r.status === 'upcoming').sort((a, b) => a.start.localeCompare(b.start)),
    completed: t.rentals.filter(r => r.status === 'completed').sort((a, b) => b.end.localeCompare(a.end)),
  };
  groups.all = [...groups.active, ...groups.upcoming, ...groups.completed];
  const labels = { active: 'On rent', upcoming: 'Booked', completed: 'Completed' };
  return {
    title: 'Rentals', sub: `${groups.active.length} on rent · ${groups.upcoming.length} booked`,
    actions: `<button class="btn" data-action="new-rental">${ic('plus')}<span>New rental</span></button>`,
    html: `<div class="glass card"><div class="toolbar"><div class="tabs">${Object.keys(labels).map(k => `<button class="${ui.rTab === k ? 'on' : ''}" data-action="rtab" data-tab="${k}">${labels[k]} <em>${groups[k].length}</em></button>`).join('')}</div></div>
      ${rentalTable(t, groups[ui.rTab].slice(0, 60))}</div>`,
  };
};

/* ---------- customers ---------- */
function customerStats(t, c) {
  const rs = t.rentals.filter(r => r.customerId === c.id);
  return { rs, count: rs.length, spent: sum(rs.filter(r => r.status !== 'upcoming'), r => r.total), last: rs.map(r => r.start).sort().pop(), renting: rs.some(r => r.status === 'active') };
}
function customerRows(t) {
  const q = ui.custQ.trim().toLowerCase(), digits = q.replace(/[\s-]/g, '');
  let list = t.customers.filter(c => {
    if (ui.custF === 'flagged' && !c.flagged) return false;
    if (ui.custF === 'renting' && !customerStats(t, c).renting) return false;
    if (!q) return true;
    const plates = t.rentals.filter(r => r.customerId === c.id).map(r => veh(t, r.vehicleId)?.plate.replace(/[\s-]/g, '').toLowerCase()).join(' ');
    return c.name.toLowerCase().includes(q) || c.email.includes(q) || (digits && (c.phone.replace(/\s/g, '').includes(digits) || c.idNumber.includes(digits) || plates.includes(digits)));
  });
  list = list.sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return `<div class="empty">${ic('search')}No customers match your search</div>`;
  if (isMobile()) return `<div class="list">${list.map(c => {
    const s = customerStats(t, c);
    return `<div class="row" data-go="#/customer/${c.id}">${avatar(c.name)}<div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.phone)} · ${s.count} rental${s.count === 1 ? '' : 's'}</div></div>${c.flagged ? chip('Flagged', 'red') : s.renting ? chip('Renting', 'blue') : ''}${ic('chev', 'sm faint')}</div>`;
  }).join('')}</div>`;
  return `<div class="table-wrap"><table class="table"><thead><tr><th>Customer</th><th>Phone</th><th>ID number</th><th>Rentals</th><th>Total spent</th><th>Last rental</th><th>Status</th></tr></thead><tbody>
    ${list.map(c => {
      const s = customerStats(t, c);
      return `<tr data-go="#/customer/${c.id}"><td><div class="cell-flex">${avatar(c.name)}<div><b>${esc(c.name)}</b><div class="s">${esc(c.email)}</div></div></div></td>
      <td class="nowrap">${esc(c.phone)}</td><td class="mono small nowrap">${maskId(c.idNumber)}</td><td>${s.count}</td><td class="nowrap"><b>${money(s.spent)}</b></td>
      <td class="nowrap">${s.last ? fmtDate(s.last) : '—'}</td><td>${c.flagged ? chip('Flagged', 'red') : s.renting ? chip('Renting now', 'blue') : chip('Good standing', 'green')}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}
PAGES.customers = t => ({
  title: 'Customers', sub: `${t.customers.length} customers`,
  actions: `<button class="btn" data-action="new-customer">${ic('plus')}<span>Add customer</span></button>`,
  html: `<div class="glass card"><div class="toolbar">
      <div class="search">${ic('search')}<input id="cust-q" class="input" placeholder="Search by name, phone, ID number or plate…" value="${esc(ui.custQ)}" autocomplete="off"></div>
    </div><div id="cust-list">${customerRows(t)}</div></div>`,
  after() { $('#cust-q').addEventListener('input', e => { ui.custQ = e.target.value; $('#cust-list').innerHTML = customerRows(t); }); },
});

PAGES.customer = (t, id) => {
  const c = t.customers.find(x => x.id === id);
  if (!c) return notFound('Customer not found');
  const s = customerStats(t, c);
    const wa = c.demo ? `https://wa.me/?text=${encodeURIComponent(`Hi ${c.name.split(' ')[0]}, this is ${t.owner} from ${t.name}.`)}` : `https://wa.me/${intlPhone(c.phone)}?text=${encodeURIComponent(`Hi ${c.name.split(' ')[0]}, this is ${t.owner} from ${t.name}.`)}`;
  const doc = (label, ok) => `<div class="doc ${ok ? '' : 'missing'}">${ic(ok ? 'id' : 'upload')}<b>${label}</b>${ok ? chip('Uploaded', 'green') : chip('Missing', 'grey')}</div>`;
  const html = `
  <div class="glass card"><div class="flex" style="gap:18px;align-items:center">
    ${avatar(c.name, 'xl')}
    <div class="grow"><div class="flex"><h2 style="font-size:22px;letter-spacing:-.02em">${esc(c.name)}</h2>${c.flagged ? chip('Flagged', 'red') : s.renting ? chip('Renting now', 'blue') : chip('Good standing', 'green')}</div>
      <div class="muted">${esc(c.phone)} · ${s.count} rental${s.count === 1 ? '' : 's'} · ${money(s.spent)} spent</div></div>
    <div class="flex">
      <a class="btn wa sm" href="${wa}" target="_blank" rel="noopener">${ic('chat')}WhatsApp</a>
      <a class="btn sm" href="tel:${esc(c.phone.replace(/\s/g, ''))}">${ic('phone')}Call</a>
      <button class="btn sm primary" data-action="new-rental" data-cid="${c.id}" ${c.flagged ? 'title="Customer is flagged"' : ''}>${ic('calendar')}New rental</button>
      <button class="btn sm ${c.flagged ? '' : 'danger'}" data-action="toggle-flag" data-id="${c.id}">${ic('flag')}${c.flagged ? 'Remove flag' : 'Flag'}</button>
    </div></div>
    ${c.flagged ? `<div class="warn-box mt">${ic('alert')}<span><b>Flagged:</b> ${esc(c.flagNote || 'No reason given')}</span></div>` : ''}
  </div>
  <div class="grid two-col mt">
    <div class="glass card"><div class="card-h"><h3>${ic('calendar')}Rental history</h3></div>${rentalTable(t, s.rs.sort((a, b) => b.start.localeCompare(a.start)))}</div>
    <div class="stack">
      <div class="glass card"><div class="card-h"><h3>${ic('id')}Personal details</h3><span class="tiny">POPIA consent ✓</span></div>
        <dl class="kv"><dt>ID number</dt><dd class="mono">${esc(c.idNumber)}</dd><dt>Driver's licence</dt><dd class="mono">${esc(c.licence)}</dd><dt>Phone</dt><dd>${esc(c.phone)}</dd><dt>Email</dt><dd>${esc(c.email)}</dd><dt>Address</dt><dd>${esc(c.address)}</dd></dl></div>
      <div class="glass card"><div class="card-h"><h3>${ic('file')}Documents</h3></div><div class="docs">${doc('ID copy', c.docs.id)}${doc('Licence', c.docs.licence)}${doc('Proof of address', c.docs.address)}</div></div>
    </div>
  </div>`;
  return {
    title: c.name, sub: `Customer profile`, back: '#/customers', html,
  };
};

/* ---------- contracts ---------- */
PAGES.contracts = t => {
  const f = ui.kF;
  const list = t.contracts.filter(k => f === 'all' || (f === 'awaiting' ? k.status !== 'signed' : k.status === 'signed')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const awaiting = t.contracts.filter(k => k.status !== 'signed').length;
  return {
    title: 'Contracts', sub: `${awaiting} awaiting signature · ${t.contracts.length} total`,
    actions: `<button class="btn" data-action="new-rental">${ic('plus')}<span>New contract</span></button>`,
    html: `<div class="glass card"><div class="toolbar"><div class="tabs">${[['all', 'All'], ['awaiting', 'Awaiting signature'], ['signed', 'Signed']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-action="k-filter" data-f="${k}">${l}</button>`).join('')}</div></div>
    ${isMobile() ? `<div class="list">${list.slice(0, 60).map(k => { const r = t.rentals.find(x => x.id === k.rentalId), v = veh(t, r.vehicleId); return `<div class="row" data-go="#/contract/${k.id}">${avatar(k.signerName)}<div class="grow"><div class="t">${esc(k.signerName)}</div><div class="s">${esc(vName(v))} · ${fmtShort(r.start)}</div></div>${chip(k.status === 'signed' ? 'Signed' : 'Not signed', K_STATUS[k.status][1])}</div>`; }).join('')}</div></div>` : `
    <div class="table-wrap"><table class="table"><thead><tr><th>Contract</th><th>Customer</th><th>Vehicle</th><th>Period</th><th>Status</th><th>Signed</th></tr></thead><tbody>
    ${list.slice(0, 80).map(k => {
      const r = t.rentals.find(x => x.id === k.rentalId), v = veh(t, r.vehicleId);
      return `<tr data-go="#/contract/${k.id}"><td><div class="cell-flex"><div class="ricon violet">${ic('file')}</div><div><b class="mono">${esc(k.number)}</b><div class="s">Created ${fmtShort(k.createdAt)}</div></div></div></td>
      <td>${esc(k.signerName)}</td><td><b>${esc(vName(v))}</b><div class="s faint small">${esc(v.plate)}</div></td><td class="nowrap">${fmtShort(r.start)} → ${fmtShort(r.end)}</td><td>${chip(...K_STATUS[k.status])}</td><td class="nowrap muted">${k.signedAt ? fmtTs(k.signedAt) : '—'}</td></tr>`;
    }).join('') || `<tr><td colspan="6"><div class="empty">${ic('file')}No contracts</div></td></tr>`}
    </tbody></table></div></div>`}`,
  };
};

const TERMS = [
  'The renter must return the vehicle on the agreed date and time, with the same fuel level as at check-out.',
  'Only the renter named in this agreement may drive the vehicle, and must hold a valid driver’s licence at all times.',
  'The renter is responsible for all traffic fines, tolls and e-toll charges incurred during the rental period. An admin fee of R150 applies per fine.',
  'Smoking is not allowed in the vehicle. A cleaning fee of R500 applies if this is breached.',
  'The vehicle may not leave South Africa, be used off-road, or be used for ride-hailing without written permission.',
  'Any accident, damage or mechanical problem must be reported to the owner immediately. The renter is liable for damage not caused by fair wear and tear, up to the excess amount.',
  'Late returns are charged at the daily rate for each day or part of a day.',
  'The deposit is refunded within 7 days after a satisfactory check-in inspection, less any amounts owed.',
  'Check-out and check-in photos and odometer readings form part of this agreement.',
];
function contractDoc(t, k) {
  const r = t.rentals.find(x => x.id === k.rentalId), v = veh(t, r.vehicleId), c = cust(t, r.customerId);
  const days = diffDays(r.start, r.end);
  return `<div class="paper">
    <div class="paper-h"><div><div class="biz">${esc(t.name)}</div><small>${esc(t.city)} · ${esc(t.phone)}</small></div>
      <div style="text-align:right"><h2>Vehicle Rental Agreement</h2><small class="mono">No. ${esc(k.number)} · ${fmtDate(k.createdAt)}</small></div></div>
    <h3>Renter</h3>
    <div class="paper-grid"><div><span>Full name</span><b>${esc(c.name)}</b></div><div><span>ID number</span><b>${esc(c.idNumber)}</b></div>
      <div><span>Licence no.</span><b>${esc(c.licence)}</b></div><div><span>Phone</span><b>${esc(c.phone)}</b></div><div style="grid-column:1/-1"><span>Address</span><b>${esc(c.address)}</b></div></div>
    <h3>Vehicle</h3>
    <div class="paper-grid"><div><span>Vehicle</span><b>${esc(v.year + ' ' + vName(v))}</b></div><div><span>Registration</span><b>${esc(v.plate)}</b></div>
      <div><span>Colour</span><b>${esc(v.colour)}</b></div><div><span>Odometer out</span><b>${r.odoOut != null ? fmtKm(r.odoOut) : 'At check-out'}</b></div></div>
    <h3>Rental period & charges</h3>
    <div class="paper-grid"><div><span>From</span><b>${fmtDate(r.start)}</b></div><div><span>To</span><b>${fmtDate(r.end)}</b></div>
      <div><span>Daily rate</span><b>${money(r.rate)} × ${days} days</b></div><div><span>Rental total</span><b>${money(r.total)}</b></div>
      <div><span>Refundable deposit</span><b>${money(r.deposit)}</b></div><div><span>Amount due at pickup</span><b>${money(r.total + r.deposit)}</b></div></div>
    <h3>Terms & conditions</h3>
    <ol>${TERMS.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="sigs">
      <div><div class="sig-box">${k.status === 'signed' ? (k.signature ? `<img src="${k.signature}" alt="Signature">` : `<span class="sig-script">${esc(k.signerName)}</span>`) + '<span class="stamp">E-signed</span>' : '<span class="awaiting">Awaiting signature</span>'}</div>
        <div class="sig-label">Renter: ${esc(k.signerName)}${k.signedAt ? ' · ' + fmtTs(k.signedAt) : ''}</div></div>
      <div><div class="sig-box"><span class="sig-script">${esc(t.owner)}</span></div><div class="sig-label">For ${esc(t.name)}</div></div>
    </div>
    <div class="paper-foot">Signed electronically. Signature, time, device and IP address are recorded in the audit trail. Demo template only: have the final wording checked by a legal professional.</div>
  </div>`;
}
PAGES.contract = (t, id) => {
  const k = t.contracts.find(x => x.id === id);
  if (!k) return notFound('Contract not found');
  const r = t.rentals.find(x => x.id === k.rentalId), v = veh(t, r.vehicleId), c = cust(t, r.customerId);
  const html = `<div class="contract-layout">
    ${contractDoc(t, k)}
    <div class="stack contract-side">
      <div class="glass card"><div class="card-h"><h3>${ic('send')}Send for signature</h3>${chip(...K_STATUS[k.status])}</div>
        ${k.status === 'signed' ? `<div class="info-box">${ic('check')}<span>Signed by <b>${esc(k.signerName)}</b> on ${fmtTs(k.signedAt)}.</span></div>`
      : `<p class="muted small" style="margin-bottom:12px">The customer gets a link, reads the agreement on their phone and signs with their finger. No app or printing needed.</p>`}
        <div class="stack" style="gap:8px;margin-top:12px">
          ${k.status !== 'signed' ? `<button class="btn wa" data-action="k-send-wa" data-id="${k.id}">${ic('chat')}Send via WhatsApp</button>
          <button class="btn" data-action="k-copy" data-id="${k.id}">${ic('link')}Copy signing link</button>
          <button class="btn" data-action="k-open" data-id="${k.id}">${ic('eye')}Preview as customer</button>` : ''}
          <button class="btn" data-action="k-print">${ic('download')}Download PDF / print</button>
        </div></div>
      <div class="glass card"><div class="card-h"><h3>${ic('car')}Rental</h3>${chip(...R_STATUS[r.status])}</div>
        <div class="row" data-go="#/vehicle/${v.id}" style="padding-left:0"><div class="thumb-car" style="--c:${v.colourHex}">${carSVG(v)}</div><div class="grow"><div class="t">${esc(vName(v))}</div><div class="s">${esc(v.plate)}</div></div></div>
        <div class="row" data-go="#/customer/${c.id}" style="padding-left:0">${avatar(c.name)}<div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.phone)}</div></div></div>
        <div class="flex" style="margin-top:8px">${r.status === 'upcoming' ? `<button class="btn sm primary" data-action="new-inspection" data-rid="${r.id}" data-type="out">${ic('key')}Check out</button>` : r.status === 'active' ? `<button class="btn sm primary" data-action="new-inspection" data-rid="${r.id}" data-type="in">${ic('flag')}Check in</button>` : ''}</div>
      </div>
    </div></div>`;
  return { title: `Contract ${k.number}`, sub: `${c.name} · ${vName(v)}`, back: '#/rentals', html };
};
const signLink = (t, k) => `${location.href.split('#')[0]}#/sign/${t.id}.${k.id}`;

/* ---------- issues ---------- */
const SEV = { high: 'Serious', medium: 'Moderate', low: 'Minor' };
function issueCard(t, i) {
  const v = veh(t, i.vehicleId), c = i.customerId ? cust(t, i.customerId) : null;
  const act = i.status === 'open'
    ? `<button class="btn sm" data-action="issue-move" data-id="${i.id}" data-to="resolved">${ic('check')}Mark sorted</button>`
    : `<button class="btn sm ghost" data-action="issue-move" data-id="${i.id}" data-to="open">Reopen</button>`;
  return `<div class="issue">
    <div class="flex" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(i.title)}</b>${chip(SEV[i.priority] || i.priority, P_CLS[i.priority])}</div>
    <p style="margin-top:4px">${esc(i.description)}</p>
    ${i.photo ? `<img src="${i.photo}" alt="" style="width:100%;border-radius:10px;margin-top:10px;max-height:180px;object-fit:cover">` : ''}
    <div class="issue-meta">
      <a href="#/vehicle/${v.id}">${ic('car', 'sm')}${esc(vName(v))}</a>
      ${c ? `<a href="#/customer/${c.id}">${ic('users', 'sm')}${esc(c.name)}</a>` : ''}
      <span>${ic('flag', 'sm')}Returned ${fmtShort(i.createdAt)}</span>
      ${i.cost ? `<span>${ic('wallet', 'sm')}${money(i.cost)}</span>` : ''}
    </div>
    <div class="issue-f">${i.status === 'resolved' ? `<span class="small pos">${ic('check', 'sm')} Sorted ${i.resolvedAt ? fmtShort(i.resolvedAt) : ''}</span>` : '<span></span>'}${act}</div>
  </div>`;
}
PAGES.issues = t => {
  if (!['open', 'resolved'].includes(ui.iTab)) ui.iTab = 'open';
  const list = t.issues.filter(i => i.status === ui.iTab).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = t.issues.filter(i => i.status === 'open').length;
  return {
    title: 'Issues', sub: `${open} open · reported when cars come back`,
    html: `<div class="tabs">${[['open', 'Open'], ['resolved', 'Sorted']].map(([k, l]) => `<button class="${ui.iTab === k ? 'on' : ''}" data-action="itab" data-tab="${k}">${l} <em>${t.issues.filter(i => i.status === k).length}</em></button>`).join('')}</div>
      <div class="issue-grid mt">${list.map(i => issueCard(t, i)).join('') || `<div class="glass card"><div class="empty">${ic('check')}Nothing here</div></div>`}</div>
      <div class="info-box mt" style="background:var(--surface-2);border-color:var(--border);color:var(--muted)">${ic('flag')}<span>Issues are logged during <b>check-in</b>: when a car comes back, tick "Something's wrong" and it lands here, linked to the car and the customer.</span></div>`,
  };
};

/* ---------- trips ---------- */
function tripTable(ts) {
  if (!ts.length) return `<div class="empty">${ic('route')}No trips yet</div>`;
  if (isMobile()) return `<div class="list">${ts.map(x => `<div class="row"><div class="grow"><div class="t">${esc(x.from)} → ${esc(x.to)}</div><div class="s">${fmtShort(x.date)}, ${x.time} · ${esc(x.client)}</div></div><div class="end"><b>${money(x.amount)}</b>${x.paid ? '' : `<div class="s neg">Unpaid</div>`}</div></div>`).join('')}</div>`;
  return `<div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Route</th><th>Client</th><th>Pax</th><th>Distance</th><th class="right">Amount</th></tr></thead><tbody>
    ${ts.map(x => `<tr><td class="nowrap">${fmtShort(x.date)} <span class="faint">${x.time}</span></td><td><b>${esc(x.from)}</b> <span class="faint">→</span> ${esc(x.to)}</td><td class="muted">${esc(x.client)}</td><td>${x.pax}</td><td class="nowrap">${fmtKm(x.km)}</td>
    <td class="right nowrap"><b>${money(x.amount)}</b> ${x.paid ? '' : chip('Unpaid', 'amber')}</td></tr>`).join('')}</tbody></table></div>`;
}
PAGES.trips = t => {
  const shuttle = t.vehicles.filter(v => v.type === 'shuttle');
  const cur = t.trips.filter(x => monthKey(x.date) === CUR_MONTH);
  const inc = sum(cur, x => x.amount), kms = sum(cur, x => x.km);
  const unpaid = t.trips.filter(x => !x.paid);
  const ts = t.trips.slice().sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).slice(0, 50);
  return {
    title: 'Shuttle trips', sub: `${shuttle.map(v => vName(v) + ' · ' + v.plate).join(', ')}`,
    actions: `<button class="btn" data-action="new-trip">${ic('plus')}<span>Log trip</span></button>`,
    html: `<div class="grid kpis">
      ${kpi('Trips this month', cur.length, `${(cur.length / Math.max(1, TODAY.getDate())).toFixed(1)} per day on average`, 'route', 'var(--violet)')}
      ${kpi('Shuttle income', money(inc), MONTHS_LONG[TODAY.getMonth()], 'wallet', 'var(--accent)')}
      ${kpi('Average per trip', money(cur.length ? inc / cur.length : 0), `${fmtKm(kms)} carrying passengers`, 'trend', 'var(--green)')}
      ${kpi('Unpaid trips', unpaid.length, money(sum(unpaid, x => x.amount)) + ' outstanding', 'alert', 'var(--amber)')}
    </div>
    <div class="glass card mt"><div class="card-h"><h3>${ic('route')}Trip log</h3></div>${tripTable(ts)}</div>`,
  };
};

/* ---------- reports ---------- */
function niceMax(v) { if (v <= 0) return 1000; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
function barChart(labels, a, b) {
  const W = 720, H = 260, pl = 54, pr = 10, pt = 14, pb = 30;
  const max = niceMax(Math.max(...a, ...b, 1));
  const iw = W - pl - pr, ih = H - pt - pb, gw = iw / labels.length, bw = Math.min(26, gw / 3.4);
  const y = v => pt + ih - (v / max) * ih;
  const g = 'bc' + (++gradSeq);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income and expenses per month"><defs>
    </defs>`;
  for (let i = 0; i <= 4; i++) {
    const v = max * i / 4, yy = y(v);
    s += `<line x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}" class="${i ? 'c-grid' : 'c-base'}"/><text x="${pl - 10}" y="${yy + 4}" text-anchor="end" font-size="9.5" class="c-axis">${moneyK(v)}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = pl + gw * i + gw / 2;
    const r = (x, v, fill, name) => `<rect x="${x}" y="${y(v)}" width="${bw}" height="${Math.max(0, pt + ih - y(v))}" rx="3" class="${fill}"><title>${l} · ${name}: ${money(v)}</title></rect>`;
    s += r(cx - bw - 2, a[i], 'c-in', 'Income') + r(cx + 2, b[i], 'c-ex', 'Expenses');
    s += `<text x="${cx}" y="${H - 9}" text-anchor="middle" font-size="10.5" class="c-label">${l}</text>`;
  });
  return s + '</svg>';
}
PAGES.reports = t => {
  const months = lastMonths(6);
  if (!months.includes(ui.rMonth)) ui.rMonth = CUR_MONTH;
  if (ui.rVeh !== 'all' && !veh(t, ui.rVeh)) ui.rVeh = 'all';
  const single = ui.rVeh !== 'all' ? veh(t, ui.rVeh) : null;
  const series = months.map(k => metrics(t, ui.rVeh, k));
  const m = metrics(t, ui.rVeh, ui.rMonth);
  const cur = ui.rMonth === CUR_MONTH;
  const margin = m.income ? Math.round(m.profit / m.income * 100) : 0;
  let breakdown = '';
  if (!single) {
    const rows = t.vehicles.map(v => ({ v, m: metrics(t, v.id, ui.rMonth) }));
    if (isMobile()) breakdown = `<div class="glass card mt"><div class="card-h"><h3>Per car</h3></div><div class="list">${rows.map(({ v, m: x }) => `<div class="row" data-action="r-pick" data-vid="${v.id}"><div class="grow"><div class="t">${esc(vName(v))}</div><div class="s">In ${money(x.income)} · Out ${money(x.expenses)}</div></div><div class="end"><b class="${x.profit < 0 ? 'neg' : 'pos'}">${money(x.profit)}</b><div class="s">profit</div></div></div>`).join('')}</div></div>`;
    else
    breakdown = `<div class="glass card mt"><div class="card-h"><h3>${ic('car')}Per vehicle · ${monthLabel(ui.rMonth, true)}</h3></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Vehicle</th><th class="right">Income</th><th class="right">Expenses</th><th class="right">Profit</th><th class="right">Distance</th><th>Utilisation</th></tr></thead><tbody>
      ${rows.map(({ v, m: x }) => `<tr data-action="r-pick" data-vid="${v.id}" style="cursor:pointer"><td><div class="cell-flex"><div class="thumb-car" style="--c:${v.colourHex};width:64px;height:38px">${carSVG(v)}</div><div><b>${esc(vName(v))}</b><div class="s">${esc(v.plate)}</div></div></div></td>
        <td class="right nowrap">${money(x.income)}</td><td class="right nowrap">${money(x.expenses)}</td><td class="right nowrap"><b class="${x.profit < 0 ? 'neg' : 'pos'}">${money(x.profit)}</b></td><td class="right nowrap">${fmtKm(x.km)}</td>
        <td style="min-width:140px">${x.util == null ? `<span class="muted small">${x.trips} trips</span>` : `<div class="flex" style="flex-wrap:nowrap"><div class="ubar"><i style="width:${Math.round(x.util * 100)}%"></i></div><span class="small">${Math.round(x.util * 100)}%</span></div>`}</td></tr>`).join('')}
      </tbody><tfoot><tr><td>Total</td><td class="right">${money(m.income)}</td><td class="right">${money(m.expenses)}</td><td class="right ${m.profit < 0 ? 'neg' : 'pos'}">${money(m.profit)}</td><td class="right">${fmtKm(m.km)}</td><td>${m.util == null ? '' : Math.round(m.util * 100) + '%'}</td></tr></tfoot></table></div></div>`;
  }

  return {
    title: 'Monthly reports', sub: `${single ? vName(single) + ' · ' + single.plate : 'Whole fleet'} · ${monthLabel(ui.rMonth, true)}${cur ? ' (month to date)' : ''}`,
    actions: `<button class="btn" data-action="export-csv">${ic('download')}<span>CSV</span></button>`,
    html: `<div class="glass card no-print"><div class="form-grid">
        <div class="field"><label>Vehicle</label><select class="input" data-change="r-veh"><option value="all">All vehicles</option>${t.vehicles.map(v => `<option value="${v.id}" ${ui.rVeh === v.id ? 'selected' : ''}>${esc(vName(v))} · ${esc(v.plate)}</option>`).join('')}</select></div>
        <div class="field"><label>Month</label><select class="input" data-change="r-month">${months.slice().reverse().map(k => `<option value="${k}" ${ui.rMonth === k ? 'selected' : ''}>${monthLabel(k, true)}${k === CUR_MONTH ? ' (so far)' : ''}</option>`).join('')}</select></div>
      </div></div>
      <div class="grid kpis three mt">
        ${kpi('Income', money(m.income), single && single.type === 'shuttle' ? `${m.trips} trips` : `${m.rentals} rental${m.rentals === 1 ? '' : 's'}`, 'wallet', 'var(--accent)')}
        ${kpi('Expenses', money(m.expenses), 'insurance, tracker, service…', 'wrench', 'var(--red)')}
        ${kpi('Net profit', `<span class="${m.profit < 0 ? 'neg' : ''}">${money(m.profit)}</span>`, `${margin}% margin`, 'trend', 'var(--green)')}
      </div>
      <div class="glass card mt"><div class="card-h"><h3>${ic('chart')}Last 6 months</h3><div class="legend"><span style="--l:var(--accent)"><i></i>Income</span><span style="--l:var(--chart-2)"><i></i>Expenses</span></div></div>
        ${barChart(months.map(k => monthLabel(k).slice(0, 3)), series.map(x => x.income), series.map(x => x.expenses))}
        <div class="flex small muted" style="justify-content:space-around;margin-top:8px">${series.map((x, i) => `<span>${monthLabel(months[i]).slice(0, 3)}: <b class="${x.profit < 0 ? 'neg' : 'pos'}">${moneyK(Math.max(0, x.profit))}${x.profit < 0 ? ' loss' : ''}</b></span>`).join('')}</div>
      </div>
      ${breakdown}`,
  };
};

PAGES.map = t => {
  const list = t.vehicles.map(v => ({ v, tr: tracker(t, v) }));
  const moving = list.filter(x => x.tr.moving).length;
  return {
    title: 'Live map', sub: `${moving} moving · ${list.length - moving} parked · via Cartrack (demo)`,
    html: `<div class="glass card">${trackerMap(t, list, true)}</div>
      <div class="glass card mt flush"><div class="list">${list.map(({ v, tr }) => `<div class="row" data-go="#/vehicle/${v.id}" data-tab-go="tracker"><span class="sdot ${tr.moving ? 'on' : ''}"></span><div class="grow"><div class="t">${esc(vName(v))} <span class="plate" style="font-size:10.5px;margin-left:4px">${esc(v.plate)}</span></div><div class="s">${esc(tr.place)} · ${tr.moving ? tr.speed + ' km/h' : 'parked'}</div></div>${tr.events.some(e => e.cls === 'red') ? chip('Speeding', 'red') : ''}${ic('chev', 'sm faint')}</div>`).join('')}</div></div>`,
  };
};

function notFound(msg) { return { title: msg, back: '#/dashboard', html: `<div class="glass card"><div class="empty">${ic('search')}${esc(msg)}</div></div>` }; }

/* ==========================================================================
   LOGIN & CUSTOMER SIGNING PAGE
   ========================================================================== */
function renderLogin() {
  const feats = [['camera', 'Check-out photos'], ['pen', 'E-sign contracts'], ['search', 'Searchable clients'], ['chart', 'Monthly reports'], ['gauge', 'Odometer tracking'], ['pin', 'Cartrack live map']];
  $('#app').innerHTML = `<div class="login-wrap"><div class="login-inner">
    <div class="login-copy">
      <div class="brand big"><span class="brand-mark">${ic('car')}</span>${APP_NAME}</div>
      <h1>Every car, contract and client.<br><span class="accent-text">One place.</span></h1>
      <p>Photos, odometer readings, digital contracts, customer history and monthly reports per car. No more WhatsApp group for each vehicle.</p>
      <div class="feat-row">${feats.map(([i, l]) => `<div class="feat">${ic(i)}${l}</div>`).join('')}</div>
    </div>
    <form class="login-card glass" id="login-form" autocomplete="off" novalidate>
      <h2>Sign in</h2><p class="muted small">Welcome back. Sign in to manage your fleet.</p>
      <div class="field mt"><label>Email</label><input class="input" name="email" type="email" placeholder="you@business.co.za" autocomplete="off"></div>
      <div class="field mt"><label>Password <a href="#" class="tiny accent-text" data-action="forgot" style="text-decoration:none">Forgot?</a></label><input class="input" name="password" type="password" placeholder="••••••••" autocomplete="new-password"></div>
      <button class="btn primary mt login-btn" type="submit">Sign in</button>
      <div class="or"><span>Demo accounts</span></div>
      <div class="demo-logins">${Object.values(state.tenants).map(t => `<button type="button" class="acct" data-action="demo-login" data-tenant="${t.id}">${avatar(t.owner, 'lg')}<span class="grow"><b>Log in as ${esc(t.owner)}</b><small>${esc(t.name)} · ${t.vehicles.length} vehicles</small></span>${ic('chev')}</button>`).join('')}</div>
      <p class="tiny center" style="margin-top:14px">Demo only. No real accounts or passwords are used.</p>
    </form>
  </div></div>`;
  $('#login-form').addEventListener('submit', e => {
    e.preventDefault();
    const email = String(new FormData(e.target).get('email') || '').trim().toLowerCase();
    const t = Object.values(state.tenants).find(x => email.startsWith(x.id) || email.startsWith(x.owner.toLowerCase()));
    if (!email) { toast('Enter your email, or use a demo account below', 'error'); return; }
    if (!t) { toast('Account not found. Use one of the demo accounts below.', 'error'); return; }
    signIn(t.id);
  });
}

function signIn(tid) {
  const t = state.tenants[tid], form = $('#login-form');
  if (form) {
    form.email.value = `${t.owner.toLowerCase()}@${t.id === 'ismail' ? 'ismailcarhire' : 'moshuttle'}.co.za`;
    form.password.value = 'demo-password';
    const btn = $('.login-btn', form); btn.classList.add('loading'); btn.innerHTML = '<span class="spinner"></span>Signing in…';
    $$('button', form).forEach(b => { b.disabled = true; });
  }
  setTimeout(() => { state.session = { tenant: tid }; save(); location.hash = '#/dashboard'; render(); toast(`Welcome back, ${t.owner}`); }, reduceMotion() ? 0 : 650);
}

function renderSign(id) {
  const [tid, kid] = String(id).split('.');
  const t = state.tenants[tid];
  const k = t && t.contracts.find(c => c.id === kid);
  const owner = state.session && state.session.tenant === tid;
  const banner = owner ? `<div class="demo-banner glass">${ic('eye', 'sm')}<span>Customer view (demo)</span><a class="btn sm" href="#/contract/${kid}">Back to app</a></div>` : '';
  if (!k) { $('#app').innerHTML = `<div class="sign-wrap"><div class="sign-card glass center"><h1>Link not found</h1><p class="muted">This signing link is invalid or has expired.</p></div></div>`; return; }
  const r = t.rentals.find(x => x.id === k.rentalId), v = veh(t, r.vehicleId), c = cust(t, r.customerId);
  const days = diffDays(r.start, r.end);

  if (k.status === 'signed') {
    $('#app').innerHTML = `${banner}<div class="sign-wrap"><div class="sign-card glass center">
      <div class="success-ic">${ic('check')}</div><h1 style="font-size:24px;letter-spacing:-.02em">Agreement signed</h1>
      <p class="muted" style="margin:8px 0 18px">Thanks, ${esc(c.name.split(' ')[0])}. ${esc(t.name)} has your signed agreement ${esc(k.number)}. A PDF copy will be sent to you on WhatsApp.</p>
      <div class="sign-sum" style="text-align:left">${signSum(v, r, days)}</div>
      <p class="tiny">Signed ${fmtTs(k.signedAt)}</p>
      ${owner ? `<a class="btn primary mt" href="#/contract/${k.id}">${ic('file')}View signed contract</a>` : ''}
    </div></div>`;
    return;
  }
  if (!k.viewedAt) { k.viewedAt = nowTs(); if (k.status === 'draft') { k.status = 'sent'; k.sentAt = k.sentAt || nowTs(); } commit(); }

  $('#app').innerHTML = `${banner}<div class="sign-wrap" style="padding-top:${owner ? 70 : 28}px"><form class="sign-card glass" id="sign-form">
    <div class="sign-top">${avatar(t.owner, 'lg')}<div><div class="muted small">${esc(t.name)} sent you a rental agreement</div><h1>Please review and sign</h1></div></div>
    <div class="sign-sum">${signSum(v, r, days)}</div>
    <div class="field"><label>Terms & conditions <span class="faint">${esc(k.number)}</span></label><div class="terms-box"><ol>${TERMS.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div></div>
    <div class="field mt"><label>Full name</label><input class="input" name="name" required value="${esc(c.name)}"></div>
    <div class="field mt"><label>Signature <button type="button" class="btn sm ghost" data-action="sig-clear" style="padding:2px 8px">Clear</button></label>
      <div class="sig-pad" id="sig-pad"><canvas id="sig-canvas"></canvas><div class="sig-line"></div><div class="sig-hint">Sign here with your finger or mouse</div></div></div>
    <label class="check mt"><input type="checkbox" name="agree" required><span>I have read and agree to the terms of this rental agreement, and I consent to ${esc(t.name)} keeping my details for this rental (POPIA).</span></label>
    <button class="btn primary mt" type="submit" style="width:100%;padding:14px">${ic('pen')}Sign agreement</button>
    <p class="tiny center" style="margin-top:12px">${ic('shield', 'sm')} Your signature, the time and your device are recorded securely.</p>
  </form></div>`;
  const pad = sigPad($('#sig-canvas'));
  window.__sigPad = pad;
  $('#sign-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!pad.hasInk()) { toast('Please add your signature', 'error'); return; }
    k.status = 'signed'; k.signedAt = nowTs(); k.signerName = String(fd.get('name')).trim() || c.name; k.signature = pad.data();
    k.signerDevice = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile browser' : 'Desktop browser';
    logActivity(t, 'pen', 'violet', `<b>${esc(k.signerName)}</b> signed contract ${esc(k.number)}`, `#/contract/${k.id}`);
    commit(); render(); window.scrollTo(0, 0);
  });
}
function signSum(v, r, days) {
  return `<div class="hstat"><span>Vehicle</span><b style="font-size:15px">${esc(vName(v))}</b><small>${esc(v.plate)}</small></div>
    <div class="hstat"><span>Period</span><b style="font-size:15px">${fmtShort(r.start)} → ${fmtShort(r.end)}</b><small>${days} days</small></div>
    <div class="hstat"><span>Rental total</span><b style="font-size:15px">${money(r.total)}</b><small>${money(r.rate)} per day</small></div>
    <div class="hstat"><span>Deposit</span><b style="font-size:15px">${money(r.deposit)}</b><small>refundable</small></div>`;
}
function sigPad(canvas) {
  const ctx = canvas.getContext('2d');
  let drawing = false, has = false, last = null;
  const setup = () => {
    const b = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#14213d'; ctx.fillStyle = '#14213d';
  };
  setup();
  const pos = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  canvas.addEventListener('pointerdown', e => {
    drawing = true; last = pos(e); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    ctx.beginPath(); ctx.arc(last.x, last.y, 1.3, 0, Math.PI * 2); ctx.fill();
    has = true; canvas.parentElement.classList.add('inked');
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  });
  ['pointerup', 'pointercancel'].forEach(ev => canvas.addEventListener(ev, () => { drawing = false; }));
  return {
    clear() { ctx.clearRect(0, 0, canvas.width, canvas.height); has = false; canvas.parentElement.classList.remove('inked'); },
    hasInk: () => has,
    data: () => canvas.toDataURL('image/png'),
  };
}

/* ==========================================================================
   MODALS
   ========================================================================== */
function openModal({ title, sub, body, submit = 'Save', wide = false, onSubmit, onOpen, footer }) {
  $('#modal-root').innerHTML = `<div class="modal-backdrop"><form class="modal glass ${wide ? 'wide' : ''}" id="modal-form">
    <div class="modal-h"><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><button type="button" class="btn icon ghost" data-action="close-modal" aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b">${body}</div>
    <div class="modal-f">${footer != null ? footer : `<button type="button" class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">${submit}</button>`}</div>
  </form></div>`;
  const form = $('#modal-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    $$('input[type=checkbox]', form).forEach(cb => { if (cb.name) data[cb.name] = cb.checked; });
    if (onSubmit && onSubmit(data, form) === false) return;
    closeModal();
  });
  $('.modal-backdrop').addEventListener('mousedown', e => { if (e.target === e.currentTarget) closeModal(); });
  if (onOpen) onOpen(form);
}
function closeModal() {
  const bd = $('#modal-root .modal-backdrop');
  if (!bd) return;
  if (reduceMotion()) { $('#modal-root').innerHTML = ''; return; }
  bd.classList.add('closing');
  setTimeout(() => { if (bd.isConnected) bd.remove(); }, 200);
}

const field = (label, inner, full) => `<div class="field ${full ? 'full' : ''}"><label>${label}</label>${inner}</div>`;
const vehicleOptions = (t, sel, filter) => t.vehicles.filter(filter || (() => true)).map(v => `<option value="${v.id}" ${v.id === sel ? 'selected' : ''}>${esc(vName(v))} · ${esc(v.plate)}</option>`).join('');

function compressImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}

function inspectionModal(opts = {}) {
  const t = T();
  const rent = opts.rid ? t.rentals.find(r => r.id === opts.rid) : null;
  const vid = rent ? rent.vehicleId : opts.vid || t.vehicles[0].id;
  const v0 = veh(t, vid);
  const type = opts.type || (v0.type === 'shuttle' ? 'check' : 'out');
  const photos = {};
  const body = `<div class="form-grid">
    ${field('Vehicle', `<select name="vehicleId" id="in-v" class="input">${vehicleOptions(t, vid)}</select>`, true)}
    ${field('Inspection type', `<div class="seg">${[['out', 'Check-out'], ['in', 'Check-in'], ['check', 'General check']].map(([k, l]) => `<label><input type="radio" name="type" value="${k}" ${type === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`, true)}
    ${field('Linked rental', `<select name="rentalId" id="in-r" class="input"></select>`, true)}
    ${field('Odometer (km) <span class="tracker-hint" id="odo-hint"></span>', `<input name="odo" id="in-odo" type="number" inputmode="numeric" class="input" required>`)}
    ${field('Fuel level <b id="fuel-l" style="color:var(--text)">100%</b>', `<input type="range" name="fuel" min="0" max="100" step="12.5" value="100" id="in-fuel">`)}
    ${field('Photos <span class="faint" style="text-transform:none;letter-spacing:0">Tap a slot to take a photo</span>', `<div class="photo-grid">${SLOTS.map((s, i) => `<label class="pslot"><input type="file" accept="image/*" capture="environment" hidden data-slot="${i}">${ic(s === 'Odometer' ? 'gauge' : 'camera')}<span>${s}</span></label>`).join('')}</div>`, true)}
    ${field('Notes', `<textarea name="notes" class="input" rows="2" placeholder="e.g. Clean, spare wheel present…"></textarea>`, true)}
    <div class="full report-box" id="in-report">
      <div class="field"><label>Anything wrong with the car?</label><div class="seg"><label><input type="radio" name="problem" value="no" checked><span>All good</span></label><label><input type="radio" name="problem" value="yes"><span>Something's wrong</span></label></div></div>
      <div class="form-grid" id="in-issue" style="display:none;margin-top:14px">
        ${field('What is wrong?', `<input class="input" name="issueTitle" placeholder="e.g. Scratch on rear bumper">`, true)}
        ${field('How bad?', `<div class="seg">${[['low', 'Minor'], ['medium', 'Moderate'], ['high', 'Serious']].map(([k, l]) => `<label><input type="radio" name="issuePriority" value="${k}" ${k === 'medium' ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`)}
        ${field('Estimated cost (R)', `<input type="number" class="input" name="issueCost" min="0" placeholder="0">`)}
        ${field('Details', `<textarea name="issueDesc" class="input" rows="2" placeholder="Where on the car, what the customer said…"></textarea>`, true)}
      </div>
    </div>
    <label class="check full"><input type="checkbox" name="agreed" checked><span>Customer was present and agrees with the condition recorded</span></label>
  </div>`;
  openModal({
    title: 'Vehicle inspection', sub: 'Photos, odometer and fuel in one record, saved against the car and the rental', body, submit: 'Save inspection', wide: true,
    onOpen(form) {
      const refresh = () => {
        const v = veh(t, $('#in-v').value);
        const ty = form.querySelector('input[name=type]:checked').value;
        const list = ty === 'check' ? [] : t.rentals.filter(r => r.vehicleId === v.id && (ty === 'out' ? r.status === 'upcoming' : r.status === 'active'));
        $('#in-r').innerHTML = `<option value="">${ty === 'check' ? 'General / weekly check, no rental' : list.length ? 'No rental (general inspection)' : `No ${ty === 'out' ? 'booked' : 'active'} rentals for this vehicle`}</option>` +
          list.map(r => `<option value="${r.id}" ${opts.rid === r.id ? 'selected' : ''}>${esc(cust(t, r.customerId).name)} · ${fmtShort(r.start)} → ${fmtShort(r.end)}</option>`).join('');
        if (list.length && !list.some(r => r.id === opts.rid)) $('#in-r').selectedIndex = 1;
        const tr = tracker(t, v);
        $('#in-odo').value = tr.odometer; $('#in-odo').min = v.odometer;
        $('#odo-hint').textContent = `From Cartrack: ${fmtKm(tr.odometer)}`;
        $('#in-report').style.display = ty === 'in' ? '' : 'none';
      };
      $$('input[name=problem]', form).forEach(x => x.addEventListener('change', () => {
        const yes = form.querySelector('input[name=problem]:checked').value === 'yes';
        $('#in-issue').style.display = yes ? '' : 'none';
        form.querySelector('input[name=issueTitle]').required = yes;
      }));
      refresh();
      $('#in-v').addEventListener('change', refresh);
      $$('input[name=type]', form).forEach(x => x.addEventListener('change', refresh));
      $('#in-fuel').addEventListener('input', e => { $('#fuel-l').textContent = Math.round(e.target.value) + '%'; });
      $$('input[type=file]', form).forEach(inp => inp.addEventListener('change', async () => {
        const f = inp.files && inp.files[0]; if (!f) return;
        const slot = inp.closest('.pslot');
        try {
          const data = await compressImage(f);
          photos[inp.dataset.slot] = data;
          let img = slot.querySelector('img'); if (!img) { img = document.createElement('img'); slot.appendChild(img); }
          img.src = data; slot.classList.add('filled');
        } catch (err) { toast('Could not read that photo', 'error'); }
      }));
    },
    onSubmit(d) {
      const v = veh(t, d.vehicleId), odo = Number(d.odo);
      if (!(odo >= v.odometer)) { toast(`Odometer can't be lower than the last reading (${fmtKm(v.odometer)})`, 'error'); return false; }
      const r = d.rentalId ? t.rentals.find(x => x.id === d.rentalId) : null;
      const now = new Date();
      const ins = { id: uid('i'), vehicleId: v.id, rentalId: r ? r.id : null, type: d.type, date: TODAY_ISO, time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, odo, fuel: Number(d.fuel), notes: (d.notes || '').trim() || 'No notes.', by: t.owner,
        photos: SLOTS.map((s, i) => photos[i] ? { label: s, src: photos[i] } : null).filter(Boolean) };
      t.inspections.push(ins);
      v.odometer = odo;
      if (r && d.type === 'out') { r.status = 'active'; r.odoOut = odo; r.fuelOut = ins.fuel; }
      if (r && d.type === 'in') { r.status = 'completed'; r.odoIn = odo; r.fuelIn = ins.fuel; }
      let reported = false;
      if (d.type === 'in' && d.problem === 'yes' && (d.issueTitle || '').trim()) {
        t.issues.push({ id: uid('x'), vehicleId: v.id, rentalId: r ? r.id : null, customerId: r ? r.customerId : null, inspectionId: ins.id, title: d.issueTitle.trim(), description: (d.issueDesc || '').trim(), priority: d.issuePriority || 'medium', status: 'open', createdAt: TODAY_ISO, cost: Number(d.issueCost) || 0, photo: ins.photos[0] ? ins.photos[0].src : null, resolvedAt: null });
        reported = true;
      }
      logActivity(t, d.type === 'out' ? 'key' : d.type === 'in' ? 'flag' : 'check', d.type === 'out' ? 'blue' : 'green', `${d.type === 'out' ? 'Checked out' : d.type === 'in' ? 'Checked in' : 'Inspected'} <b>${esc(vName(v))}</b> · ${fmtKm(odo)}`, `#/vehicle/${v.id}`);
      commit();
      toast(reported ? 'Car checked in and issue reported' : `Inspection saved${ins.photos.length ? ` with ${ins.photos.length} photo${ins.photos.length > 1 ? 's' : ''}` : ''}`);
      if (location.hash === `#/vehicle/${v.id}`) ui.vTab = 'inspections';
      render();
    },
  });
}

function rentalModal(opts = {}) {
  const t = T();
  const rentalCars = t.vehicles.filter(v => v.type === 'rental');
  if (!rentalCars.length) { toast('Add a rental vehicle first', 'error'); return; }
  const firstFree = id => { for (let d = 0; d < 90; d++) { const s = iso(addDays(d)), e = iso(addDays(d + 3)); if (!t.rentals.some(r => r.vehicleId === id && r.status !== 'completed' && overlapDays(r.start, r.end, s, e) > 0)) return d; } return 0; };
  const usable = rentalCars.filter(v => vStatus(t, v).key !== 'maintenance');
  const vid = opts.vid && veh(t, opts.vid)?.type === 'rental' ? opts.vid : (usable.length ? usable : rentalCars).slice().sort((a, b) => firstFree(a.id) - firstFree(b.id))[0].id;
  const d0 = firstFree(vid);
  const custOpts = t.customers.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.id}" ${c.id === opts.cid ? 'selected' : ''}>${esc(c.name)}${c.flagged ? ' ⚠ flagged' : ''}</option>`).join('');
  const body = `<div class="form-grid">
    ${field('Customer', `<select name="customerId" id="nr-c" class="input"><option value="__new">+ New customer…</option>${custOpts}</select>`, true)}
    <div class="full" id="nr-new" style="display:none"><div class="form-grid">
      ${field('Full name', `<input class="input" name="nName" placeholder="Name and surname">`)}${field('Phone', `<input class="input" name="nPhone" placeholder="072 000 0000" inputmode="tel">`)}
      ${field('ID / passport number', `<input class="input" name="nId">`)}${field("Driver's licence no.", `<input class="input" name="nLic">`)}
    </div></div>
    <div class="full" id="nr-flag"></div>
    ${field('Vehicle', `<select name="vehicleId" id="nr-v" class="input">${vehicleOptions(t, vid, v => v.type === 'rental')}</select>`, true)}
    ${field('Pickup date', `<input type="date" class="input" name="start" id="nr-s" value="${iso(addDays(d0))}" required>`)}
    ${field('Return date', `<input type="date" class="input" name="end" id="nr-e" value="${iso(addDays(d0 + 3))}" required>`)}
    ${field('Daily rate (R)', `<input type="number" class="input" name="rate" id="nr-rate" min="0" required>`)}
    ${field('Deposit (R)', `<input type="number" class="input" name="deposit" id="nr-dep" min="0" required>`)}
    <div class="full" id="nr-clash"></div>
    <div class="full summary-box"><span class="muted" id="nr-calc"></span><b id="nr-total"></b></div>
  </div>`;
  openModal({
    title: 'New rental', sub: 'Creates the booking and a contract ready to send for signature', body, submit: 'Create rental & contract', wide: true,
    onOpen(form) {
      const sel = $('#nr-c');
      if (!opts.cid) sel.selectedIndex = Math.min(1, sel.options.length - 1);
      const setVeh = () => { const v = veh(t, $('#nr-v').value); $('#nr-rate').value = v.rate; $('#nr-dep').value = v.deposit; calc(); };
      const calc = () => {
        const s = $('#nr-s').value, e = $('#nr-e').value, rate = Number($('#nr-rate').value) || 0;
        const days = s && e ? diffDays(s, e) : 0;
        $('#nr-calc').textContent = days > 0 ? `${days} day${days > 1 ? 's' : ''} × ${money(rate)}` : 'Return date must be after pickup';
        $('#nr-total').textContent = days > 0 ? money(days * rate) : '—';
        const clash = days > 0 && t.rentals.find(r => r.vehicleId === $('#nr-v').value && r.status !== 'completed' && overlapDays(r.start, r.end, s, e) > 0);
        $('#nr-clash').innerHTML = clash ? `<div class="warn-box">${ic('alert')}<span>This car is already booked by <b>${esc(cust(t, clash.customerId).name)}</b> from ${fmtShort(clash.start)} to ${fmtShort(clash.end)}.</span></div>` : '';
      };
      const custChange = () => {
        const isNew = sel.value === '__new';
        $('#nr-new').style.display = isNew ? '' : 'none';
        $$('#nr-new input', form).forEach(i => { i.required = isNew && (i.name === 'nName' || i.name === 'nPhone'); });
        const c = !isNew && t.customers.find(x => x.id === sel.value);
        $('#nr-flag').innerHTML = c && c.flagged ? `<div class="warn-box">${ic('alert')}<span><b>${esc(c.name)} is flagged:</b> ${esc(c.flagNote)}</span></div>` : '';
      };
      sel.addEventListener('change', custChange); custChange();
      $('#nr-v').addEventListener('change', setVeh);
      ['nr-s', 'nr-e', 'nr-rate'].forEach(i => $('#' + i).addEventListener('input', calc));
      setVeh();
    },
    onSubmit(d) {
      const days = diffDays(d.start, d.end);
      if (!(days > 0)) { toast('Return date must be after the pickup date', 'error'); return false; }
      if (t.rentals.some(r => r.vehicleId === d.vehicleId && r.status !== 'completed' && overlapDays(r.start, r.end, d.start, d.end) > 0)) { toast('That vehicle is already booked for those dates', 'error'); return false; }
      let c;
      if (d.customerId === '__new') {
        c = { id: uid('c'), name: d.nName.trim(), phone: d.nPhone.trim(), email: '', idNumber: (d.nId || '').trim(), licence: (d.nLic || '').trim(), address: '', since: TODAY_ISO, flagged: false, flagNote: '', notes: '', docs: { id: false, licence: false, address: false } };
        t.customers.push(c);
      } else c = cust(t, d.customerId);
      const v = veh(t, d.vehicleId), rate = Number(d.rate);
      const r = { id: uid('r'), vehicleId: v.id, customerId: c.id, start: d.start, end: d.end, rate, deposit: Number(d.deposit), total: days * rate, status: 'upcoming', odoOut: null, odoIn: null, fuelOut: null, fuelIn: null, createdAt: TODAY_ISO };
      t.contractSeq++;
      const k = { id: uid('k'), number: `${t.code}-${String(t.contractSeq).padStart(4, '0')}`, rentalId: r.id, createdAt: nowTs(), status: 'draft', sentAt: null, viewedAt: null, signedAt: null, signerName: c.name, signature: null };
      r.contractId = k.id;
      t.rentals.push(r); t.contracts.push(k);
      logActivity(t, 'calendar', 'violet', `New booking: <b>${esc(c.name)}</b> · ${esc(vName(v))}`, `#/contract/${k.id}`);
      commit();
      toast(`Rental created. Contract ${k.number} is ready to send.`);
      location.hash = `#/contract/${k.id}`;
    },
  });
}

function customerModal() {
  const t = T();
  openModal({
    title: 'Add customer', sub: 'Saved once, searchable forever: next time just pick them from the list',
    body: `<div class="form-grid">
      ${field('Full name', `<input class="input" name="name" required>`)}${field('Phone (WhatsApp)', `<input class="input" name="phone" required inputmode="tel" placeholder="072 000 0000">`)}
      ${field('Email', `<input class="input" name="email" type="email">`)}${field('ID / passport number', `<input class="input" name="idNumber" required>`)}
      ${field("Driver's licence no.", `<input class="input" name="licence">`)}${field('Address', `<input class="input" name="address">`)}
      ${field('Documents', `<div class="docs"><label class="doc" style="cursor:pointer">${ic('upload')}<b>ID copy</b><input type="file" accept="image/*,application/pdf" name="fId" hidden><span class="tiny">Tap to upload</span></label><label class="doc" style="cursor:pointer">${ic('upload')}<b>Licence</b><input type="file" accept="image/*,application/pdf" name="fLic" hidden><span class="tiny">Tap to upload</span></label><label class="doc" style="cursor:pointer">${ic('upload')}<b>Proof of address</b><input type="file" accept="image/*,application/pdf" name="fAddr" hidden><span class="tiny">Tap to upload</span></label></div>`, true)}
      <label class="check full"><input type="checkbox" name="consent" required><span>Customer consents to their personal information being stored for rental purposes (POPIA).</span></label>
    </div>`,
    submit: 'Save customer',
    onOpen(form) { $$('.doc input[type=file]', form).forEach(i => i.addEventListener('change', () => { if (i.files[0]) { const tile = i.closest('.doc'); tile.querySelector('.tiny').textContent = '✓ ' + i.files[0].name; tile.style.borderColor = 'var(--green)'; } })); },
    onSubmit(d, form) {
      const has = n => !!(form.querySelector(`input[name=${n}]`).files || [])[0];
      const c = { id: uid('c'), name: d.name.trim(), phone: d.phone.trim(), email: (d.email || '').trim(), idNumber: d.idNumber.trim(), licence: (d.licence || '').trim(), address: (d.address || '').trim(), since: TODAY_ISO, flagged: false, flagNote: '', notes: '', docs: { id: has('fId'), licence: has('fLic'), address: has('fAddr') } };
      t.customers.push(c);
      logActivity(t, 'users', 'blue', `New customer: <b>${esc(c.name)}</b>`, `#/customer/${c.id}`);
      commit(); toast(`${c.name} added`);
      location.hash = `#/customer/${c.id}`;
    },
  });
}

function tripModal() {
  const t = T();
  const vs = t.vehicles.filter(v => v.type === 'shuttle');
  if (!vs.length) { toast('No shuttle vehicles in this fleet', 'error'); return; }
  const now = new Date();
  openModal({
    title: 'Log shuttle trip', sub: 'Quick entry after each run',
    body: `<div class="form-grid">
      ${field('Vehicle', `<select name="vehicleId" class="input">${vehicleOptions(t, vs[0].id, v => v.type === 'shuttle')}</select>`, true)}
      ${field('Date', `<input type="date" class="input" name="date" value="${TODAY_ISO}" required>`)}${field('Time', `<input type="time" class="input" name="time" value="${pad(now.getHours())}:${pad(now.getMinutes())}" required>`)}
      ${field('From', `<input class="input" name="from" list="places" required placeholder="King Shaka Airport">`)}${field('To', `<input class="input" name="to" list="places" required placeholder="Umhlanga Rocks">`)}
      <datalist id="places">${[...new Set(ROUTES.flatMap(r => [r[0], r[1]]))].map(p => `<option value="${esc(p)}">`).join('')}</datalist>
      ${field('Distance (km, one way)', `<input type="number" class="input" name="km" min="0" required>`)}${field('Amount (R)', `<input type="number" class="input" name="amount" min="0" required>`)}
      ${field('Passengers', `<input type="number" class="input" name="pax" min="1" value="1" required>`)}${field('Client', `<input class="input" name="client" list="clients" placeholder="Walk-in"><datalist id="clients">${SHUTTLE_CLIENTS.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}
      <label class="check full"><input type="checkbox" name="paid" checked><span>Paid</span></label>
    </div>`,
    submit: 'Save trip',
    onSubmit(d) {
      const tr = { id: uid('t'), vehicleId: d.vehicleId, date: d.date, time: d.time, from: d.from.trim(), to: d.to.trim(), km: Number(d.km), amount: Number(d.amount), pax: Number(d.pax), client: (d.client || 'Walk-in').trim() || 'Walk-in', paid: !!d.paid };
      t.trips.push(tr);
      const v = veh(t, d.vehicleId); v.odometer += tr.km * 2;
      logActivity(t, 'route', 'violet', `Trip: <b>${esc(tr.from)} → ${esc(tr.to)}</b> · ${money(tr.amount)}`, '#/trips');
      commit(); toast('Trip saved'); render();
    },
  });
}

function expenseModal(opts = {}) {
  const t = T();
  openModal({
    title: 'Add expense', sub: 'Feeds into the monthly profit report per car',
    body: `<div class="form-grid">
      ${field('Vehicle', `<select name="vehicleId" class="input">${vehicleOptions(t, opts.vid)}</select>`, true)}
      ${field('Category', `<select name="category" class="input">${['Fuel', 'Service', 'Repairs', 'Tyres', 'Insurance', 'Tracker', 'Licence', 'Cleaning', 'Fines', 'Finance', 'Other'].map(c => `<option>${c}</option>`).join('')}</select>`)}
      ${field('Amount (R)', `<input type="number" class="input" name="amount" min="0" required>`)}
      ${field('Date', `<input type="date" class="input" name="date" value="${TODAY_ISO}" required>`)}
      ${field('Note', `<input class="input" name="note" placeholder="e.g. Brake pads, front">`)}
    </div>`,
    submit: 'Save expense',
    onSubmit(d) {
      t.expenses.push({ id: uid('e'), vehicleId: d.vehicleId, date: d.date, category: d.category, amount: Number(d.amount), note: (d.note || '').trim() || d.category });
      commit(); toast(`Expense of ${money(Number(d.amount))} saved`); render();
    },
  });
}

function vehicleModal() {
  const t = T();
  openModal({
    title: 'Add vehicle', sub: 'Each car gets its own record, instead of its own WhatsApp group', wide: true,
    body: `<div class="form-grid">
      ${field('Make', `<input class="input" name="make" required placeholder="Toyota">`)}${field('Model', `<input class="input" name="model" required placeholder="Corolla">`)}
      ${field('Year', `<input type="number" class="input" name="year" min="1990" max="${TODAY.getFullYear() + 1}" value="${TODAY.getFullYear() - 2}" required>`)}
      ${field('Colour', `<select class="input" name="colour">${Object.keys(COLOURS).map(c => `<option>${c}</option>`).join('')}</select>`)}
      ${field('Registration', `<input class="input" name="plate" required placeholder="AB 12 CD GP" style="text-transform:uppercase">`)}
      ${field('Body type', `<select class="input" name="body"><option value="hatch">Hatchback</option><option value="sedan">Sedan</option><option value="suv">SUV</option><option value="van">Minibus / van</option></select>`)}
      ${field('Used for', `<div class="seg"><label><input type="radio" name="type" value="rental" checked><span>Rental</span></label><label><input type="radio" name="type" value="shuttle"><span>Shuttle</span></label></div>`)}
      ${field('Current odometer (km)', `<input type="number" class="input" name="odometer" min="0" required>`)}
      ${field('Daily rate (R)', `<input type="number" class="input" name="rate" min="0" value="400">`)}${field('Deposit (R)', `<input type="number" class="input" name="deposit" min="0" value="2500">`)}
      ${field('Licence disc expiry', `<input type="date" class="input" name="licenceExpiry" value="${iso(addDays(300))}" required>`)}${field('Insurance per month (R)', `<input type="number" class="input" name="insurance" min="0" value="1000">`)}
    </div>`,
    submit: 'Add vehicle',
    onSubmit(d) {
      const v = { id: uid('v'), make: d.make.trim(), model: d.model.trim(), year: Number(d.year), colour: d.colour, colourHex: COLOURS[d.colour], plate: d.plate.trim().toUpperCase(), body: d.body, type: d.type, rate: Number(d.rate) || 0, deposit: Number(d.deposit) || 0,
        odometer: Number(d.odometer), lastServiceOdo: Number(d.odometer), licenceExpiry: d.licenceExpiry, insurance: Number(d.insurance) || 0, location: t.city, seats: d.body === 'van' ? 14 : 5, vin: '—' };
      t.vehicles.push(v);
      commit(); toast(`${vName(v)} added to the fleet`);
      location.hash = `#/vehicle/${v.id}`;
    },
  });
}

/* ==========================================================================
   ACTIONS (event delegation)
   ========================================================================== */
const ACTIONS = {
  'demo-login': el => signIn(el.dataset.tenant),
  'forgot': () => toast('In the real app this sends a reset link by email or WhatsApp'),
  'login': el => { closeModal(); state.session = { tenant: el.dataset.tenant }; save(); location.hash = '#/dashboard'; render(); },
  'toggle-theme': () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; try { localStorage.setItem('fleethub-theme', d); } catch (e) { /* ignore */ } render(); },
  'logout': () => { state.session = null; save(); location.hash = ''; render(); },
  'switch-tenant': () => {
    openModal({
      title: 'Switch business', sub: 'In the real app each business has its own login',
      body: `<div class="acct-list" style="margin:0">${Object.values(state.tenants).map(t => `<button type="button" class="acct" data-action="login" data-tenant="${t.id}">${avatar(t.owner, 'lg')}<span class="grow"><b>${esc(t.name)}</b><small>${t.vehicles.length} vehicles · ${esc(t.city)}</small></span>${state.session.tenant === t.id ? chip('Current', 'green') : ic('chev')}</button>`).join('')}</div>`,
      footer: '',
    });
  },
  'reset-demo': () => {
    openModal({
      title: 'Reset demo data?', sub: 'Removes everything you added and reloads fresh dummy data.', body: '', submit: 'Reset',
      onSubmit() { const s = state.session; state = seedData(); state.session = s; save(); toast('Demo data reset'); render(); },
    });
  },
  'open-sidebar': () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('open'); },
  'close-sidebar': () => { $('#sidebar')?.classList.remove('open'); $('#scrim')?.classList.remove('open'); },
  'close-modal': () => closeModal(),
  'new-menu': () => $('#new-menu').classList.toggle('open'),
  'new-rental': el => rentalModal({ vid: el.dataset.vid, cid: el.dataset.cid }),
  'new-inspection': el => inspectionModal({ rid: el.dataset.rid, vid: el.dataset.vid, type: el.dataset.type }),
  'new-customer': () => customerModal(),
  'new-trip': () => tripModal(),
  'new-expense': el => expenseModal({ vid: el.dataset.vid }),
  'new-vehicle': () => vehicleModal(),
  'itab': el => { ui.soft = true; ui.iTab = el.dataset.tab; render(); },
  'vtab': el => { ui.soft = true; ui.vTab = el.dataset.tab; render(); },
  'rtab': el => { ui.soft = true; ui.rTab = el.dataset.tab; render(); },
  'cust-filter': el => { ui.soft = true; ui.custF = el.dataset.f; render(); },
  'k-filter': el => { ui.soft = true; ui.kF = el.dataset.f; render(); },
  'r-pick': el => { ui.rVeh = el.dataset.vid; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  'goto-report': el => { ui.rVeh = el.dataset.vid; location.hash = '#/reports'; },
  'toggle-flag': el => {
    const t = T(), c = t.customers.find(x => x.id === el.dataset.id);
    if (c.flagged) { c.flagged = false; c.flagNote = ''; commit(); toast('Flag removed'); render(); return; }
    openModal({
      title: `Flag ${esc(c.name)}`, sub: 'Flagged customers show a warning whenever someone tries to book them',
      body: field('Reason', `<textarea class="input" name="note" rows="3" required placeholder="e.g. Unpaid fines, returned car late…"></textarea>`, true), submit: 'Flag customer',
      onSubmit(d) { c.flagged = true; c.flagNote = d.note.trim(); commit(); toast(`${c.name} flagged`); render(); },
    });
  },
  'issue-move': el => {
    const t = T(), i = t.issues.find(x => x.id === el.dataset.id);
    i.status = el.dataset.to; i.resolvedAt = i.status === 'resolved' ? TODAY_ISO : null;
    if (i.status === 'resolved') logActivity(t, 'check', 'green', `Resolved: <b>${esc(i.title)}</b>`, '#/issues');
    commit(); toast(i.status === 'resolved' ? 'Marked as sorted' : 'Issue reopened'); render();
  },
  'photo': el => {
    const t = T(), ins = t.inspections.find(x => x.id === el.dataset.iid), p = ins.photos[Number(el.dataset.n)];
    openModal({ title: esc(p.label), sub: `${fmtDate(ins.date)} · ${fmtKm(ins.odo)}`, body: `<img class="lightbox-img" src="${p.src}" alt="">`, wide: true, footer: `<button type="button" class="btn" data-action="close-modal">Close</button>` });
  },
  'k-send-wa': el => {
    const t = T(), k = t.contracts.find(x => x.id === el.dataset.id), r = t.rentals.find(x => x.id === k.rentalId), c = cust(t, r.customerId), v = veh(t, r.vehicleId);
    const msg = `Hi ${c.name.split(' ')[0]}, here is your rental agreement for the ${vName(v)} (${fmtShort(r.start)} – ${fmtShort(r.end)}) from ${t.name}. Please review and sign here: ${signLink(t, k)}`;
    const url = c.demo ? `https://wa.me/?text=${encodeURIComponent(msg)}` : `https://wa.me/${intlPhone(c.phone)}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener');
    if (k.status === 'draft') { k.status = 'sent'; k.sentAt = nowTs(); commit(); }
    toast('Opening WhatsApp…'); render();
  },
  'k-copy': async el => {
    const t = T(), k = t.contracts.find(x => x.id === el.dataset.id), link = signLink(t, k);
    try { await navigator.clipboard.writeText(link); toast('Signing link copied'); }
    catch (e) { openModal({ title: 'Signing link', body: `<input class="input" value="${esc(link)}" readonly onclick="this.select()">`, footer: `<button type="button" class="btn" data-action="close-modal">Done</button>` }); }
    if (k.status === 'draft') { k.status = 'sent'; k.sentAt = nowTs(); commit(); render(); }
  },
  'k-open': el => { const t = T(); location.hash = `#/sign/${t.id}.${el.dataset.id}`; },
  'k-print': () => { document.body.classList.add('print-paper'); window.print(); setTimeout(() => document.body.classList.remove('print-paper'), 500); },
  'print': () => window.print(),
  'export-csv': () => {
    const t = T(), key = ui.rMonth;
    const rows = [['Vehicle', 'Registration', 'Month', 'Income', 'Expenses', 'Profit', 'Km', 'Rental days', 'Trips', 'Utilisation %']];
    t.vehicles.filter(v => ui.rVeh === 'all' || v.id === ui.rVeh).forEach(v => {
      const m = metrics(t, v.id, key);
      rows.push([vName(v), v.plate, monthLabel(key, true), m.income, m.expenses, m.profit, m.km, m.daysRented, m.trips, m.util == null ? '' : Math.round(m.util * 100)]);
    });
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${t.code}-report-${key}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Report downloaded');
  },
  'sig-clear': () => window.__sigPad && window.__sigPad.clear(),
};
const CHANGES = {
  'r-veh': el => { ui.soft = true; ui.rVeh = el.value; render(); },
  'r-month': el => { ui.soft = true; ui.rMonth = el.value; render(); },
};

document.addEventListener('click', e => {
  const menu = $('#new-menu');
  if (menu && !e.target.closest('.new-wrap')) menu.classList.remove('open');
  const el = e.target.closest('[data-action]');
  if (el) {
    const fn = ACTIONS[el.dataset.action];
    if (fn) { e.preventDefault(); if (el.closest('#new-menu')) menu.classList.remove('open'); fn(el, e); }
    return;
  }
  const tabLink = e.target.closest('a[data-tab-go]');
  if (tabLink) { ui.vTab = tabLink.dataset.tabGo; ui.vTabFor = tabLink.getAttribute('href').split('/').pop(); }
  if (e.target.closest('a[href], input, select, textarea, label')) return;
  const go = e.target.closest('[data-go]');
  if (go) { if (go.dataset.tabGo) { ui.vTab = go.dataset.tabGo; ui.vTabFor = go.dataset.go.split('/').pop(); } location.hash = go.dataset.go; }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && CHANGES[el.dataset.change]) CHANGES[el.dataset.change](el, e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); ACTIONS['close-sidebar'](); } });
(MQ.addEventListener ? MQ.addEventListener('change', () => render()) : MQ.addListener(() => render()));
window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); });

/* ---------- toast ---------- */
function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast glass ${type === 'error' ? 'error' : ''}`;
  el.innerHTML = `${ic(type === 'error' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3200);
}

render();
