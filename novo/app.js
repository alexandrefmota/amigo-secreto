import { firebaseConfig } from './config.js';

// Quem é desenvolvedor é decidido pelas regras do Firestore (só o dev consegue listar tudo).
const FB = '10.12.2';
let devFlag = false;

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BASE = location.origin + location.pathname;
const Q = new URLSearchParams(location.search);
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800); };
const copy = async (t, msg = 'Copiado!') => { try { await navigator.clipboard.writeText(t); toast(msg); } catch { toast('Não deu pra copiar'); } };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- Enfeites da página conforme o tema ----------
const UI = { natal: ['#1F4D3A', '#C8372D'], aniversario: ['#3D2A6B', '#E0457B'], reveillon: ['#1E2A5A', '#B8862A'], junina: ['#7A3B12', '#D9432B'], festa: ['#1E2A5A', '#E2674A'] };
const getMode = () => store.get('as-mode', 'auto');
const isDark = () => { const m = getMode(); return m === 'dark' || (m !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };
let decorKey = 'festa';
function setDecor(key) {
  decorKey = key;
  const svg = $('.lights'); const g = $('#bulbs'); let b = '';
  const path = svg.querySelector('path'); path.style.display = 'none';
  if (key === 'natal') {
    path.style.display = ''; const cols = ['#C8372D', '#2F6B4F', '#D9A13B'];
    for (let s = 0; s < 4; s++) [[45, 20], [90, 23], [135, 20]].forEach(([x, y], i) => { const X = s * 180 + x; b += `<rect x="${X - 2}" y="${y - 1}" width="4" height="5" fill="#3B3B3B"/><ellipse cx="${X}" cy="${y + 12}" rx="5" ry="8" fill="${cols[(s * 3 + i) % 3]}"/>`; });
  } else if (key === 'aniversario' || key === 'junina') {
    const cols = key === 'junina' ? ['#D9432B', '#2E8B57', '#F2B035', '#2F6FB0', '#E0457B'] : ['#E0457B', '#F2B035', '#4BB3C9', '#7A5AE0'];
    b += '<path d="M0,4 Q360,40 720,4" fill="none" stroke="#999" stroke-width="1"/>';
    for (let i = 0; i < 18; i++) { const X = 6 + i * 40, t = X / 720, Y = 4 * (1 - t) * (1 - t) + 2 * 40 * t * (1 - t) + 4 * t * t; b += `<path d="M${X},${Y} l30,1 l-15,26z" fill="${cols[i % cols.length]}"/>`; }
  } else {
    const cols = key === 'reveillon' ? ['#E2B44F', '#C9962E', '#F5D98A'] : ['#E2674A', '#2BA59A', '#F2B035', '#6C5CE7'];
    let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) { const X = r() * 720, Y = 4 + r() * 44; b += key === 'reveillon' ? `<circle cx="${X}" cy="${Y}" r="${1 + r() * 2}" fill="${cols[i % 3]}"/>` : `<rect x="${X}" y="${Y}" width="9" height="4" rx="1" fill="${cols[i % 4]}" transform="rotate(${r() * 180} ${X} ${Y})"/>`; }
  }
  g.innerHTML = b;
  const dark = isDark(); const [c1, c2] = UI[key] || UI.festa; const rs = document.documentElement.style;
  if (!dark) { rs.setProperty('--green', c1); rs.setProperty('--red', c2); } else { rs.removeProperty('--green'); rs.removeProperty('--red'); }
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#14201A' : c1;
}
setDecor('festa');

