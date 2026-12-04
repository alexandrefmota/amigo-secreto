import { firebaseConfig } from './config.js';

// Amigos secretos em destaque na página inicial
const FEATURED = [{ title: "Natal dos Faustino's", g: 'natal-faustinos-2026' }];

const $ = (s) => document.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BASE = location.origin + location.pathname;
const params = new URLSearchParams(location.search);
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1600); };

// Luzinhas
{
  const cols = ['#C8372D', '#2F6B4F', '#D9A13B']; let b = '';
  for (let s = 0; s < 4; s++) [[45, 20], [90, 23], [135, 20]].forEach(([x, y], i) => { const X = s * 180 + x; b += `<rect x="${X - 2}" y="${y - 1}" width="4" height="5" fill="#3B3B3B"/><ellipse cx="${X}" cy="${y + 12}" rx="5" ry="8" fill="${cols[(s * 3 + i) % 3]}"/>`; });
  $('#bulbs').innerHTML = b;
}

const BOW = '<svg class="bow" width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><path d="M56,56 L38,106 L48,100 L54,112 L64,60Z" fill="#A82E25"/><path d="M64,56 L82,106 L72,100 L66,112 L56,60Z" fill="#A82E25"/><path d="M60,50 C30,18 6,28 12,52 C18,74 46,66 60,50Z" fill="#C8372D"/><path d="M60,50 C90,18 114,28 108,52 C102,74 74,66 60,50Z" fill="#C8372D"/><rect x="51" y="41" width="18" height="20" rx="6" fill="#9E2A22"/></svg>';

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
let db, F;
async function fb() {
  if (db) return db;
  if (!firebaseConfig) throw new Error('config');
  const v = '10.12.2';
  const [{ initializeApp }, fs] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${v}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${v}/firebase-firestore.js`),
  ]);
  F = fs; db = fs.getFirestore(initializeApp(firebaseConfig)); return db;
}
const getGroup = async (g) => { await fb(); const s = await F.getDoc(F.doc(db, 'groups', g)); return s.exists() ? s.data() : null; };
const getWishes = async (g) => { await fb(); const s = await F.getDocs(F.collection(db, 'groups', g, 'wishes')); const o = {}; s.forEach((d) => (o[d.id] = d.data())); return o; };

// ---------- Organizadores lembrados neste aparelho ----------
const mine = () => { try { return JSON.parse(localStorage.getItem('as-mine') || '[]'); } catch { return []; } };
const remember = (x) => { try { const m = mine().filter((y) => y.a !== x.a); m.unshift(x); localStorage.setItem('as-mine', JSON.stringify(m)); } catch {} };

const fmtDate = (d) => { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${dd}/${m}`; };
const info = (g) => [g.date && fmtDate(g.date), g.time && `às ${g.time}`, g.place].filter(Boolean).map(esc).join(' · ');
const titleHTML = (t) => { const i = t.lastIndexOf(' '); return i > 0 ? `${esc(t.slice(0, i))} <em>${esc(t.slice(i + 1))}</em>` : esc(t); };

function wishesHTML(group, wishes, only) {
  const names = only ? [only] : group.names;
  return names.map((n) => {
    const w = wishes[n];
    return `<div class="wish"><h3>${esc(n)}</h3>${w && w.items?.filter(Boolean).length ? `<ol>${w.items.filter(Boolean).map((i) => `<li>${esc(i)}</li>`).join('')}</ol>` : '<p class="soft small" style="margin:4px 0 0">Ainda não colocou os presentes.</p>'}</div>`;
  }).join('');
}

function wishForm(group, preset) {
  return `<form id="wf">
    ${preset ? `<input type="hidden" id="wn" value="${esc(preset)}">` : `<label for="wn">Seu nome</label><select id="wn" required><option value="">Escolha…</option>${group.names.map((n) => `<option>${esc(n)}</option>`).join('')}</select>`}
    <label for="w1">Opção 1</label><input id="w1" maxlength="120" placeholder="Ex.: um livro, perfume, chinelo nº 38…">
    <label for="w2">Opção 2</label><input id="w2" maxlength="120">
    <label for="w3">Opção 3</label><input id="w3" maxlength="120">
    <button class="btn full" style="margin-top:18px">Salvar meus presentes</button>
  </form>`;
}
function bindWishForm(gid, wishes, after) {
  const f = $('#wf'); if (!f) return;
  const fill = () => { const w = wishes[$('#wn').value]; ['w1', 'w2', 'w3'].forEach((id, i) => ($('#' + id).value = w?.items?.[i] || '')); };
  $('#wn').addEventListener('change', fill); fill();
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#wn').value; if (!name) return toast('Escolha seu nome');
    const items = ['w1', 'w2', 'w3'].map((id) => $('#' + id).value.trim());
    if (!items.some(Boolean)) return toast('Coloque pelo menos uma opção');
    const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Salvando…';
    try { await fb(); await F.setDoc(F.doc(db, 'groups', gid, 'wishes', name), { name, items, updatedAt: F.serverTimestamp() }); toast('Presentes salvos!'); after && after(); }
    catch (err) { toast('Não deu pra salvar, tenta de novo'); }
    b.disabled = false; b.textContent = 'Salvar meus presentes';
  });
}