// ---------- Aparência: automático / claro / escuro ----------
const MODES = { auto: ['Automático', '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18z" fill="currentColor"/></svg>'], light: ['Claro', '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'], dark: ['Escuro', '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/></svg>'] };
function applyMode() {
  const m = getMode(); if (m === 'auto') delete document.documentElement.dataset.mode; else document.documentElement.dataset.mode = m;
  const b = $('#modebtn'); b.innerHTML = MODES[m][1] + `<span>${MODES[m][0]}</span>`; b.setAttribute('aria-label', `Aparência: ${MODES[m][0]}. Toque pra trocar`);
  setDecor(decorKey);
}
$('#modebtn').addEventListener('click', () => { const order = ['auto', 'light', 'dark']; const next = order[(order.indexOf(getMode()) + 1) % 3]; store.set('as-mode', next); applyMode(); toast(`Aparência: ${MODES[next][0]}`); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setDecor(decorKey));
applyMode();

const EMBLEM = {
  aniversario: '<svg class="bow" width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 74c0 14-8 22-4 34" stroke="#7A6F86" stroke-width="2" fill="none"/><ellipse cx="60" cy="44" rx="28" ry="34" fill="#E0457B"/><path d="M55 80h10l-5-6z" fill="#E0457B"/><ellipse cx="50" cy="32" rx="6" ry="10" fill="#fff" opacity=".35"/></svg>',
  reveillon: '<svg class="bow" width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><g stroke="#C9962E" stroke-width="4" stroke-linecap="round"><path d="M60 22v20M60 78v20M22 60h20M78 60h20M33 33l14 14M73 73l14 14M87 33L73 47M47 73L33 87"/></g><circle cx="60" cy="60" r="7" fill="#E2B44F"/></svg>',
  junina: '<svg class="bow" width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 10l30 40-30 54-30-54z" fill="#D9432B"/><path d="M60 10l14 40-14 54-14-54z" fill="#F2B035"/><rect x="30" y="47" width="60" height="6" fill="#2E8B57"/></svg>',
  festa: '<svg class="bow" width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14l9 27 28-2-22 17 10 27-25-16-25 16 10-27-22-17 28 2z" fill="#F2B035"/><circle cx="60" cy="58" r="12" fill="#E2674A"/></svg>',
};
const BOW = '<svg class="bow" width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><path d="M56,56 L38,106 L48,100 L54,112 L64,60Z" fill="#A82E25"/><path d="M64,56 L82,106 L72,100 L66,112 L56,60Z" fill="#A82E25"/><path d="M60,50 C30,18 6,28 12,52 C18,74 46,66 60,50Z" fill="#C8372D"/><path d="M60,50 C90,18 114,28 108,52 C102,74 74,66 60,50Z" fill="#C8372D"/><rect x="51" y="41" width="18" height="20" rx="6" fill="#9E2A22"/></svg>';
const ICON = {
  gift: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-1.5-3-5-3.5-5-1.2C7 9 9.5 9 12 9zM12 9c1.5-3 5-3.5 5-1.2C17 9 14.5 9 12 9z"/></svg>',
  star: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/></svg>',
  code: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
};

const NI = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAV = {
  home: NI('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  list: NI('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'),
  plus: NI('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
  send: NI('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>'),
  edit: NI('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>'),
  gift: NI('<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-1.5-3-5-3.5-5-1.2C7 9 9.5 9 12 9zM12 9c1.5-3 5-3.5 5-1.2C17 9 14.5 9 12 9z"/>'),
  star: NI('<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/>'),
  user: NI('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  chart: NI('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
};

// ---------- Codificação do resultado dentro do link ----------
const te = new TextEncoder(), td = new TextDecoder();
const hexOf = (u8) => Array.from(u8, (x) => x.toString(16).padStart(2, '0')).join('');
const bytesOf = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const xor = (data, key) => data.map((x, i) => x ^ key[i % key.length]);
const randHex = (n) => hexOf(crypto.getRandomValues(new Uint8Array(n)));
const randId = (n) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => a[x % a.length]).join(''); };
function encodeResult(text) { const key = randHex(6); return `k${key}-${hexOf(xor(te.encode(text), bytesOf(key)))}`; }
function decodeResult(code) {
  const m = /^k([0-9a-f]{12})-((?:[0-9a-f]{2})+)$/.exec(code); if (!m) return null;
  try { const [g, r, kid] = td.decode(xor(bytesOf(m[2]), bytesOf(m[1]))).split('|'); return g && r ? { g, r, kid: !!kid } : null; } catch { return null; }
}

// ---------- Sorteio ----------
function draw(people, fixed) {
  const names = people.map((p) => p.n);
  const banned = new Set();
  people.forEach((p) => { if (p.resp) { banned.add(p.n + '>' + p.resp); banned.add(p.resp + '>' + p.n); } });
  const fixedTo = new Set(Object.values(fixed));
  const givers = names.filter((n) => !fixed[n]);
  for (let t = 0; t < 20000; t++) {
    const pool = names.filter((n) => !fixedTo.has(n));
    for (let i = pool.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const res = { ...fixed }; let ok = true;
    givers.forEach((g, i) => { res[g] = pool[i]; if (g === pool[i] || banned.has(g + '>' + pool[i])) ok = false; });
    if (ok && Object.entries(res).every(([g, r]) => g !== r && !banned.has(g + '>' + r))) return res;
  }
  return null;
}

// ---------- Firebase ----------
let db, F, auth, A, user = null;
async function fb() {
  if (db) return db;
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${FB}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${FB}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${FB}/firebase-auth.js`),
  ]);
  const fa = initializeApp(firebaseConfig);
  F = fs; A = au; auth = au.getAuth(fa);
  try { db = fs.initializeFirestore(fa, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } catch { db = fs.getFirestore(fa); }
  await new Promise((res) => { const off = au.onAuthStateChanged(auth, (u) => { user = u; off(); res(); }); });
  return db;
}
let devChecked = false;
async function checkDev() {
  if (devChecked) return devFlag; devChecked = true;
  if (user && !user.isAnonymous && user.emailVerified) { try { await F.getDocs(F.query(F.collection(db, 'groups'), F.limit(1))); devFlag = true; } catch { devFlag = false; } }
  return devFlag;
}
const myEmail = () => (user?.email || store.get('as-email', '') || '').toLowerCase();
const verified = () => !!user && !user.isAnonymous && !!user.emailVerified;
const isDev = () => verified() && devFlag;
const ownsOrg = (o) => !!user && (o.ownerUid === user.uid || (verified() && o.ownerEmail === user.email.toLowerCase()));
const getGroup = async (g) => { await fb(); const s = await F.getDoc(F.doc(db, 'groups', g)); return s.exists() ? s.data() : null; };
const getWishes = async (g) => { await fb(); const s = await F.getDocs(F.collection(db, 'groups', g, 'wishes')); const o = {}; s.forEach((d) => (o[d.id] = d.data())); return o; };
const hasWish = (w) => !!w?.items?.some(Boolean);
const emailKey = async (e) => hexOf(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(String(e).trim().toLowerCase()))));
const indexRef = async (e) => F.doc(db, 'owners', await emailKey(e));
async function addToIndex(email, gid) { if (!email) return; await F.setDoc(await indexRef(email), { email: email.toLowerCase(), gids: F.arrayUnion(gid) }, { merge: true }); }

// ---------- Pedaços de interface ----------
const fmtDate = (d) => { if (!d) return ''; const [, m, dd] = d.split('-'); return `${dd}/${m}`; };
const info = (g) => [g.date && fmtDate(g.date), g.time && `às ${g.time}`, g.place].filter(Boolean).map(esc).join(' · ');
const titleHTML = (t) => { const i = String(t).lastIndexOf(' '); return i > 0 ? `${esc(t.slice(0, i))} <em>${esc(t.slice(i + 1))}</em>` : esc(t); };
const tabs = (items, active) => `<nav class="tabs" aria-label="Menu">${items.map(([id, label, href, icon]) => `<a href="${href}" ${id === active ? 'aria-current="page"' : ''}>${icon ? NAV[icon] : ''}<span>${label}</span></a>`).join('')}</nav>`;
const orgNav = (active) => tabs([['home', 'Início', './', 'home'], ['sorteios', 'Meus sorteios', '?p=org', 'list'], ['criar', 'Criar', '?p=org&novo=1', 'plus']], active);
const homeNav = (active) => tabs([['home', 'Início', './', 'home'], ['part', 'Participante', '?p=part', 'gift'], ['org', 'Organizador', '?p=org', 'star'], ['dev', 'Dev', '?p=dev', 'chart']], active);
const backLink = (href, label) => `<a class="back" href="${href}">${ICON.back}${esc(label)}</a>`;
const bar = (n, total) => `<div class="bar" role="progressbar" aria-valuenow="${n}" aria-valuemax="${total}"><i style="width:${total ? (n / total) * 100 : 0}%"></i></div>`;
const userBox = () => (user && (!user.isAnonymous || myEmail())) ? `<div class="userbox"><span>Logado com: <b>${esc(myEmail() || 'Organizador')}</b>${isDev() ? ' (dev)' : ''} <button class="link inline" id="logout" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;vertical-align:-3px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>Sair</button></span></div>` : '';
const bindLogout = () => { const b = $('#logout'); if (b) b.addEventListener('click', async () => { if (user?.isAnonymous) store.set('as-email', ''); else await A.signOut(auth); location.href = './'; }); };
const fail = (t) => { app.innerHTML = `<h1>Ops</h1><p class="soft">${esc(t)}</p><a class="btn alt" href="./">Página inicial</a>`; };

function wishList(group, wishes, only) {
  return (only ? [only] : group.names).map((n) => {
    const w = wishes[n];
    return `<div class="wish"><div class="wh"><h3>${esc(n)}</h3>${hasWish(w) ? `<span class="chip ok">${ICON.check} pronto</span>` : '<span class="chip">pendente</span>'}</div>
      ${hasWish(w) ? `<ol>${w.items.filter(Boolean).map((i) => `<li>${esc(i)}</li>`).join('')}</ol>` : '<p class="soft small" style="margin:4px 0 0">Ainda não colocou os presentes.</p>'}</div>`;
  }).join('');
}

function wishFields(prefix, w) {
  return [0, 1, 2].map((i) => `<label for="${prefix}${i}">Opção ${i + 1}</label><input id="${prefix}${i}" maxlength="120" value="${esc(w?.items?.[i] || '')}" ${i === 0 ? 'placeholder="Ex.: um livro, perfume, chinelo nº 38…"' : ''}>`).join('');
}
async function saveWish(gid, name, prefix) {
  const items = [0, 1, 2].map((i) => $('#' + prefix + i).value.trim());
  if (!items.some(Boolean)) { toast('Coloque pelo menos uma opção'); return false; }
  await fb(); await F.setDoc(F.doc(db, 'groups', gid, 'wishes', name), { name, items, updatedAt: F.serverTimestamp() });
  toast('Presentes salvos!'); return true;
}

// ---------- Como chegar ----------
const PIN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const mapsUrl = (g) => g.mapLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(g.place)}`;
function directions(g) {
  if (!g.place && !g.mapLink) return '';
  const q = encodeURIComponent(g.place || '');
  return `<div class="dirs"><span class="soft small">${PIN} Como chegar</span><div class="row">
    <a class="btn alt sm" href="${esc(mapsUrl(g))}" target="_blank" rel="noopener">Google Maps</a>
    ${g.place ? `<a class="btn alt sm" href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener">Waze</a>
    <a class="btn alt sm" href="https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff%5Bformatted_address%5D=${q}" target="_blank" rel="noopener">Uber</a>` : ''}</div></div>`;
}

const skeleton = () => `<div class="sk" style="width:60%;height:44px"></div><div class="sk" style="height:18px;width:80%"></div><div class="sk" style="height:120px"></div><div class="sk" style="height:120px"></div>`;

// ---------- Login ----------
const GLOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
function loginCard(intro) {
  return `<section class="card">${intro || ''}
    <form id="mailf"><label for="mail">Seu e-mail</label><input id="mail" type="email" inputmode="email" autocomplete="email" required placeholder="voce@email.com" value="${esc(store.get('as-email', ''))}">
    <button class="btn full big" style="margin-top:14px">Continuar</button></form>
    <p class="soft small" style="margin:12px 0 0">Use sempre o mesmo e-mail: é com ele que você encontra seus amigos secretos em qualquer aparelho.</p></section>`;
}
async function sendAccessLink(email, next) {
  await fb(); store.set('as-email', email); store.set('as-next', next);
  await A.sendSignInLinkToEmail(auth, email, { url: `${BASE}?login=1`, handleCodeInApp: true });
}
function bindLogin(next) {
  $('#mailf').addEventListener('submit', async (e) => {
    e.preventDefault(); const email = $('#mail').value.trim().toLowerCase(); if (!/.+@.+\..+/.test(email)) return toast('Confira o e-mail');
    const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Entrando…';
    try {
      await fb(); if (!user) await A.signInAnonymously(auth); store.set('as-email', email);
      let dest = next;
      if (next === '?p=org&novo=1') { try { const ix = await F.getDoc(await indexRef(email)); if (ix.exists() && (ix.data().gids || []).length) dest = '?p=org'; } catch {} }
      location.href = dest;
    } catch (err) { console.error(err); toast('Não deu pra entrar, tenta de novo'); b.disabled = false; b.textContent = 'Continuar'; }
  });
}
function devLoginCard() {
  return `<section class="card"><button class="btn full google" id="gbtn">${GLOGO}Entrar com Google</button><div class="or"><span>ou</span></div>
    <form id="pwf"><label for="mail">E-mail</label><input id="mail" type="email" autocomplete="username" required>
    <label for="pw">Senha</label><input id="pw" type="password" autocomplete="current-password" required minlength="6">
    <button class="btn alt full" style="margin-top:12px">Entrar</button>
    <button type="button" class="link" id="mkpw" style="margin-top:10px">Primeira vez? Criar senha</button></form></section>`;
}
function bindDevLogin() {
  $('#gbtn').addEventListener('click', async () => { await fb(); try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); location.href = '?p=dev'; } catch (e) { if (e.code !== 'auth/popup-closed-by-user') toast('Não deu pra entrar'); } });
  $('#pwf').addEventListener('submit', async (e) => { e.preventDefault(); await fb(); try { await A.signInWithEmailAndPassword(auth, $('#mail').value.trim(), $('#pw').value); location.href = '?p=dev'; } catch { toast('E-mail ou senha incorretos'); } });
  $('#mkpw').addEventListener('click', async () => {
    await fb(); const email = $('#mail').value.trim().toLowerCase(), pw = $('#pw').value;
    if (pw.length < 6) return toast('A senha precisa ter 6 caracteres ou mais');
    try { const c = await A.createUserWithEmailAndPassword(auth, email, pw); await A.sendEmailVerification(c.user); app.innerHTML = `<h1>Confirme seu e-mail</h1><p class="soft">Mandamos um link de confirmação pra ${esc(email)}. Toque nele e depois volte aqui pra entrar com a senha.</p><a class="btn" href="?p=dev">Voltar</a>`; }
    catch (err) { toast(err.code === 'auth/email-already-in-use' ? 'Esse e-mail já tem conta: entre com Google ou com a senha' : 'Não deu pra criar a senha'); }
  });
}
async function finishEmailLogin() {
  await fb();
  if (!A.isSignInWithEmailLink(auth, location.href)) return location.replace('./');
  let email = store.get('as-email', '');
  if (!email) email = (prompt('Confirme seu e-mail') || '').trim().toLowerCase();
  try {
    if (user?.isAnonymous) { try { await A.linkWithCredential(user, A.EmailAuthProvider.credentialWithLink(email, location.href)); } catch (e) { if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') await A.signInWithEmailLink(auth, email, location.href); else throw e; } }
    else await A.signInWithEmailLink(auth, email, location.href);
    store.set('as-email', email); const n = store.get('as-next', '?p=org'); store.set('as-next', null); location.replace(n || '?p=org'); }
  catch { fail('Esse link de acesso expirou ou já foi usado. Peça outro.'); }
}

// ---------- Home: seleção de perfil ----------
async function pageHome() {
  app.innerHTML = homeNav('home') + `<h1>Amigo <em>secreto</em></h1>
  <p class="soft">Sorteio, links pro WhatsApp e lista de presentes, tudo num lugar só. Como você quer entrar?</p>
  <div class="profiles">
    <a class="profile" href="?p=part"><span class="ic red">${ICON.gift}</span><span><b>Participante</b><small>Recebi um link de amigo secreto</small></span></a>
    <a class="profile" href="?p=org"><span class="ic green">${ICON.star}</span><span><b>Organizador</b><small>Quero criar e cuidar de um amigo secreto</small></span></a>
    <a class="profile" href="?p=dev"><span class="ic gold">${ICON.code}</span><span><b>Desenvolvedor</b><small>Visão geral de todo o sistema</small></span></a>
  </div>${installBox()}${userBox()}`;
  bindLogout(); bindInstall();
}

// ---------- Instalar como app ----------
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; const b = $('#install'); if (b) b.hidden = false; });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function installBox() {
  if (standalone()) return '';
  if (isIOS()) return `<section class="card install"><b>Instalar no iPhone</b><p class="soft small" style="margin:4px 0 0">No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p></section>`;
  return `<button class="btn alt full" id="install" style="margin-top:18px" ${deferredPrompt ? '' : 'hidden'}>Instalar como app</button>`;
}
function bindInstall() {
  const b = $('#install'); if (!b) return;
  b.addEventListener('click', async () => { if (!deferredPrompt) return toast('Use o menu do navegador → Instalar app'); deferredPrompt.prompt(); const r = await deferredPrompt.userChoice; deferredPrompt = null; b.hidden = true; if (r.outcome === 'accepted') toast('App instalado!'); });
}

const organizeCTA = () => `<a class="card cta" href="?p=org&como=1"><span class="ic green">${ICON.star}</span><span><b>Quer organizar um amigo secreto?</b><small>Crie o seu em 2 minutos, de graça →</small></span></a>`;
function pagePartInfo() {
  app.innerHTML = homeNav('part') + `${backLink('./', 'Início')}<h1>Sou <em>participante</em></h1>
  <section class="card"><ol class="steps"><li><b>Procure no WhatsApp</b> a mensagem do organizador com o seu link.</li><li><b>Toque no link.</b> Ele abre direto na tela de “Toque para revelar”, sem login.</li><li>Depois de revelar, aparecem os menus pra <b>cadastrar seus presentes</b> e <b>ver a lista</b> de todo mundo.</li></ol>
  <p class="soft small" style="margin:12px 0 0">Não recebeu? Peça pro organizador mandar de novo.</p></section>${organizeCTA()}`;
}

// ---------- Participante ----------
async function pageReveal(gid, code, aba) {
  const res = decodeResult(code); const group = await getGroup(gid);
  if (!res || !group) return fail('Esse link não parece certo. Pede pro organizador mandar de novo.');
  if (group.deleted) return fail('Esse amigo secreto foi encerrado pelo organizador.');
  const TK = themeOf(group); setDecor(TK);
  const key = 'as-rev-' + code.slice(-12); const revealed = store.get(key, false);
  const g = encodeURIComponent(gid); const h = '#' + code;
  const tab = revealed ? (aba || 'quem') : 'quem';
  const menu = revealed ? tabs([['quem', 'Quem eu tirei', `?g=${g}${h}`, 'star'], ['meus', res.kid ? 'Presentes' : 'Meus presentes', `?g=${g}&aba=meus${h}`, 'edit'], ['lista', 'Lista', `?g=${g}&aba=lista${h}`, 'gift']], tab) : '';
  const head = `<p class="soft center" style="margin:0">Oi, ${esc(res.g)}!</p><h1 class="center" style="font-size:clamp(30px,8vw,42px)">${titleHTML(group.title)}</h1>${menu}`;

  if (tab === 'meus') {
    const wishes = await getWishes(gid);
    app.innerHTML = head + `<section class="card"><h2>${res.kid ? `Presentes de ${esc(res.g)}` : 'Seus 3 presentes'}</h2><p class="soft small" style="margin:6px 0 0">Assim quem tirou ${res.kid ? esc(res.g) : 'você'} sabe o que dar.</p>
      <form id="wf">${wishFields('w', wishes[res.g])}<button class="btn full" style="margin-top:18px">Salvar presentes</button></form></section>${organizeCTA()}`;
    $('#wf').addEventListener('submit', async (e) => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; try { if (await saveWish(gid, res.g, 'w')) { location.href = `?g=${g}&aba=lista${h}`; return; } } catch { toast('Não deu pra salvar'); } b.disabled = false; });
    return;
  }
  if (tab === 'lista') {
    const wishes = await getWishes(gid); const done = group.names.filter((n) => hasWish(wishes[n])).length;
    app.innerHTML = head + `<section class="card hl"><h2>O que ${esc(res.r)} quer ganhar</h2>${wishList(group, wishes, res.r)}</section>
      <section class="card"><h2>Todo mundo</h2><p class="soft small" style="margin:6px 0 0">${done} de ${group.names.length} já colocaram</p>${bar(done, group.names.length)}${wishList(group, wishes)}</section>${organizeCTA()}`;
    return;
  }
  app.innerHTML = head + `<div class="card center bowwrap" style="margin-top:44px">${TK === 'natal' ? BOW : EMBLEM[TK]}
    <div id="closed" ${revealed ? 'hidden' : ''}><p class="soft">Seu amigo secreto está aqui dentro. Confere se ninguém está olhando!</p><button class="btn full big" id="open">Toque para revelar</button></div>
    <div id="opened" ${revealed ? '' : 'hidden'}><p class="soft" style="margin:6px 0 0">${res.kid ? esc(res.g) + ' tirou:' : 'Você tirou:'}</p><p class="who" id="who">${esc(res.r)}</p>
    <p class="soft">${info(group)}${group.value ? `<br>Presente de até R$&nbsp;${esc(group.value)}` : ''}</p>${directions(group)}
    <div class="grid2" style="margin-top:16px"><a class="btn" href="?g=${g}&aba=meus${h}">Cadastrar presentes</a><a class="btn alt" href="?g=${g}&aba=lista${h}">Ver lista</a></div></div></div>
    ${revealed ? organizeCTA() : ''}`;
  $('#open')?.addEventListener('click', () => { store.set(key, true); pageReveal(gid, code, 'quem').then(() => $('#who')?.classList.add('pop')); });
}

// Página pública do grupo (link geral; serve também pra quem recebeu o link antigo)
async function pageGroup(gid, aba) {
  const [group, wishes] = await Promise.all([getGroup(gid), getWishes(gid)]); if (!group || group.deleted) return fail(group ? 'Esse amigo secreto foi encerrado pelo organizador.' : 'Não encontrei esse amigo secreto. Confere o link.');
  setDecor(themeOf(group)); const done = group.names.filter((n) => hasWish(wishes[n])).length;
  const g = encodeURIComponent(gid);
  const head = `<h1>${titleHTML(group.title)}</h1><p class="soft">${info(group)}${group.value ? ` · presente de até R$&nbsp;${esc(group.value)}` : ''}</p>${directions(group)}
  ${tabs([['meus', 'Cadastrar', `?g=${g}`, 'edit'], ['lista', `Lista (${done})`, `?g=${g}&aba=lista`, 'gift']], aba === 'lista' ? 'lista' : 'meus')}`;
  if (aba === 'lista') { app.innerHTML = head + `<section class="card"><p class="soft small" style="margin:0">${done} de ${group.names.length} já colocaram</p>${bar(done, group.names.length)}${wishList(group, wishes)}</section>${organizeCTA()}`; return; }
  app.innerHTML = head + `<section class="card"><h2>Seus 3 presentes</h2><form id="wf"><label for="wn">Seu nome</label><select id="wn" required><option value="">Escolha…</option>${group.names.map((n) => `<option>${esc(n)}</option>`).join('')}</select>
    <div id="wfields">${wishFields('w')}</div><button class="btn full" style="margin-top:18px">Salvar presentes</button></form></section>${organizeCTA()}`;
  $('#wn').addEventListener('change', () => { $('#wfields').innerHTML = wishFields('w', wishes[$('#wn').value]); });
  $('#wf').addEventListener('submit', async (e) => { e.preventDefault(); const n = $('#wn').value; if (!n) return toast('Escolha seu nome'); try { if (await saveWish(gid, n, 'w')) location.href = `?g=${g}&aba=lista`; } catch { toast('Não deu pra salvar'); } });
}

// ---------- Organizador ----------
const TRASH = NI('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/>');
async function deleteGroup(gid) {
  const batch = F.writeBatch(db);
  batch.update(F.doc(db, 'orgs', gid), { deleted: true, editor: myEmail() });
  batch.update(F.doc(db, 'groups', gid), { deleted: true, editor: myEmail() });
  await batch.commit();
  const ck = 'as-orgs-' + myEmail(); store.set(ck, store.get(ck, []).filter((x) => x.id !== gid));
}
async function pageEdit(gid) {
  if (!user || (user.isAnonymous && !myEmail())) { app.innerHTML = homeNav('org') + `<h1>Entrar</h1>${loginCard()}`; bindLogin(location.search); return; }
  let o = null; try { const s = await F.getDoc(F.doc(db, 'orgs', gid)); o = s.exists() ? s.data() : null; } catch {}
  const g = await getGroup(gid); if (!o || !g || o.deleted) return fail('Não encontrei esse amigo secreto.');
  const G = encodeURIComponent(gid);
  app.innerHTML = orgNav('sorteios') + `${backLink(`?p=org&g=${G}`, o.title)}<h1>Editar <em>sorteio</em></h1>
  <form id="ef"><section class="card"><h2>Informações da festa</h2>
    <label for="t">Título</label><input id="t" required value="${esc(g.title)}">
    ${themePicker(themeOf(g))}
    <div class="grid2"><div><label for="d">Data</label><input id="d" type="date" value="${esc(g.date)}"></div><div><label for="h">Horário</label><input id="h" value="${esc(g.time)}"></div></div>
    <label for="p">Local</label><input id="p" value="${esc(g.place)}">
    <label for="ml">Link da localização <span class="soft">(opcional)</span></label><input id="ml" type="url" inputmode="url" value="${esc(g.mapLink || '')}" placeholder="Cole o link do Google Maps">
    <label for="v">Valor do presente (R$)</label><input id="v" inputmode="numeric" value="${esc(g.value)}">
    <label for="x">O que mais vai ter?</label><input id="x" maxlength="60" value="${esc(g.extras || '')}" placeholder="Ex.: Jantar, Bingo">
    <label for="nt">Recado</label><input id="nt" maxlength="90" value="${esc(g.note || '')}" placeholder="Ex.: Bora fechar o ano juntos!">
    <p class="soft small" style="margin:14px 0 0">Os participantes e o sorteio não mudam, pra não estragar os links já enviados.</p>
    </section><button class="btn full big savebar">Salvar alterações</button></form>
  <section class="card"><h2>Excluir sorteio</h2><p class="soft small" style="margin:6px 0 12px">Os links param de funcionar e o sorteio some da sua lista.</p><button class="btn alt danger" id="del">Excluir “${esc(g.title)}”</button></section>`;
  setDecor(themeOf(g)); bindThemePicker(false);
  $('#ef').addEventListener('submit', async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Salvando…';
    const title = $('#t').value.trim(); const ed = myEmail();
    const upd = { title, date: $('#d').value, time: $('#h').value.trim(), place: $('#p').value.trim(), value: $('#v').value.trim(), extras: $('#x').value.trim(), note: $('#nt').value.trim(), theme: pickedTheme(), mapLink: cleanLink($('#ml').value), editor: ed };
    try { const batch = F.writeBatch(db); batch.update(F.doc(db, 'groups', gid), upd); if (title !== o.title) batch.update(F.doc(db, 'orgs', gid), { title, editor: ed }); await batch.commit(); { const ck = 'as-orgs-' + myEmail(); store.set(ck, store.get(ck, []).map((x) => (x.id === gid ? { ...x, title } : x))); } toast('Salvo!'); location.href = `?p=org&g=${G}`; }
    catch (err) { console.error(err); toast('Não deu pra salvar'); b.disabled = false; b.textContent = 'Salvar alterações'; }
  });
  $('#del').addEventListener('click', async (e) => {
    const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Toque de novo pra confirmar'; b.classList.add('sure'); return; }
    try { await deleteGroup(gid); toast('Excluído'); location.href = '?p=org'; } catch (err) { console.error(err); toast('Não deu pra excluir'); }
  });
}
const howTo = () => `<section class="card"><h2>Como funciona</h2><ol class="steps">
    <li><b>Entre</b> com Google ou com um link no seu e-mail. Sem senha.</li>
    <li><b>Crie o amigo secreto:</b> nome do evento, data, valor e participantes. Crianças podem ter um responsável.</li>
    <li><b>Sorteie.</b> Nem você vê quem tirou quem.</li>
    <li><b>Mande os links</b> no privado de cada um pelo WhatsApp. Cada pessoa revela o seu, sem login, e cadastra os presentes.</li></ol></section>`;

async function pageOrgHome() {
  if (!user || (user.isAnonymous && !myEmail())) {
    app.innerHTML = homeNav('org') + `${backLink('./', 'Início')}<h1>Área do <em>organizador</em></h1><p class="soft">Digite seu e-mail e já comece a criar. Sem senha.</p>${Q.has('como') ? howTo() : ''}${loginCard()}${Q.has('como') ? '' : howTo()}`;
    bindLogin('?p=org&novo=1'); return;
  }
  const ck = 'as-orgs-' + myEmail();
  const render = (list) => {
  const legacy = store.get('as-mine', []).filter((x) => !list.some((o) => o.title === x.t));
    app.innerHTML = orgNav('sorteios') + `${backLink('./', 'Início')}<h1>Meus amigos <em>secretos</em></h1>${userBox()}
    <a class="btn full big" href="?p=org&novo=1" style="margin-top:18px">+ Criar amigo secreto</a>
    ${list.length ? list.map((o) => { const G = encodeURIComponent(o.id); return `<div class="card item2"><a class="item2main" href="?p=org&g=${G}"><b>${esc(o.title)}</b><small>${o.n} participantes · ${o.s} links enviados</small></a>
      <div class="item2act"><a class="iconbtn" href="?p=org&g=${G}&editar=1" aria-label="Editar ${esc(o.title)}">${NAV.edit}<span>Editar</span></a><button class="iconbtn danger" data-del="${esc(o.id)}" data-t="${esc(o.title)}" aria-label="Excluir ${esc(o.title)}">${TRASH}<span>Excluir</span></button></div></div>`; }).join('')
      : `<section class="card"><p class="soft" style="margin:0">Você ainda não tem nenhum amigo secreto. Toque em <b>Criar</b> pra começar.</p></section>`}
    ${legacy.length ? `<section class="card"><h2>Sorteios deste aparelho</h2><p class="soft small" style="margin:6px 0 0">Criados antes do login. Abra e toque em “Trazer pro meu perfil”.</p><ul class="list">${legacy.map((x) => `<li><a href="?admin=${encodeURIComponent(x.a)}">${esc(x.t)}</a></li>`).join('')}</ul></section>` : ''}
    ${list.length ? '' : howTo()}`;
    bindLogout();
    app.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.querySelector('span').textContent = 'Confirmar?'; b.classList.add('sure'); toast(`Toque de novo pra excluir “${b.dataset.t}”`); setTimeout(() => { delete b.dataset.sure; b.classList.remove('sure'); b.querySelector('span').textContent = 'Excluir'; }, 4000); return; }
      try { await deleteGroup(b.dataset.del); toast('Excluído'); b.closest('.item2').remove(); } catch (e) { console.error(e); toast('Não deu pra excluir'); }
    }));
  
  };
  const cached = store.get(ck, null); if (cached) render(cached);
  const qs = [F.getDocs(F.query(F.collection(db, 'orgs'), F.where('ownerUid', '==', user.uid)))];
  if (verified()) qs.push(F.getDocs(F.query(F.collection(db, 'orgs'), F.where('ownerEmail', '==', user.email.toLowerCase()))));
  const ixP = indexRef(myEmail()).then((r) => F.getDoc(r)).then((ix) => (ix.exists() ? ix.data().gids || [] : [])).catch(() => []);
  const [snaps, gids] = await Promise.all([Promise.all(qs.map((q) => q.catch(() => null))), ixP]);
  const seen = {}; snaps.forEach((snap) => snap && snap.forEach((d) => (seen[d.id] = { id: d.id, ...d.data() })));
  await Promise.all(gids.filter((g) => !seen[g]).map(async (g) => { try { const d = await F.getDoc(F.doc(db, 'orgs', g)); if (d.exists()) seen[g] = { id: g, ...d.data() }; } catch {} }));
  if (user.isAnonymous) Object.keys(seen).forEach((g) => { if (seen[g].ownerEmail !== myEmail()) delete seen[g]; });
  Object.keys(seen).filter((g) => !gids.includes(g)).forEach((g) => addToIndex(myEmail(), g).catch(() => {}));
  const full = Object.values(seen).filter((o) => !o.deleted);
  full.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  const list = full.map((o) => ({ id: o.id, title: o.title, n: o.msgs.length, s: Object.values(o.sent || {}).filter(Boolean).length }));
  store.set(ck, list);
  if (JSON.stringify(list) !== JSON.stringify(cached)) render(list);
}
async function pageOrgGroup(gid, aba) {
  checkDev();
  if (!user || (user.isAnonymous && !myEmail())) { app.innerHTML = `${backLink('./', 'Início')}<h1>Entrar</h1>${loginCard()}`; bindLogin(location.search); return; }
  const [o, group, wishes] = await Promise.all([F.getDoc(F.doc(db, 'orgs', gid)).then((s) => (s.exists() ? s.data() : null)).catch(() => null), getGroup(gid), getWishes(gid)]);
  if (!o || o.deleted || !group) return fail('Não encontrei esse amigo secreto.');
  setDecor(themeOf(group));
  const sent = o.sent || {}; const G = encodeURIComponent(gid);
  const done = group.names.filter((n) => hasWish(wishes[n])).length;
  const nSent = Object.values(sent).filter(Boolean).length;
  const tab = ['cadastro', 'lista'].includes(aba) ? aba : 'envio';
  const viaDev = isDev() && !ownsOrg(o);
  const head = `${backLink(viaDev ? '?p=dev' : '?p=org', viaDev ? 'Painel dev' : 'Meus amigos secretos')}
  <h1>${titleHTML(group.title)}</h1><p class="soft">${info(group)}${group.value ? ` · até R$&nbsp;${esc(group.value)}` : ''} <a class="link inline" href="?p=org&g=${G}&editar=1">Editar</a></p>
  ${tabs([['back', viaDev ? 'Painel' : 'Sorteios', viaDev ? '?p=dev' : '?p=org', viaDev ? 'chart' : 'list'], ['envio', `Envio <small>${nSent}/${o.msgs.length}</small>`, `?p=org&g=${G}`, 'send'], ['cadastro', 'Cadastro', `?p=org&g=${G}&aba=cadastro`, 'edit'], ['lista', `Presentes <small>${done}</small>`, `?p=org&g=${G}&aba=lista`, 'gift']], tab)}`;

  if (tab === 'lista') {
    app.innerHTML = head + `<section class="card"><h2>Presentes por pessoa</h2><p class="soft small" style="margin:6px 0 0">${done} de ${group.names.length} já colocaram</p>${bar(done, group.names.length)}${wishList(group, wishes)}</section>`;
    return;
  }
  if (tab === 'cadastro') {
    app.innerHTML = head + `<section class="card"><h2>Cadastro de presentes</h2><p class="soft small" style="margin:6px 0 0">Toque em alguém pra cadastrar ou corrigir os presentes por essa pessoa, como os da vovó ou de uma criança.</p>${bar(done, group.names.length)}
      <div class="acc">${group.names.map((n, i) => `<details><summary><span>${esc(n)}</span>${hasWish(wishes[n]) ? `<span class="chip ok">${ICON.check} pronto</span>` : '<span class="chip">pendente</span>'}</summary>
        <form data-n="${esc(n)}" data-i="${i}">${wishFields('c' + i + '_', wishes[n])}<button class="btn full" style="margin-top:14px">Salvar presentes de ${esc(n)}</button></form></details>`).join('')}</div></section>`;
    app.querySelectorAll('form[data-n]').forEach((f) => f.addEventListener('submit', async (e) => { e.preventDefault(); try { if (await saveWish(gid, f.dataset.n, 'c' + f.dataset.i + '_')) pageOrgGroup(gid, 'cadastro'); } catch { toast('Não deu pra salvar'); } }));
    return;
  }
  const groupMsg = `🎁 Amigo secreto ${group.title}! Quem quiser, coloque aqui os 3 presentes que quer ganhar e veja a lista de todo mundo: ${BASE}?g=${G}${group.place || group.mapLink ? `\n📍 Como chegar: ${mapsUrl(group)}` : ''}`;
  const criado = Q.has('criado') ? `<div class="note" style="background:light-dark(#E3F1E8,#21402F)"><b>Sorteio feito!</b> Agora é só mandar cada link no privado. Já tem um convite pronto pro grupo aqui embaixo 👇</div>` : '';
  app.innerHTML = head + criado + (Q.has('criado') ? inviteCard() : '') + `<div class="note"><b>Não toque nos links dos outros</b>, senão você descobre quem a pessoa tirou.</div>
  <section class="card"><h2>Mande no privado</h2><p class="soft small" style="margin:6px 0 0"><span id="cnt">${nSent}</span> de ${o.msgs.length} enviados</p><div id="pb">${bar(nSent, o.msgs.length)}</div>
  <ul class="plist">${o.msgs.map((m, i) => { const kid = /\(p(or|elo|ela) /.test(m.to); const [who, by] = kid ? [m.to.replace(/^.*\(p(?:or|elo|ela) (.*)\)$/, '$1'), m.to.replace(/\s*\(.*$/, '')] : [m.to, '']; return `<li class="prow ${sent[i] ? 'done' : ''}" data-row="${i}">
    <span class="av" aria-hidden="true">${esc(who.trim().charAt(0).toUpperCase())}</span>
    <span class="pn"><b>${esc(who)}</b><small>${by ? `mandar pra ${esc(by)}` : sent[i] ? 'enviado' : 'não enviado'}</small></span>
    <button class="ib" data-copy="${i}" aria-label="Copiar mensagem de ${esc(who)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg></button>
    <a class="ib" href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="Abrir link de ${esc(who)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg></a>
    <label class="tick" aria-label="Marcar ${esc(who)} como enviado"><input type="checkbox" data-sent="${i}" ${sent[i] ? 'checked' : ''}><span>${ICON.check}</span></label></li>`; }).join('')}</ul>
  <p class="soft small" style="margin:12px 0 0">Toque em copiar e cole no WhatsApp da pessoa. Já marca como enviado.</p></section>
  <section class="card"><h2>Mensagem pro grupo <span class="soft small" style="font-family:Inter">(opcional)</span></h2><p class="msg small">${esc(groupMsg)}</p><button class="btn alt" id="copyGroup">Copiar mensagem do grupo</button></section>${Q.has('criado') ? '' : inviteCard()}`;
  bindInvite(group);
  const setSent = async (i, val) => {
    sent[i] = val; const c = app.querySelector(`[data-sent="${i}"]`); if (c) { c.checked = val; const row = c.closest('.prow'); row.classList.toggle('done', val); const sm = row.querySelector('.pn small'); if (!/mandar pra/.test(sm.textContent)) sm.textContent = val ? 'enviado' : 'não enviado'; }
    const n = Object.values(sent).filter(Boolean).length; $('#cnt').textContent = n; $('#pb').innerHTML = bar(n, o.msgs.length);
    try { await F.updateDoc(F.doc(db, 'orgs', gid), { sent }); } catch { toast('Não deu pra salvar a marcação'); }
  };
  app.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) { const m = o.msgs[b.dataset.copy]; copy(m.text + '\n' + m.url, 'Mensagem copiada!'); if (!sent[b.dataset.copy]) setSent(b.dataset.copy, true); } });
  $('#copyGroup').addEventListener('click', () => copy(groupMsg));
  app.addEventListener('change', (e) => { const c = e.target.closest('[data-sent]'); if (c) setSent(c.dataset.sent, c.checked); });
}