// ---------- Menu ----------
function tabs(items, active) {
  return `<nav class="tabs" aria-label="Menu">${items.map(([id, label, href]) => `<a href="${href}" ${id === active ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}

// ---------- Páginas ----------
async function pageHome() {
  const m = mine();
  app.innerHTML = `<h1>Amigo <em>secreto</em></h1>
  <p class="soft">Sorteio, links pra mandar no WhatsApp e lista de presentes, tudo num lugar só.</p>
  ${FEATURED.map((f) => `<a class="card" style="display:block;text-decoration:none;color:inherit" href="?g=${encodeURIComponent(f.g)}"><h2 style="color:var(--green)">${titleHTML(f.title)}</h2><p class="soft" style="margin:6px 0 0">Ver e colocar presentes →</p></a>`).join('')}
  ${m.length ? `<section class="card"><h2>Seus sorteios</h2><p class="soft small">Organizados neste aparelho.</p><ul class="list">${m.map((x) => `<li><a href="?admin=${encodeURIComponent(x.a)}">${esc(x.t)}</a></li>`).join('')}</ul></section>` : ''}
  <a class="btn full" style="margin-top:24px" href="?criar">Criar outro amigo secreto</a>`;
}

async function pageGroup(gid, aba) {
  const group = await getGroup(gid);
  if (!group) { app.innerHTML = `<h1>Ops</h1><p class="soft">Não encontrei esse amigo secreto. Confere o link.</p>`; return; }
  const wishes = await getWishes(gid);
  const done = group.names.filter((n) => wishes[n]?.items?.some(Boolean)).length;
  const g = encodeURIComponent(gid);
  const head = `<h1>${titleHTML(group.title)}</h1>
  <p class="soft">${info(group)}${group.value ? ` · presente de até R$&nbsp;${esc(group.value)}` : ''}</p>
  ${tabs([['meus', 'Meus presentes', `?g=${g}`], ['lista', `Lista de presentes (${done})`, `?g=${g}&aba=lista`]], aba === 'lista' ? 'lista' : 'meus')}`;
  if (aba === 'lista') {
    app.innerHTML = head + `<section class="card"><h2>Lista de presentes</h2><p class="soft small" style="margin:6px 0 0">${done} de ${group.names.length} já colocaram. Procure o nome do seu amigo secreto.</p>${wishesHTML(group, wishes)}</section>`;
    return;
  }
  app.innerHTML = head + `<section class="card"><h2>Seus 3 presentes</h2><p class="soft small" style="margin:6px 0 0">Escolha seu nome e escreva o que gostaria de ganhar.</p>${wishForm(group)}</section>`;
  bindWishForm(gid, wishes, () => { location.href = `?g=${g}&aba=lista`; });
}

async function pageReveal(gid, code) {
  const res = decodeResult(code);
  const group = await getGroup(gid);
  if (!res || !group) { app.innerHTML = `<h1>Ops</h1><p class="soft">Esse link não parece certo. Pede pro organizador mandar de novo.</p>`; return; }
  app.innerHTML = `<div class="card center bowwrap" style="margin-top:40px">${BOW}
    <p class="soft" style="font-size:20px;margin:8px 0 4px">Oi, ${esc(res.g)}!</p>
    <h1 style="font-size:clamp(30px,8vw,40px)">${titleHTML(group.title)}</h1>
    <div id="closed"><p class="soft">Seu amigo secreto está aqui dentro. Confere se ninguém está olhando!</p><button class="btn full" id="open">Toque para revelar</button></div>
    <div id="opened" hidden><p class="soft" style="margin:14px 0 0">${res.kid ? esc(res.g) + ' tirou:' : 'Você tirou:'}</p><p class="who" id="who">${esc(res.r)}</p>
    <p class="soft">${info(group)}${group.value ? `<br>Presente de até R$&nbsp;${esc(group.value)}` : ''}</p></div></div>
    <section class="card" id="after" hidden><h2>O que ${esc(res.r)} quer ganhar</h2><div id="theirs"></div></section>
    <a class="btn alt full" id="toList" hidden style="margin-top:16px" href="?g=${encodeURIComponent(gid)}&aba=lista">Ver a lista de presentes de todo mundo</a>
    <section class="card" id="mineBox" hidden><h2>${res.kid ? `Presentes de ${esc(res.g)}` : 'Seus 3 presentes'}</h2><p class="soft small" style="margin:6px 0 0">Assim quem tirou ${res.kid ? esc(res.g) : 'você'} sabe o que dar.</p>${wishForm(group, res.g)}</section>`;
  const showRest = async () => {
    const wishes = await getWishes(gid);
    $('#theirs').innerHTML = wishesHTML(group, wishes, res.r).replace(/<h3>.*?<\/h3>/, '');
    $('#after').hidden = false; $('#mineBox').hidden = false; $('#toList').hidden = false;
    bindWishForm(gid, wishes);
  };
  $('#open').addEventListener('click', () => { $('#closed').hidden = true; $('#opened').hidden = false; $('#who').classList.add('pop'); showRest(); });
}

async function pageAdmin(aid, aba) {
  await fb();
  const snap = await F.getDoc(F.doc(db, 'admin', aid));
  if (!snap.exists()) { app.innerHTML = `<h1>Ops</h1><p class="soft">Não encontrei esse link de organizador.</p>`; return; }
  const a = snap.data(); const sent = a.sent || {};
  remember({ a: aid, t: a.title });
  const group = await getGroup(a.g); const wishes = await getWishes(a.g);
  const groupUrl = `${BASE}?g=${encodeURIComponent(a.g)}`;
  const groupMsg = `🎁 Amigo secreto ${a.title}! Coloque aqui os 3 presentes que você quer ganhar e veja a lista de todo mundo: ${groupUrl}`;
  const n = Object.values(sent).filter(Boolean).length;
  const A = encodeURIComponent(aid);
  const wdone = group ? group.names.filter((x) => wishes[x]?.items?.some(Boolean)).length : 0;
  const head = `<h1>${titleHTML(a.title)}</h1><p class="soft">Página do organizador. Guarde este link: é por ele que você volta aqui.</p>
  ${tabs([['envio', 'Envio', `?admin=${A}`], ['presentes', `Presentes (${wdone})`, `?admin=${A}&aba=presentes`]], aba === 'presentes' ? 'presentes' : 'envio')}`;
  if (aba === 'presentes') {
    app.innerHTML = head + (group ? `<section class="card"><h2>Lista de presentes</h2><p class="soft small" style="margin:6px 0 0">${wdone} de ${group.names.length} já colocaram.</p>${wishesHTML(group, wishes)}</section>` : '');
    return;
  }
  app.innerHTML = head + `<div class="note"><b>Não toque nos links dos outros</b>, senão você descobre quem a pessoa tirou.</div>
  <section class="card"><h2>1. Mande no privado de cada um</h2><p class="soft small" style="margin:6px 0 0">${n} de ${a.msgs.length} enviadas</p>
  ${a.msgs.map((m, i) => `<div class="msg ${sent[i] ? 'done' : ''}"><b>Mandar para: ${esc(m.to)}</b><p class="soft small" style="margin:4px 0 0">${esc(m.text)}</p>
    <div class="row" style="margin-top:10px"><button class="btn" data-copy="${i}">Copiar mensagem</button><label class="chk"><input type="checkbox" data-sent="${i}" ${sent[i] ? 'checked' : ''}> Enviada</label></div></div>`).join('')}</section>
  <section class="card"><h2>2. Mande no grupo</h2><p class="soft small" style="margin:6px 0 10px">Link pra todo mundo colocar os presentes.</p><p class="msg small">${esc(groupMsg)}</p><button class="btn" id="copyGroup">Copiar mensagem do grupo</button></section>
  <a class="btn alt full" style="margin-top:20px" href="./">Página inicial</a>`;
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copiada!'); } catch { toast('Não deu pra copiar'); } };
  app.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) { const m = a.msgs[b.dataset.copy]; copy(m.text + '\n' + m.url); } });
  $('#copyGroup').addEventListener('click', () => copy(groupMsg));
  app.addEventListener('change', async (e) => {
    const c = e.target.closest('[data-sent]'); if (!c) return;
    sent[c.dataset.sent] = c.checked; c.closest('.msg').classList.toggle('done', c.checked);
    try { await F.updateDoc(F.doc(db, 'admin', aid), { sent }); } catch { toast('Não deu pra salvar a marcação'); }
  });
}