// ---------- Convite automático (desenhado no próprio aparelho, sem IA) ----------
// Temas do convite: cores e enfeites
const THEMES = {
  natal: { name: 'Natal', bg: '#F7F5F0', t1: '#1F4D3A', t2: '#C8372D', soft: '#4A524D', lbl: '#6B716D', ink: '#1D2420', line: '#D9D5CC', top: 'lights', side: 'xmas' },
  aniversario: { name: 'Aniversário', bg: '#FFF6EE', t1: '#3D2A6B', t2: '#E0457B', soft: '#5B5068', lbl: '#7A6F86', ink: '#2A2235', line: '#EADCE6', top: 'bunting', colors: ['#E0457B', '#F2B035', '#4BB3C9', '#7A5AE0'], side: 'balloons' },
  reveillon: { name: 'Réveillon', bg: '#121C33', t1: '#F5E9C8', t2: '#E2B44F', soft: '#C9CFDD', lbl: '#9AA3B8', ink: '#FFFFFF', line: '#2C3A5A', top: 'stars', side: 'fireworks' },
  junina: { name: 'Festa junina', bg: '#FFF4E0', t1: '#7A3B12', t2: '#D9432B', soft: '#6B5040', lbl: '#8C705C', ink: '#3A2416', line: '#EBD9BE', top: 'bunting', colors: ['#D9432B', '#2E8B57', '#F2B035', '#2F6FB0', '#E0457B'], side: 'balao' },
  festa: { name: 'Festa', bg: '#F3F1FA', t1: '#1E2A5A', t2: '#E2674A', soft: '#4F5470', lbl: '#737891', ink: '#1B2040', line: '#DDDAEC', top: 'confetti', colors: ['#E2674A', '#2BA59A', '#F2B035', '#6C5CE7'], side: 'burst' },
};
const guessTheme = (t) => { t = String(t || '').toLowerCase(); if (/natal|christmas|noel/.test(t)) return 'natal'; if (/anivers|bday|parab/.test(t)) return 'aniversario'; if (/r[eé]veillon|ano novo|virada/.test(t)) return 'reveillon'; if (/junin|arrai|s[aã]o jo[aã]o/.test(t)) return 'junina'; return 'festa'; };
const themeOf = (g) => THEMES[g.theme] ? g.theme : guessTheme(g.title);

async function drawInvite(g, opt = {}) {
  const t = g.title; const T = THEMES[themeOf(g)];
  try { await Promise.all([document.fonts.load('600 120px Fraunces'), document.fonts.load('italic 500 120px Fraunces'), document.fonts.load('600 30px Inter'), document.fonts.load('500 30px Inter')]); } catch {}
  const W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const SERIF = 'Fraunces, Georgia, serif', SANS = 'Inter, system-ui, sans-serif';
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  x.fillStyle = T.bg; x.fillRect(0, 0, W, H);
  // ---- enfeite do topo
  if (T.top === 'lights') {
    x.strokeStyle = '#3B3B3B'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 10);
    for (let s = 0; s < 4; s++) x.quadraticCurveTo(s * 270 + 135, 64, s * 270 + 270, 10); x.stroke();
    const cols = ['#C8372D', '#2F6B4F', '#D9A13B'];
    for (let s = 0; s < 4; s++) [[67, 30], [135, 37], [202, 30]].forEach(([bx, by], i) => { const X = s * 270 + bx; x.fillStyle = '#3B3B3B'; x.fillRect(X - 4, by - 2, 8, 9); x.fillStyle = cols[(s * 3 + i) % 3]; x.beginPath(); x.ellipse(X, by + 20, 10, 15, 0, 0, Math.PI * 2); x.fill(); });
  } else if (T.top === 'bunting') {
    x.strokeStyle = T.ink; x.globalAlpha = .5; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(540, 70, 1080, 14); x.stroke(); x.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const X = 20 + i * 66, tt = X / 1080, Y = 14 * (1 - tt) * (1 - tt) + 2 * 70 * tt * (1 - tt) + 14 * tt * tt; x.fillStyle = T.colors[i % T.colors.length]; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 52, Y + 2); x.lineTo(X + 26, Y + 52); x.closePath(); x.fill(); }
  } else if (T.top === 'stars') {
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(245,233,200,${0.25 + rnd() * .6})`; x.beginPath(); x.arc(rnd() * W, rnd() * 130, 1 + rnd() * 2.2, 0, Math.PI * 2); x.fill(); }
  } else if (T.top === 'confetti') {
    for (let i = 0; i < 70; i++) { x.save(); x.translate(rnd() * W, rnd() * 120); x.rotate(rnd() * 3); x.fillStyle = T.colors[i % T.colors.length]; x.fillRect(-7, -3, 14, 6); x.restore(); }
  }
  // ---- enfeite do lado direito
  const P = (d, color, ox, oy, sc) => { x.save(); x.translate(ox, oy); x.scale(sc, sc); x.fillStyle = color; x.fill(new Path2D(d)); x.restore(); };
  if (T.side === 'xmas') {
    [['M56,56 L38,106 L48,100 L54,112 L64,60Z', '#A82E25'], ['M64,56 L82,106 L72,100 L66,112 L56,60Z', '#A82E25'], ['M60,50 C30,18 6,28 12,52 C18,74 46,66 60,50Z', '#C8372D'], ['M60,50 C90,18 114,28 108,52 C102,74 74,66 60,50Z', '#C8372D'], ['M57,41 h6 a6,6 0 0 1 6,6 v8 a6,6 0 0 1 -6,6 h-6 a6,6 0 0 1 -6,-6 v-8 a6,6 0 0 1 6,-6Z', '#9E2A22']].forEach(([d, col]) => P(d, col, 820, 120, 1.25));
    x.save(); x.translate(845, 330); x.scale(1.05, 1.05); x.strokeStyle = '#2F6B4F'; x.lineWidth = 4; x.lineCap = 'round'; x.stroke(new Path2D('M50,34 L22,12 M50,34 L38,4 M50,34 L62,4 M50,34 L78,12 M50,34 L12,28 M50,34 L88,28'));
    x.fillStyle = '#8A5A3B'; x.fill(new Path2D('M50,30 C76,30 84,72 72,102 C65,120 35,120 28,102 C16,72 24,30 50,30Z'));
    x.strokeStyle = '#C49068'; x.lineWidth = 3; x.stroke(new Path2D('M30,52 Q40,62 50,52 Q60,62 70,52 M27,70 Q38,80 50,70 Q62,80 73,70 M29,88 Q39,98 50,88 Q61,98 71,88'));
    x.fillStyle = '#C8372D'; [[40, 28], [52, 23], [62, 30]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 6, 0, Math.PI * 2); x.fill(); }); x.restore();
  } else if (T.side === 'balloons') {
    [[880, 230, T.colors[0]], [960, 300, T.colors[2]], [860, 360, T.colors[1]]].forEach(([bx, by, col]) => {
      x.strokeStyle = T.lbl; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by + 62); x.bezierCurveTo(bx - 20, by + 120, bx + 20, by + 160, bx - 10, by + 220); x.stroke();
      x.fillStyle = col; x.beginPath(); x.ellipse(bx, by, 48, 60, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(bx - 8, by + 66); x.lineTo(bx + 8, by + 66); x.lineTo(bx, by + 56); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(bx - 16, by - 22, 10, 18, -.5, 0, Math.PI * 2); x.fill();
    });
  } else if (T.side === 'fireworks') {
    [[900, 220, 90, '#E2B44F'], [990, 380, 60, '#F5E9C8'], [830, 420, 50, '#E2674A']].forEach(([fx, fy, r, col]) => { x.strokeStyle = col; x.lineWidth = 3; x.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.beginPath(); x.moveTo(fx + Math.cos(a) * r * .35, fy + Math.sin(a) * r * .35); x.lineTo(fx + Math.cos(a) * r, fy + Math.sin(a) * r); x.stroke(); } x.fillStyle = col; x.beginPath(); x.arc(fx, fy, 5, 0, Math.PI * 2); x.fill(); });
  } else if (T.side === 'balao') {
    x.save(); x.translate(880, 180);
    const cols = T.colors;
    x.fillStyle = cols[0]; x.beginPath(); x.moveTo(0, 0); x.lineTo(70, 90); x.lineTo(0, 230); x.lineTo(-70, 90); x.closePath(); x.fill();
    x.fillStyle = cols[2]; x.beginPath(); x.moveTo(0, 0); x.lineTo(35, 90); x.lineTo(0, 230); x.lineTo(-35, 90); x.closePath(); x.fill();
    x.fillStyle = cols[1]; x.fillRect(-70, 84, 140, 12);
    x.strokeStyle = T.lbl; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 230); x.lineTo(0, 270); x.stroke(); x.restore();
  } else if (T.side === 'burst') {
    x.save(); x.translate(900, 290); x.fillStyle = T.colors[2];
    x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 60 : 120; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
    x.fillStyle = T.colors[0]; x.beginPath(); x.arc(0, 0, 42, 0, Math.PI * 2); x.fill(); x.restore();
  }
  // ---- rótulo (encolhe e quebra em até 2 linhas pra não bater no enfeite)
  const label = [...(g.extras || '').split(/[,;·]+/).map((e) => e.trim()).filter(Boolean), 'Amigo secreto'].join(' · ').toUpperCase();
  const LBL_W = 640; let lfs = 26, lLines = [label];
  const spacing = (px) => { if ('letterSpacing' in x) x.letterSpacing = px; };
  const wrapText = (txt, maxW) => { const out = []; let cur = ''; for (const w of txt.split(/\s+/)) { const tt = cur ? cur + ' ' + w : w; if (x.measureText(tt).width > maxW && cur) { out.push(cur); cur = w; } else cur = tt; } if (cur) out.push(cur); return out; };
  for (; lfs >= 18; lfs -= 1) { x.font = `600 ${lfs}px ${SANS}`; spacing(lfs >= 22 ? '5px' : '3px'); if (x.measureText(label).width <= LBL_W) { lLines = [label]; break; } lLines = wrapText(label, LBL_W); if (lLines.length <= 2 && lfs <= 22) break; }
  x.fillStyle = T.t2; x.strokeStyle = T.t2; x.lineWidth = 3; x.lineCap = 'round';
  x.stroke(new Path2D('M110,160 v28 M96,174 h28 M100,164 l20,20 M120,164 l-20,20'));
  lLines.slice(0, 2).forEach((ln, i) => x.fillText(ln, 140, 184 + i * (lfs + 12)));
  spacing('0px');
  const titleTop = 184 + (Math.min(lLines.length, 2) - 1) * (lfs + 12) + 26;
  x.font = `italic 500 30px ${SERIF}`; const noteLines = g.note ? wrapText(g.note, 680).slice(0, 2) : [];
  const belowH = 70 + noteLines.length * 40;
  // ---- título (última palavra em destaque): encolhe pela largura e pela altura
  const words = String(t).trim().split(/\s+/); const l2 = words.length > 1 ? words.pop() : ''; const l1 = words.join(' ');
  const maxW = 660; const maxH = 730 - titleTop - belowH; let fs = 132, l1Lines = [l1];
  const tryFs = (f, maxLines1) => {
    x.font = `600 ${f}px ${SERIF}`; const ls = l1 ? wrapText(l1, maxW) : [];
    const wideWord = Math.max(...l1.split(/\s+/).map((w) => x.measureText(w).width), 0);
    x.font = `italic 500 ${f}px ${SERIF}`; const w2 = l2 ? x.measureText(l2).width : 0;
    const n = ls.length + (l2 ? 1 : 0);
    return wideWord <= maxW && w2 <= maxW && ls.length <= maxLines1 && n * f * 1.04 <= maxH ? ls : null;
  };
  let found = null, f;
  for (f = 132; f >= 84; f -= 3) { found = tryFs(f, 1); if (found) break; }
  if (!found) for (f = 132; f > 40; f -= 3) { found = tryFs(f, 2); if (found) break; }
  if (found) { fs = f; l1Lines = found; } else { fs = 40; x.font = `600 ${fs}px ${SERIF}`; l1Lines = wrapText(l1, maxW).slice(0, 2); }
  let ty = titleTop;
  x.fillStyle = T.t1; l1Lines.forEach((ln) => { ty += fs; x.font = `600 ${fs}px ${SERIF}`; x.fillText(ln, 96, ty); });
  if (l2) { ty += fs; x.fillStyle = T.t2; x.font = `italic 500 ${fs}px ${SERIF}`; x.fillText(l2, 96, ty); }
  const y = ty + 64;
  x.fillStyle = T.soft; x.font = `500 32px ${SANS}`; x.fillText(g.value ? `Troca de presentes de até R$ ${g.value}` : 'Troca de presentes', 96, y);
  x.font = `italic 500 30px ${SERIF}`; x.fillStyle = T.t1; noteLines.forEach((ln, i) => x.fillText(ln, 96, y + 54 + i * 40));
  // ---- informações
  const top = 760; x.fillStyle = T.line; x.fillRect(96, top, W - 192, 2);
  const lab = (txt, lx, ly) => { x.fillStyle = T.lbl; x.font = `600 20px ${SANS}`; spacing('3px'); x.fillText(txt, lx, ly); spacing('0px'); };
  const cell = (label, val, cx, cy) => { lab(label, cx, cy); x.fillStyle = T.t2; x.font = `600 40px ${SANS}`; x.fillText(val, cx, cy + 50); };
  let cx = 96; const fmtD = g.date ? fmtDate(g.date) : '';
  if (fmtD) { cell('DATA', fmtD, cx, top + 50); cx += 220; }
  if (g.time) { cell('HORÁRIO', g.time, cx, top + 50); cx += 220; }
  if (!fmtD && !g.time) cell('QUANDO', 'Em breve', cx, top + 50);
  if (g.place) {
    lab('LOCAL', 96, top + 150);
    x.fillStyle = T.ink; let pfs = 32, lines; for (; pfs >= 22; pfs -= 2) { x.font = `500 ${pfs}px ${SANS}`; lines = wrapText(g.place, W - 192); if (lines.length <= 2) break; } if (lines.length > 2) { lines = lines.slice(0, 2); lines[1] = lines[1].replace(/\s*\S*$/, '') + '…'; } lines.forEach((ln, i) => x.fillText(ln, 96, top + 192 + i * (pfs + 10)));
    if (opt.pdf) { const ly = top + 192 + lines.length * (pfs + 10) + 22; x.fillStyle = T.t2; x.font = `700 26px ${SANS}`; x.fillText('Toque aqui pra abrir no mapa  ›', 96, ly); opt.linkArea = { x: 80, y: top + 120, w: W - 160, h: ly - top - 100 }; }
  }
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

function inviteCard() {
  return `<section class="card" id="inv"><h2>Convite pronto</h2><p class="soft small" style="margin:6px 0 0">Imagem com o título, data, horário, local, valor e o que vai ter na festa. Pra mudar algo, edite o sorteio.</p><div id="invout"><div class="aiph"><span>Montando o convite…</span></div></div>
    <div class="row" style="margin-top:12px"><a class="btn" id="invdl" download="convite-amigo-secreto.png" hidden>Baixar imagem</a><button class="btn alt" id="invsh" hidden>Compartilhar imagem</button></div>
    <div id="pdfbox" hidden><p class="soft small" style="margin:14px 0 8px">Na imagem o endereço não é clicável. No <b>PDF</b>, quem tocar no local abre o mapa.</p><div class="row"><button class="btn alt" id="pdfdl">Baixar PDF com link do mapa</button><button class="btn alt" id="pdfsh" hidden>Compartilhar PDF</button></div></div></section>`;
}
async function bindInvite(group) {
  if (!$('#invout')) return; const title = group.title;
  const blob = await drawInvite(group); if (!blob) return;
  const url = URL.createObjectURL(blob);
  $('#invout').innerHTML = `<img class="aiimg" src="${url}" alt="Convite de ${esc(title)}">`;
  const dl = $('#invdl'); dl.href = url; dl.hidden = false;
  const file = new File([blob], 'convite-amigo-secreto.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { const sh = $('#invsh'); sh.hidden = false; sh.addEventListener('click', () => navigator.share({ files: [file], text: `🎁 Amigo secreto ${title}!` }).catch(() => {})); }
  if (group.place || group.mapLink) {
    $('#pdfbox').hidden = false;
    let pdfFile = null;
    const makePdf = async () => {
      if (pdfFile) return pdfFile;
      if (!window.jspdf) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; sc.onload = ok; sc.onerror = no; document.head.append(sc); });
      const opt = { pdf: true }; const b = await drawInvite(group, opt);
      const dataUrl = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
      const doc = new window.jspdf.jsPDF({ unit: 'px', format: [1080, 1080], hotfixes: ['px_scaling'] });
      doc.addImage(dataUrl, 'PNG', 0, 0, 1080, 1080);
      if (opt.linkArea) doc.link(opt.linkArea.x, opt.linkArea.y, opt.linkArea.w, opt.linkArea.h, { url: mapsUrl(group) });
      pdfFile = new File([doc.output('blob')], 'convite-amigo-secreto.pdf', { type: 'application/pdf' });
      return pdfFile;
    };
    $('#pdfdl').addEventListener('click', async (e) => { const bt = e.currentTarget; bt.disabled = true; bt.textContent = 'Gerando PDF…'; try { const f = await makePdf(); const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); } catch { toast('Não deu pra gerar o PDF'); } bt.disabled = false; bt.textContent = 'Baixar PDF com link do mapa'; });
    if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] })) { const ps = $('#pdfsh'); ps.hidden = false; ps.addEventListener('click', async () => { try { const f = await makePdf(); await navigator.share({ files: [f], text: `🎁 Amigo secreto ${title}!` }); } catch {} }); }
  }
}

const themePicker = (sel) => `<label>Tema da festa</label><div class="themes" role="radiogroup">${Object.entries(THEMES).map(([k, v]) => `<label class="th"><input type="radio" name="theme" value="${k}" ${k === sel ? 'checked' : ''}><span style="--a:${UI[k][1]};--b:${UI[k][0]}">${esc(v.name)}</span></label>`).join('')}</div>`;
function bindThemePicker(auto) {
  let touched = !auto; app.querySelectorAll('input[name=theme]').forEach((r) => r.addEventListener('change', () => { touched = true; setDecor(r.value); }));
  const t = $('#t'); if (t) t.addEventListener('input', () => { if (touched) return; const k = guessTheme(t.value); const r = app.querySelector(`input[name=theme][value=${k}]`); if (r && !r.checked) { r.checked = true; setDecor(k); } });
}
const cleanLink = (v) => { v = String(v || '').trim(); return /^https:\/\/[^\s]+$/i.test(v) ? v.slice(0, 500) : ''; };
const pickedTheme = () => app.querySelector('input[name=theme]:checked')?.value || 'festa';

function pageCreate() {
  if (!user || (user.isAnonymous && !myEmail())) { app.innerHTML = homeNav('org') + `${backLink('./', 'Início')}<h1>Área do <em>organizador</em></h1>${loginCard()}`; bindLogin('?p=org&novo=1'); return; }
  const people = [{ n: '' }, { n: '' }, { n: '' }]; const fixed = [];
  app.innerHTML = orgNav('criar') + `${backLink('?p=org', 'Meus amigos secretos')}<h1>Novo amigo <em>secreto</em></h1><p class="soft">3 passos e pronto. Ninguém vê quem tirou quem, nem você.</p>
  <form id="cf">
  <section class="card"><h2><span class="num">1</span> O evento</h2>
    <label for="t">Título</label><input id="t" required placeholder="Ex.: Natal da Família Silva, Aniversário da Ana…">
    ${themePicker('festa')}
    <div class="grid2"><div><label for="d">Data</label><input id="d" type="date"></div><div><label for="h">Horário</label><input id="h" placeholder="21h"></div></div>
    <label for="p">Local</label><input id="p" placeholder="Endereço ou nome do lugar">
    <label for="ml">Link da localização <span class="soft">(opcional)</span></label><input id="ml" type="url" inputmode="url" placeholder="Cole o link do Google Maps">
    <p class="soft small" style="margin:6px 0 0">Sem link, os botões de Maps, Waze e Uber usam o endereço acima.</p>
    <label for="v">Valor do presente (R$)</label><input id="v" inputmode="numeric" placeholder="50">
    <label for="x">O que mais vai ter? <span class="soft">(opcional)</span></label><input id="x" maxlength="60" placeholder="Ex.: Jantar, Bingo">
    <label for="nt">Recado <span class="soft">(opcional)</span></label><input id="nt" maxlength="90" placeholder="Ex.: Bora fechar o ano juntos!"></section>
  <section class="card"><h2><span class="num">2</span> Participantes <span class="soft small" id="pc" style="font-family:Inter"></span></h2><p class="soft small" style="margin:6px 0 0">Criança sem celular? Marque “Criança” e escolha quem recebe o link e compra o presente por ela.</p><div id="ppl"></div>
    <button type="button" class="btn alt" id="add" style="margin-top:12px">+ Adicionar pessoa</button></section>
  <section class="card"><h2><span class="num">3</span> Pares fixos <span class="soft small" style="font-family:Inter">(opcional)</span></h2><p class="soft small" style="margin:6px 0 0">Ex.: alguém que já comprou o presente e precisa continuar com a mesma pessoa.</p><div id="fx"></div>
    <button type="button" class="btn alt" id="addf" style="margin-top:12px">+ Adicionar par fixo</button></section>
  <button class="btn full big" style="margin-top:24px" id="go">Sortear e gerar links</button></form>`;
  const names = () => people.map((p) => p.n.trim()).filter(Boolean);
  const renderP = () => {
    const ns = names(); $('#pc').textContent = ns.length ? `· ${ns.length}` : '';
    $('#ppl').innerHTML = people.map((p, i) => `<div class="person"><input aria-label="Nome ${i + 1}" data-n="${i}" value="${esc(p.n)}" placeholder="Nome"><label class="chk"><input type="checkbox" data-k="${i}" ${p.kid ? 'checked' : ''}> Criança</label><button type="button" class="x" data-del="${i}" aria-label="Remover">×</button>
      ${p.kid ? `<div class="kid"><span class="soft small">Responsável:</span><select data-r="${i}"><option value="">Escolha…</option>${ns.filter((x) => x !== p.n.trim()).map((x) => `<option ${x === p.resp ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>` : ''}</div>`).join('');
  };
  const renderF = () => {
    const ns = names(); const opt = (sel) => `<option value="">Escolha…</option>${ns.map((x) => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
    $('#fx').innerHTML = fixed.map((f, i) => `<div class="row" style="margin-top:10px"><select data-fa="${i}" style="flex:1">${opt(f.a)}</select><span class="soft">tira</span><select data-fb="${i}" style="flex:1">${opt(f.b)}</select><button type="button" class="x" data-fdel="${i}" aria-label="Remover">×</button></div>`).join('');
  };
  renderP(); renderF(); bindThemePicker(true);
  $('#ppl').addEventListener('input', (e) => { const i = e.target.dataset.n; if (i != null) people[i].n = e.target.value; });
  $('#ppl').addEventListener('change', (e) => { const d = e.target.dataset; if (d.n != null) { renderP(); renderF(); } if (d.k != null) { people[d.k].kid = e.target.checked; renderP(); } if (d.r != null) people[d.r].resp = e.target.value; });
  $('#ppl').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.n != null) { e.preventDefault(); people.push({ n: '' }); renderP(); renderF(); $(`[data-n="${people.length - 1}"]`).focus(); } });
  $('#ppl').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d) { people.splice(d.dataset.del, 1); renderP(); renderF(); } });
  $('#add').addEventListener('click', () => { people.push({ n: '' }); renderP(); $(`[data-n="${people.length - 1}"]`).focus(); });
  $('#addf').addEventListener('click', () => { fixed.push({}); renderF(); });
  $('#fx').addEventListener('change', (e) => { const d = e.target.dataset; if (d.fa != null) fixed[d.fa].a = e.target.value; if (d.fb != null) fixed[d.fb].b = e.target.value; });
  $('#fx').addEventListener('click', (e) => { const d = e.target.closest('[data-fdel]'); if (d) { fixed.splice(d.dataset.fdel, 1); renderF(); } });

  $('#cf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const list = people.map((p) => ({ n: p.n.trim(), kid: !!p.kid, resp: p.kid ? (p.resp || '') : '' })).filter((p) => p.n);
    const ns = list.map((p) => p.n);
    if (ns.length < 3) return toast('Precisa de pelo menos 3 pessoas');
    if (new Set(ns).size !== ns.length) return toast('Tem nome repetido');
    if (ns.some((n) => /[\/|]/.test(n))) return toast('Nome não pode ter / ou |');
    if (list.some((p) => p.kid && !ns.includes(p.resp))) return toast('Escolha o responsável de cada criança');
    const fx = {}; for (const f of fixed) { if (!f.a || !f.b) continue; if (f.a === f.b) return toast('Par fixo com a mesma pessoa'); if (fx[f.a]) return toast(`${f.a} está em dois pares fixos`); fx[f.a] = f.b; }
    const res = draw(list, fx); if (!res) return toast('Não dá pra sortear com essas regras');
    const btn = $('#go'); btn.disabled = true; btn.textContent = 'Sorteando…';
    const title = $('#t').value.trim(); const g = randId(10);
    const msgs = list.map((p) => {
      const code = encodeResult(`${p.n}|${res[p.n]}${p.kid ? '|kid' : ''}`); const url = `${BASE}?g=${g}#${code}`;
      const text = p.kid ? `Oi ${p.resp}! Esse é o amigo secreto de ${p.n} 🎁 Toca no link pra descobrir quem foi sorteado (não deixa ver antes, hein!):`
        : `Oi ${p.n}! Chegou seu amigo secreto ${title} 🎁 Toca no link pra descobrir quem você tirou. Não conta pra ninguém!`;
      return { to: p.kid ? `${p.resp} (por ${p.n})` : p.n, text, url };
    });
    try {
      const batch = F.writeBatch(db);
      batch.set(F.doc(db, 'groups', g), { title, date: $('#d').value, time: $('#h').value.trim(), place: $('#p').value.trim(), value: $('#v').value.trim(), extras: $('#x').value.trim(), note: $('#nt').value.trim(), theme: pickedTheme(), mapLink: cleanLink($('#ml').value), names: ns, createdAt: F.serverTimestamp() });
      batch.set(F.doc(db, 'orgs', g), { ownerUid: user.uid, ownerEmail: myEmail(), title, msgs, sent: {}, createdAt: F.serverTimestamp() });
      batch.set(await indexRef(myEmail()), { email: myEmail(), gids: F.arrayUnion(g) }, { merge: true });
      await batch.commit(); location.href = `?p=org&g=${g}&criado=1`;
    } catch (err) { console.error(err); toast('Não deu pra salvar, tenta de novo'); btn.disabled = false; btn.textContent = 'Sortear e gerar links'; }
  });
}