function pageCreate() {
  let people = [{ n: '' }, { n: '' }, { n: '' }];
  let fixed = [];
  app.innerHTML = `<h1>Novo amigo <em>secreto</em></h1><p class="soft">Preencha, toque em sortear e pronto. Ninguém vê quem tirou quem, nem você.</p>
  <form id="cf">
  <section class="card"><h2>O evento</h2>
    <label for="t">Título</label><input id="t" required placeholder="Ex.: Natal da Família Silva">
    <div class="grid2"><div><label for="d">Data</label><input id="d" type="date"></div><div><label for="h">Horário</label><input id="h" placeholder="21h"></div></div>
    <label for="p">Local</label><input id="p" placeholder="Endereço ou nome do lugar">
    <label for="v">Valor do presente (R$)</label><input id="v" inputmode="numeric" placeholder="50">
  </section>
  <section class="card"><h2>Participantes</h2><p class="soft small" style="margin:6px 0 0">Criança sem celular? Marque e escolha quem recebe o link e compra o presente por ela.</p><div id="ppl"></div>
    <button type="button" class="btn alt" id="add" style="margin-top:12px">+ Adicionar pessoa</button></section>
  <section class="card"><h2>Pares fixos <span class="soft small" style="font-family:Inter">(opcional)</span></h2><p class="soft small" style="margin:6px 0 0">Ex.: alguém que já comprou o presente e precisa continuar com a mesma pessoa.</p><div id="fx"></div>
    <button type="button" class="btn alt" id="addf" style="margin-top:12px">+ Adicionar par fixo</button></section>
  <button class="btn full" style="margin-top:24px" id="go">Sortear e gerar links</button>
  </form>`;
  const names = () => people.map((p) => p.n.trim()).filter(Boolean);
  const renderP = () => {
    const ns = names();
    $('#ppl').innerHTML = people.map((p, i) => `<div class="person"><input aria-label="Nome ${i + 1}" data-n="${i}" value="${esc(p.n)}" placeholder="Nome"><label class="chk"><input type="checkbox" data-k="${i}" ${p.kid ? 'checked' : ''}> Criança</label><button type="button" class="x" data-del="${i}" aria-label="Remover">×</button>
      ${p.kid ? `<div class="kid"><span class="soft small">Responsável:</span><select data-r="${i}"><option value="">Escolha…</option>${ns.filter((x) => x !== p.n.trim()).map((x) => `<option ${x === p.resp ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>` : ''}</div>`).join('');
  };
  const renderF = () => {
    const ns = names(); const opt = (sel) => `<option value="">Escolha…</option>${ns.map((x) => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
    $('#fx').innerHTML = fixed.map((f, i) => `<div class="row" style="margin-top:10px"><select data-fa="${i}" style="flex:1">${opt(f.a)}</select><span class="soft">tira</span><select data-fb="${i}" style="flex:1">${opt(f.b)}</select><button type="button" class="x" data-fdel="${i}" aria-label="Remover">×</button></div>`).join('');
  };
  renderP(); renderF();
  $('#ppl').addEventListener('input', (e) => { const i = e.target.dataset.n; if (i != null) people[i].n = e.target.value; });
  $('#ppl').addEventListener('change', (e) => { const d = e.target.dataset; if (d.n != null) { renderP(); renderF(); } if (d.k != null) { people[d.k].kid = e.target.checked; renderP(); } if (d.r != null) people[d.r].resp = e.target.value; });
  $('#ppl').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d) { people.splice(d.dataset.del, 1); renderP(); renderF(); } });
  $('#add').addEventListener('click', () => { people.push({ n: '' }); renderP(); $('#ppl').querySelector(`[data-n="${people.length - 1}"]`).focus(); });
  $('#addf').addEventListener('click', () => { fixed.push({}); renderF(); });
  $('#fx').addEventListener('change', (e) => { const d = e.target.dataset; if (d.fa != null) fixed[d.fa].a = e.target.value; if (d.fb != null) fixed[d.fb].b = e.target.value; });
  $('#fx').addEventListener('click', (e) => { const d = e.target.closest('[data-fdel]'); if (d) { fixed.splice(d.dataset.fdel, 1); renderF(); } });

  $('#cf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const list = people.map((p) => ({ n: p.n.trim(), resp: p.kid ? p.resp : '' })).filter((p) => p.n);
    const ns = list.map((p) => p.n);
    if (ns.length < 3) return toast('Precisa de pelo menos 3 pessoas');
    if (new Set(ns).size !== ns.length) return toast('Tem nome repetido');
    if (ns.some((n) => n.includes('/') || n.includes('|'))) return toast('Nome não pode ter / ou |');
    if (list.some((p) => p.resp === undefined || (p.resp && !ns.includes(p.resp)))) return toast('Escolha o responsável de cada criança');
    const fx = {}; for (const f of fixed) { if (!f.a || !f.b) continue; if (f.a === f.b) return toast('Par fixo com a mesma pessoa'); fx[f.a] = f.b; }
    const res = draw(list, fx);
    if (!res) return toast('Não dá pra sortear com essas regras');
    const btn = $('#go'); btn.disabled = true; btn.textContent = 'Sorteando…';
    const title = $('#t').value.trim();
    const g = randId(10), a = randId(20);
    const msgs = list.map((p) => {
      const kid = !!p.resp; const code = encodeResult(`${p.n}|${res[p.n]}${kid ? '|kid' : ''}`);
      const url = `${BASE}?g=${g}#${code}`;
      const text = kid ? `Oi ${p.resp}! Esse é o amigo secreto de ${p.n} 🎁 Toca no link pra descobrir quem foi sorteado (não deixa ver antes, hein!):`
        : `Oi ${p.n}! Chegou seu amigo secreto ${title} 🎁 Toca no link pra descobrir quem você tirou. Não conta pra ninguém!`;
      return { to: kid ? `${p.resp} (por ${p.n})` : p.n, text, url };
    });
    try {
      await fb();
      await F.setDoc(F.doc(db, 'groups', g), { title, date: $('#d').value, time: $('#h').value.trim(), place: $('#p').value.trim(), value: $('#v').value.trim(), names: ns, createdAt: F.serverTimestamp() });
      await F.setDoc(F.doc(db, 'admin', a), { g, title, msgs, sent: {}, createdAt: F.serverTimestamp() });
      location.href = `?admin=${a}`;
    } catch (err) { toast('Não deu pra salvar, tenta de novo'); btn.disabled = false; btn.textContent = 'Sortear e gerar links'; }
  });
}