// Link de organizador antigo (antes do login): permite trazer pro perfil
async function pageLegacyAdmin(aid) {
  const s = await F.getDoc(F.doc(db, 'admin', aid)); if (!s.exists()) return fail('Não encontrei esse link de organizador.');
  const a = s.data();
  const mine = store.get('as-mine', []).filter((x) => x.a !== aid); mine.unshift({ a: aid, t: a.title }); store.set('as-mine', mine);
  const here = `?admin=${encodeURIComponent(aid)}`;
  app.innerHTML = `${backLink('?p=org', 'Área do organizador')}<h1>${titleHTML(a.title)}</h1>
  <section class="card"><h2>Trazer pro seu perfil</h2><p class="soft">Este sorteio foi criado antes do login. Traga ele pro seu perfil de organizador, com os mesmos links e marcações.</p>
  ${user && myEmail() ? `<button class="btn full" id="claim">Trazer pro meu perfil (${esc(myEmail())})</button>` : ''}</section>${user && myEmail() ? '' : loginCard()}`;
  if (!user || !myEmail()) { bindLogin(here); return; }
  $('#claim').addEventListener('click', async () => {
    try {
      let exists = false; try { exists = (await F.getDoc(F.doc(db, 'orgs', a.g))).exists(); } catch { exists = false; }
      if (!exists) await F.setDoc(F.doc(db, 'orgs', a.g), { ownerUid: user.uid, ownerEmail: myEmail(), title: a.title, msgs: a.msgs, sent: a.sent || {}, createdAt: F.serverTimestamp(), legacyAdmin: aid });
      await addToIndex(myEmail(), a.g).catch(() => {});
      store.set('as-mine', store.get('as-mine', []).filter((x) => x.a !== aid));
      location.href = `?p=org&g=${encodeURIComponent(a.g)}`;
    } catch (err) {
      console.error(err);
      let taken = false; try { taken = !(await F.getDoc(F.doc(db, 'orgs', a.g))).exists(); } catch { taken = true; }
      toast(err.code === 'permission-denied' ? 'O Firebase recusou: confira se as regras novas foram publicadas e o login Anônimo está ativo' : 'Não deu pra trazer: ' + (err.code || 'erro'));
    }
  });
}

// ---------- Desenvolvedor ----------
async function pageDev() {
  await checkDev();
  if (!user) { app.innerHTML = homeNav('dev') + `${backLink('./', 'Início')}<h1>Área do <em>desenvolvedor</em></h1>${devLoginCard()}`; bindDevLogin(); return; }
  if (user.isAnonymous) { app.innerHTML = homeNav('dev') + `${backLink('./', 'Início')}<h1>Área do <em>desenvolvedor</em></h1>${devLoginCard()}`; bindDevLogin(); return; }
  if (!user.emailVerified) return fail('Confirme seu e-mail pelo link que enviamos e entre de novo.');
  if (!isDev()) return fail(`A área do desenvolvedor é só pro criador do projeto. Você entrou como ${user.email}.`);
  const [gs, os, ad] = await Promise.all([F.getDocs(F.collection(db, 'groups')), F.getDocs(F.collection(db, 'orgs')), F.getDocs(F.collection(db, 'admin'))]);
  const orgs = {}; os.forEach((d) => (orgs[d.id] = d.data()));
  const legacy = {}; ad.forEach((d) => (legacy[d.data().g] = d.id));
  const rows = []; gs.forEach((d) => rows.push({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  const counts = await Promise.all(rows.map((r) => F.getDocs(F.collection(db, 'groups', r.id, 'wishes')).then((s) => { let n = 0; s.forEach((d) => { if (hasWish(d.data())) n++; }); return n; })));
  const owners = new Set(Object.values(orgs).map((o) => o.ownerEmail));
  const totalP = rows.reduce((a, r) => a + r.names.length, 0);
  app.innerHTML = homeNav('dev') + `${backLink('./', 'Início')}<h1>Painel do <em>desenvolvedor</em></h1>${userBox()}
  <div class="stats"><div><b>${rows.length}</b><small>amigos secretos</small></div><div><b>${owners.size}</b><small>organizadores</small></div><div><b>${totalP}</b><small>participantes</small></div><div><b>${counts.reduce((a, b) => a + b, 0)}</b><small>listas de presentes</small></div></div>
  ${rows.map((r, i) => { const o = orgs[r.id]; const sent = o ? Object.values(o.sent || {}).filter(Boolean).length : 0; return `<section class="card"><div class="wh"><h2>${esc(r.title)}</h2><span class="chip">${r.names.length} pessoas</span></div>
    <p class="soft small" style="margin:6px 0 0">${info(r) || 'Sem data'} · organizador: ${o ? esc(o.ownerEmail) : legacy[r.id] ? 'link antigo (sem login)' : '—'}</p>
    <p class="soft small" style="margin:4px 0 0">${o ? `${sent}/${o.msgs.length} links enviados · ` : ''}${counts[i]}/${r.names.length} listas de presentes</p>
    <div class="row" style="margin-top:12px">${o ? `<a class="btn" href="?p=org&g=${encodeURIComponent(r.id)}">Abrir como organizador</a>` : legacy[r.id] ? `<a class="btn" href="?admin=${encodeURIComponent(legacy[r.id])}">Abrir link antigo</a>` : ''}<a class="btn alt" href="?g=${encodeURIComponent(r.id)}&aba=lista">Página pública</a></div></section>`; }).join('') || '<section class="card"><p class="soft" style="margin:0">Nenhum amigo secreto ainda.</p></section>'}`;
  bindLogout();
}

// ---------- Importação (sorteios antigos) ----------
function pageImport() {
  app.innerHTML = `${backLink('?p=org', 'Área do organizador')}<h1>Importar sorteio</h1><p class="soft">Cole aqui os dados de um sorteio já feito. Os links continuam os mesmos.</p>
  <section class="card"><label for="j">Dados</label><textarea id="j" rows="8"></textarea><button class="btn full" id="imp" style="margin-top:14px">Importar</button></section>`;
  $('#imp').addEventListener('click', async () => {
    let d; try { d = JSON.parse($('#j').value); } catch { return toast('Dados inválidos'); }
    if (!user) return toast('Entre como organizador primeiro');
    try {
      const batch = F.writeBatch(db);
      batch.set(F.doc(db, 'groups', d.g), { title: d.title, date: d.date || '', time: d.time || '', place: d.place || '', value: d.value || '', names: d.names, createdAt: F.serverTimestamp() });
      batch.set(F.doc(db, 'orgs', d.g), { ownerUid: user.uid, ownerEmail: myEmail(), title: d.title, msgs: d.msgs, sent: d.sent || {}, createdAt: F.serverTimestamp() });
      await batch.commit(); location.href = `?p=org&g=${encodeURIComponent(d.g)}`;
    } catch { toast('Não deu pra importar (talvez já tenha sido importado)'); }
  });
}

// ---------- Roteamento ----------
(async () => {
  try {
    const p0 = Q.get('p');
    // Telas que não precisam esperar o Firebase aparecem na hora
    if (!Q.has('login') && !Q.has('g') && !Q.has('admin') && !location.search) { app.innerHTML = skeleton(); }
    if (p0 === 'org' && !Q.has('g') && !store.get('as-email', '')) {
      app.innerHTML = homeNav('org') + `${backLink('./', 'Início')}<h1>Área do <em>organizador</em></h1><p class="soft">Digite seu e-mail e já comece a criar. Sem senha.</p>${Q.has('como') ? howTo() : ''}${loginCard()}${Q.has('como') ? '' : howTo()}`;
      fb().catch(() => {}); bindLogin(Q.has('novo') ? '?p=org&novo=1' : '?p=org&novo=1'); return;
    }
    if (p0 === 'part') { pagePartInfo(); return; }
    app.innerHTML = skeleton();
    await fb();
    if (Q.has('login')) return finishEmailLogin();
    const next = store.get('as-next', null);
    if (next && user && !Q.toString()) { store.set('as-next', null); return location.replace(next); }
    const code = location.hash.slice(1); const p = Q.get('p'); const aba = Q.get('aba');
    if (Q.has('admin')) await pageLegacyAdmin(Q.get('admin'));
    else if (Q.has('g') && p === 'org' && Q.has('editar')) await pageEdit(Q.get('g'));
    else if (Q.has('g') && p === 'org') await pageOrgGroup(Q.get('g'), aba);
    else if (Q.has('g') && code) await pageReveal(Q.get('g'), code, aba);
    else if (Q.has('g')) await pageGroup(Q.get('g'), aba);
    else if (p === 'org' && Q.has('novo')) pageCreate();
    else if (p === 'org') await pageOrgHome();
    else if (p === 'dev') await pageDev();
    else if (p === 'part') pagePartInfo();
    else if (Q.has('importar')) pageImport();
    else pageHome();
  } catch (err) {
    console.error(err);
    app.innerHTML = `<h1>Ops</h1><p class="soft">Algo deu errado ao carregar. Atualize a página.</p><p class="soft small">${esc(err.code || err.message || '')}</p>`;
  }
})();