function pageImport() {
  app.innerHTML = `<h1>Importar sorteio</h1><p class="soft">Cole aqui os dados de um sorteio já feito. Os links continuam os mesmos.</p>
  <section class="card"><label for="j">Dados</label><textarea id="j" rows="8"></textarea><button class="btn full" id="imp" style="margin-top:14px">Importar</button></section>`;
  $('#imp').addEventListener('click', async () => {
    let d; try { d = JSON.parse($('#j').value); } catch { return toast('Dados inválidos'); }
    const a = randId(20);
    try {
      await fb();
      await F.setDoc(F.doc(db, 'groups', d.g), { title: d.title, date: d.date || '', time: d.time || '', place: d.place || '', value: d.value || '', names: d.names, createdAt: F.serverTimestamp() });
      await F.setDoc(F.doc(db, 'admin', a), { g: d.g, title: d.title, msgs: d.msgs, sent: d.sent || {}, createdAt: F.serverTimestamp() });
      location.href = `?admin=${a}`;
    } catch (err) { toast('Não deu pra importar (talvez já tenha sido importado)'); }
  });
}

// ---------- Roteamento ----------
(async () => {
  try {
    if (!firebaseConfig && (params.has('g') || params.has('admin') || params.has('criar') || params.has('importar'))) {
      app.innerHTML = `<h1>Quase pronto</h1><p class="soft">Esta página ainda está sendo configurada.</p>`; return;
    }
    const code = location.hash.slice(1);
    if (params.has('admin')) await pageAdmin(params.get('admin'), params.get('aba'));
    else if (params.has('g') && code) await pageReveal(params.get('g'), code);
    else if (params.has('g')) await pageGroup(params.get('g'), params.get('aba'));
    else if (params.has('criar')) pageCreate();
    else if (params.has('importar')) pageImport();
    else await pageHome();
  } catch (err) {
    app.innerHTML = `<h1>Ops</h1><p class="soft">Algo deu errado ao carregar. Atualize a página.</p>`;
    console.error(err);
  }
})();
