'use strict';
// ---------- Estado ----------
const KEY = 'nutritreino_v1';
const DIAS_NOME = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function defaultState() {
  return {
    v: 1,
    perfil: { nome: 'Hugo', sexo: 'M', idade: '', peso: '', altura: '', objetivo: 'manter',
      futebolDia: 3, horaTreino: 'tarde', sopa: true, excl: [] },
    familia: [],
    dias: {},       // 'AAAA-MM-DD' -> { estado: 'feito'|'nao', extra, agua, treinoId }
    semanas: {},    // segunda-feira 'AAAA-MM-DD' -> { d: [ {almoco, jantar, peq, pre, pos, lanche} x7 ] }
    compras: {},    // semana -> { ingKey: true }
    rot: 0,         // próximo treino de ginásio na rotação
    logs: {},       // treinoId -> [ { data, sets: [[{kg, reps}]] } ]
    rascunho: null, // treino em curso
    pesos: [],      // [{ data, kg }]
  };
}
let S;
try { S = Object.assign(defaultState(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
catch (e) { S = defaultState(); }
if (!S.inicio) { S.inicio = iso(new Date()); }
S.perfil = Object.assign(defaultState().perfil, S.perfil);
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

let UI = { tab: 'hoje', dia: hoje(), semanaOff: [0, 6].includes(new Date().getDay()) ? 1 : 0, refSub: 'semana', timer: null };

// ---------- Datas ----------
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function hoje() { return iso(new Date()); }
function addDias(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
function segunda(s) { const d = parse(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); }
function idxSemana(s) { return (parse(s).getDay() + 6) % 7; } // 0 = segunda
function bonito(s) { const d = parse(s); return DIAS_NOME[d.getDay()] + ', ' + d.getDate() + ' ' + MESES[d.getMonth()]; }

// ---------- Utilidades ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 0) => Number(n).toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

// ---------- Nutrição ----------
function nutri(ing, f = 1) {
  const r = { k: 0, p: 0, c: 0, f: 0 };
  for (const [key, g] of Object.entries(ing)) {
    const i = ING[key]; if (!i) continue;
    r.k += i.k * g / 100 * f; r.p += i.p * g / 100 * f; r.c += i.c * g / 100 * f; r.f += i.f * g / 100 * f;
  }
  return r;
}
function tagsDe(item) { const t = new Set(); for (const k of Object.keys(item.ing)) (ING[k].t || []).forEach(x => t.add(x)); return t; }
function permitido(item) { if ((S.naoGosto || []).includes(item.id)) return false; const t = tagsDe(item); return !S.perfil.excl.some(x => t.has(x)); }
function categoria(r) { const t = tagsDe(r); if (t.has('peixe') || t.has('marisco')) return 'peixe'; if (t.has('carne')) return 'carne'; return 'veg'; }
function lista(arr) { const ok = arr.filter(permitido); return ok.length ? ok : arr; }
function porId(id) { return RECEITAS.find(r => r.id === id) || PEQ.find(r => r.id === id) || Object.values(LANCHES).flat().find(r => r.id === id); }

function perfilCompleto() { const p = S.perfil; return +p.idade > 0 && +p.peso > 0 && +p.altura > 0; }

// Tipo de dia planeado: ginasio | futebol | descanso
function tipoPlaneado(data) {
  const wd = parse(data).getDay();
  if (wd === 0 || wd === 6) return 'descanso';
  if (wd === +S.perfil.futebolDia) return 'futebol';
  return 'ginasio';
}
function tipoEfetivo(data) {
  const d = S.dias[data] || {};
  if (d.extra) return d.extra;
  const t = tipoPlaneado(data);
  if (t !== 'descanso' && d.estado === 'nao') return 'descanso';
  return t;
}
const TIPO_TXT = { ginasio: 'Ginásio', futebol: 'Futebol', descanso: 'Descanso', cardio: 'Cardio' };
const TIPO_ICO = { ginasio: '🏋️', futebol: '⚽', descanso: '😴', cardio: '🏃' };

function metas(tipo) {
  const p = S.perfil, w = +p.peso, h = +p.altura, a = +p.idade;
  const bmr = 10 * w + 6.25 * h - 5 * a + (p.sexo === 'M' ? 5 : -161);
  const treino = { ginasio: w * 5 * 40 / 60, futebol: w * 7, cardio: w * 8 * 0.5, descanso: 0 }[tipo] || 0;
  const ajuste = { perder: -450, manter: 0, ganhar: 300 }[p.objetivo] || 0;
  const k = Math.round((bmr * 1.35 + treino + ajuste) / 10) * 10;
  const prot = Math.round(w * (p.objetivo === 'perder' ? 2.0 : 1.8));
  const gord = Math.round(w * 0.9);
  const hid = Math.max(0, Math.round((k - prot * 4 - gord * 9) / 4));
  const agua = Math.round((w * 35 + (tipo === 'descanso' ? 0 : 750)) / 250) * 250;
  return { k, p: prot, c: hid, f: gord, agua };
}

// Dose de referência de um familiar (adulto homem ativo ≈ 1,1)
function kcalFamiliar(m) {
  const a = +m.idade || 30, M = m.sexo !== 'F';
  let k;
  if (a <= 3) k = 1000; else if (a <= 6) k = 1350; else if (a <= 10) k = 1700;
  else if (a <= 14) k = M ? 2200 : 2000; else if (a <= 17) k = M ? 2700 : 2200;
  else if (a < 65) k = M ? 2500 : 2000; else k = M ? 2200 : 1800;
  return k;
}
function doseFamiliar(m) { return Math.round(kcalFamiliar(m) / 2300 * 20) / 20; }
function dosesFamilia() { return S.familia.reduce((s, m) => s + doseFamiliar(m), 0); }

// ---------- Plano semanal ----------
function slotsLanche(tipo) { return tipo === 'descanso' ? ['lanche'] : ['pre', 'pos']; }

function gerarSemana(wk, salt = '') {
  const r = rng(wk + salt + S.perfil.excl.join(','));
  const recs = lista(RECEITAS);
  const usados = new Set();
  const escolhe = (cat) => {
    let c = recs.filter(x => !usados.has(x.id) && categoria(x) === cat);
    if (!c.length) c = recs.filter(x => !usados.has(x.id));
    if (!c.length) c = recs;
    const x = c[Math.floor(r() * c.length)]; usados.add(x.id); return x.id;
  };
  const pick = arr => { const l = lista(arr); return l[Math.floor(r() * l.length)].id; };
  const d = [];
  for (let i = 0; i < 7; i++) {
    const catA = i % 2 ? 'peixe' : 'carne';
    let catJ = i % 2 ? 'carne' : 'peixe';
    if (i % 3 === 2) catJ = 'veg';
    d.push({ almoco: escolhe(catA), jantar: escolhe(catJ), peq: pick(PEQ), pre: pick(LANCHES.pre), pos: pick(LANCHES.pos), lanche: pick(LANCHES.lanche) });
  }
  return { d };
}
function semana(wk) {
  if (!S.semanas[wk]) { S.semanas[wk] = gerarSemana(wk); save(); }
  return S.semanas[wk];
}
function planoDia(data) { return semana(segunda(data)).d[idxSemana(data)]; }

const CAT_TXT = { peixe: 'Também de peixe', carne: 'Também de carne', veg: 'Também sem carne nem peixe' };
const BASICOS = new Set(['azeite', 'alho', 'cebola']);
function baseDoSlot(slot) { return slot === 'almoco' || slot === 'jantar' ? RECEITAS : slot === 'peq' ? PEQ : LANCHES[slot]; }
function principais(item) { return Object.entries(item.ing).filter(([k]) => !BASICOS.has(k)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => ING[k].n.replace(/ \(.*\)/, '').toLowerCase()); }

// Sugestões ordenadas: mesma categoria, ingredientes parecidos, calorias parecidas e ainda não usado na semana
function sugestoesPrato(data, slot) {
  const sem = semana(segunda(data)), atual = porId(planoDia(data)[slot]);
  const main = slot === 'almoco' || slot === 'jantar';
  const usados = new Set(main ? sem.d.flatMap(x => [x.almoco, x.jantar]) : []);
  const kA = nutri(atual.ing).k, ingA = new Set(Object.keys(atual.ing).filter(k => !BASICOS.has(k)));
  const pool = baseDoSlot(slot).filter(x => x.id !== atual.id && permitido(x));
  return pool.map(x => {
    let sc = 0;
    if (main && categoria(x) === categoria(atual)) sc += 3;
    sc += Object.keys(x.ing).filter(k => ingA.has(k)).length * 0.6;
    sc -= Math.abs(nutri(x.ing).k - kA) / 150;
    if (usados.has(x.id)) sc -= 4;
    return { x, sc, usado: usados.has(x.id) };
  }).sort((a, b) => b.sc - a.sc).slice(0, 6);
}
function abrirPratos(data, slot) {
  const atual = porId(planoDia(data)[slot]), main = slot === 'almoco' || slot === 'jantar';
  const sug = sugestoesPrato(data, slot);
  const nome = { almoco: 'almoço', jantar: 'jantar', peq: 'pequeno-almoço', pre: 'pré-treino', pos: 'pós-treino', lanche: 'lanche' }[slot];
  let h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">Trocar ${nome}</h2><button class="icon" data-act="fechar">✕</button></div>
    <p class="muted">${bonito(data)} · agora: <b>${esc(atual.n)}</b></p>
    <p class="muted"><b>Só neste dia</b> troca apenas esta refeição. <b>Sempre</b> é para pratos de que não gostam: sai das ementas e é trocado nas semanas já planeadas. A lista de compras atualiza sozinha.</p>`;
  if (!sug.length) h += `<p class="muted">Não há alternativas com as restrições atuais.</p>`;
  sug.forEach((o, i) => {
    const x = o.x, n = nutri(x.ing);
    const porque = [main && categoria(x) === categoria(atual) ? CAT_TXT[categoria(x)] : '', o.usado ? 'já aparece esta semana' : ''].filter(Boolean).join(' · ');
    h += `<div class="alt"><div style="flex:1">
      <div class="name">${esc(x.n)}</div>
      <div class="muted">${i === 0 ? '<span class="pill">⭐ Recomendado</span> ' : ''}${esc(porque)}</div>
      <div class="muted">${fmt(n.k)} kcal · ${fmt(n.p)} g proteína por dose · ${esc(principais(x).join(', '))}</div>
      <div class="row" style="margin-top:6px"><button class="btn sm" data-act="pratosel" data-d="${data}" data-s="${slot}" data-id="${x.id}" data-m="dia">Só neste dia</button>
        <button class="btn sm pri" data-act="pratosel" data-d="${data}" data-s="${slot}" data-id="${x.id}" data-m="sempre">Sempre (não gosto)</button></div>
    </div></div>`;
  });
  h += `</div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
}
function aplicarPrato(data, slot, id, modo) {
  const wk = segunda(data), dia = semana(wk).d[idxSemana(data)], antigo = dia[slot];
  dia[slot] = id;
  if (modo === 'sempre') {
    S.naoGosto = S.naoGosto || [];
    if (!S.naoGosto.includes(antigo)) S.naoGosto.push(antigo);
    const desde = segunda(hoje());
    for (const [w, sem] of Object.entries(S.semanas)) {
      if (w < desde) continue;
      for (const d of sem.d) for (const k of Object.keys(d)) if (d[k] === antigo) d[k] = id;
    }
  }
  save();
}

// Refeições do dia com a tua dose ajustada à meta
function refeicoesDia(data) {
  const tipo = tipoEfetivo(data), pl = planoDia(data), m = metas(tipo);
  const tarde = S.perfil.horaTreino !== 'manha';
  const extras = [];
  extras.push({ slot: 'peq', label: 'Pequeno-almoço', item: porId(pl.peq) });
  if (tipo === 'descanso') extras.push({ slot: 'lanche', label: 'Lanche', item: porId(pl.lanche) });
  else {
    extras.push({ slot: 'pre', label: tipo === 'futebol' ? 'Antes do futebol' : 'Pré-treino', item: porId(pl.pre) });
    extras.push({ slot: 'pos', label: tipo === 'futebol' ? 'Depois do futebol' : 'Pós-treino', item: porId(pl.pos) });
  }
  const alm = porId(pl.almoco), jan = porId(pl.jantar);
  const kExtras = extras.reduce((s, e) => s + nutri(e.item.ing).k, 0);
  const kMains = nutri(alm.ing).k + nutri(jan.ing).k + (S.perfil.sopa ? nutri(SOPA.ing).k : 0);
  const dose = clamp(Math.round((m.k - kExtras) / kMains * 20) / 20, 0.6, 2.2);

  const main = (slot, label, item) => ({ slot, label, item, dose, main: true });
  const E = Object.fromEntries(extras.map(e => [e.slot, Object.assign(e, { dose: 1 })]));
  let ordem;
  if (tipo === 'descanso') ordem = [E.peq, main('almoco', 'Almoço', alm), E.lanche, main('jantar', 'Jantar', jan)];
  else if (tarde || tipo === 'futebol') ordem = [E.peq, main('almoco', 'Almoço', alm), E.pre, { treino: tipo }, E.pos, main('jantar', 'Jantar', jan)];
  else ordem = [E.pre, { treino: tipo }, E.peq, main('almoco', 'Almoço', alm), E.pos, main('jantar', 'Jantar', jan)];

  let tot = { k: 0, p: 0, c: 0, f: 0 };
  for (const o of ordem) if (o.item) { const n = nutri(o.item.ing, o.dose); for (const k in tot) tot[k] += n[k]; }
  if (S.perfil.sopa) { const n = nutri(SOPA.ing, dose); for (const k in tot) tot[k] += n[k]; }
  return { tipo, metas: m, ordem, dose, tot };
}

// ---------- Treino ----------
function sessaoAtual() { return TREINOS[S.rot % TREINOS.length]; }
// Treino a registar: se hoje já marcaste "Fiz" sem registar séries, é esse; senão o próximo da rotação.
function sessaoTreino() {
  const d = S.dias[hoje()];
  if (d && d.estado === 'feito' && d.treinoId && !(S.logs[d.treinoId] || []).some(x => x.data === hoje()) && TREINOS.find(t => t.id === d.treinoId)) return TREINOS.find(t => t.id === d.treinoId);
  return sessaoAtual();
}
function sessaoPrevista(data) {
  const d = S.dias[data];
  if (d && d.treinoId && TREINOS.find(t => t.id === d.treinoId)) return TREINOS.find(t => t.id === d.treinoId);
  if (tipoPlaneado(data) !== 'ginasio') return null;
  const h = hoje();
  if (data < h) return null;
  let n = 0;
  for (let x = h; x < data; x = addDias(x, 1)) {
    if (tipoPlaneado(x) === 'ginasio' && !(S.dias[x] && S.dias[x].estado === 'feito')) n++;
  }
  return TREINOS[(S.rot + n) % TREINOS.length];
}
function marcar(data, estado) {
  const d = S.dias[data] = S.dias[data] || {};
  const tipo = tipoPlaneado(data);
  if (d.estado === estado) { // desmarcar
    if (estado === 'feito' && d.treinoId) {
      if (TREINOS[(S.rot - 1 + 4) % 4].id === d.treinoId) S.rot = Math.max(0, S.rot - 1);
      delete d.treinoId;
    }
    delete d.estado; save(); return;
  }
  if (d.estado === 'feito' && d.treinoId) { if (TREINOS[(S.rot - 1 + 4) % 4].id === d.treinoId) S.rot = Math.max(0, S.rot - 1); delete d.treinoId; }
  d.estado = estado;
  if (estado === 'feito' && tipo === 'ginasio') { d.treinoId = sessaoAtual().id; S.rot++; }
  save();
}
function ultimoLog(tid) { const l = S.logs[tid]; return l && l.length ? l[l.length - 1] : null; }

// ---------- Trocas de exercícios ----------
function trocaDe(tid, ei) {
  const th = S.trocaHoje && S.trocaHoje.data === hoje() && S.trocaHoje.m[tid] && S.trocaHoje.m[tid][ei];
  if (th) return { img: th, modo: 'hoje' };
  const ts = S.trocas && S.trocas[tid] && S.trocas[tid][ei];
  if (ts) return { img: ts, modo: 'sempre' };
  return null;
}
function exAtivo(t, ei) {
  const base = t.ex[ei], tr = trocaDe(t.id, ei);
  const alt = tr && (ALT[base.img] || []).find(a => a.img === tr.img);
  if (!alt) return base;
  return Object.assign({}, base, { img: alt.img, n: alt.n, como: alt.como, plano: alt.plano || base.plano, kg: alt.kg !== undefined ? alt.kg : base.kg, big: false, trocado: tr.modo, orig: base });
}
// Último registo deste exercício (na mesma posição e com o mesmo exercício)
function ultimoLogEx(t, ei) {
  const l = S.logs[t.id] || [], img = exAtivo(t, ei).img;
  for (let i = l.length - 1; i >= 0; i--) {
    const x = l[i], xi = x.imgs ? x.imgs[ei] : t.ex[ei].img;
    if (xi === img && x.sets[ei] && x.sets[ei].length) return x;
  }
  return null;
}
function definirTroca(tid, ei, img, modo) {
  if (modo === 'hoje') {
    if (!S.trocaHoje || S.trocaHoje.data !== hoje()) S.trocaHoje = { data: hoje(), m: {} };
    (S.trocaHoje.m[tid] = S.trocaHoje.m[tid] || {})[ei] = img;
  } else {
    S.trocas = S.trocas || {};
    (S.trocas[tid] = S.trocas[tid] || {})[ei] = img;
    if (S.trocaHoje && S.trocaHoje.m[tid]) delete S.trocaHoje.m[tid][ei];
  }
  if (S.rascunho && S.rascunho.id === tid && S.rascunho.sets[ei]) S.rascunho.sets[ei] = [];
  save();
}
function reporTroca(tid, ei) {
  if (S.trocaHoje && S.trocaHoje.m[tid]) delete S.trocaHoje.m[tid][ei];
  if (S.trocas && S.trocas[tid]) delete S.trocas[tid][ei];
  if (S.rascunho && S.rascunho.id === tid && S.rascunho.sets[ei]) S.rascunho.sets[ei] = [];
  save();
}
function abrirTrocas(ei) {
  const t = sessaoTreino(), base = t.ex[ei], atual = exAtivo(t, ei), alts = ALT[base.img] || [];
  const opc = [{ img: base.img, n: base.n, por: 'O exercício do plano', orig: true }].concat(alts);
  let h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">Trocar exercício</h2><button class="icon" data-act="fechar">✕</button></div>
    <p class="muted">Máquina ocupada ou não gostas deste? Escolhe uma alternativa para os mesmos músculos. <b>Só hoje</b> serve para uma máquina ocupada; <b>Sempre</b> muda o plano.</p>`;
  opc.forEach((a, i) => {
    const isAtual = a.img === atual.img;
    h += `<div class="alt ${isAtual ? 'on' : ''}"><img src="img/${a.img}_1.jpg" alt=""><div style="flex:1">
      <div class="name">${esc(a.n)}</div>
      <div class="muted">${i === 1 ? '<span class="pill">⭐ Recomendado</span> ' : ''}${esc(a.por)}</div>
      ${isAtual ? '<div class="muted"><b>Em uso</b></div>' : a.orig ? `<button class="btn sm" style="margin-top:6px" data-act="altreset" data-e="${ei}">Voltar a este</button>`
        : `<div class="row" style="margin-top:6px"><button class="btn sm" data-act="altsel" data-e="${ei}" data-img="${a.img}" data-m="hoje">Só hoje</button><button class="btn sm pri" data-act="altsel" data-e="${ei}" data-img="${a.img}" data-m="sempre">Sempre</button></div>`}
    </div></div>`;
  });
  h += `</div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
}
function fecharTrocas() { const w = $('#sheetwrap'); if (w) w.remove(); }
function sugestao(tid, ei) {
  const t = TREINOS.find(x => x.id === tid), ex = exAtivo(t, ei), last = ultimoLogEx(t, ei);
  if (!last || !last.sets[ei] || !last.sets[ei].length) {
    if (ex.b === 'func') return { txt: 'Conta as repetições que fazes em cada 40 s.', cls: 'grey' };
    if (ex.b === 'cardio') return { txt: 'Regista o nível/velocidade e os minutos.', cls: 'grey' };
    return { txt: 'Primeira vez: escolhe um peso que te deixe 2 repetições "na reserva".', cls: 'grey' };
  }
  if (ex.b === 'func') {
    const rs = last.sets[ei].map(x => +x.reps || 0).filter(Boolean);
    return rs.length ? { txt: `Da última vez: ${rs.join(' / ')} repetições. Tenta bater!`, cls: 'blue' } : { txt: 'Conta as repetições que fazes em cada 40 s.', cls: 'grey' };
  }
  if (ex.b === 'cardio') {
    const c = last.sets[ei][0] || {};
    return c.kg ? { txt: `Da última vez: nível ${c.kg}${c.reps ? ', ' + c.reps + ' min' : ''}. Se acabaste com folga, sobe 1 nível.`, cls: 'blue' } : { txt: 'Regista o nível/velocidade e os minutos.', cls: 'grey' };
  }
  const sets = last.sets[ei].filter(s => s.reps !== '' && s.reps != null);
  if (!sets.length) return { txt: 'Sem registo da última vez.', cls: 'grey' };
  const kg = Math.max(...sets.map(s => +s.kg || 0));
  const todas = sets.length >= ex.s && sets.every(s => +s.reps >= ex.r[1]);
  const falhou = sets.some(s => +s.reps < ex.r[0]);
  if (ex.seg) return todas ? { txt: 'Aumenta 10 segundos.', cls: '' } : { txt: 'Mantém o tempo.', cls: 'blue' };
  if (todas) { const inc = ex.big ? 2.5 : (kg >= 20 ? 2 : 1); return { txt: `Sobe para ${fmt(kg + inc, kg % 1 || inc % 1 ? 1 : 0)} kg (fizeste o máximo de repetições).`, cls: '' }; }
  if (falhou) return { txt: `Mantém ${fmt(kg, kg % 1 ? 1 : 0)} kg ou baixa um pouco, e foca na técnica.`, cls: 'warn' };
  return { txt: `Mantém ${fmt(kg, kg % 1 ? 1 : 0)} kg e tenta mais 1 repetição.`, cls: 'blue' };
}

// ---------- Lista de compras ----------
function compras(wk) {
  const sem = semana(wk), F = dosesFamilia(), tot = {};
  const add = (ing, f) => { for (const [k, g] of Object.entries(ing)) tot[k] = (tot[k] || 0) + g * f; };
  for (let i = 0; i < 7; i++) {
    const data = addDias(wk, i);
    const r = perfilCompleto() ? refeicoesDia(data) : null;
    const dH = r ? r.dose : 1.1;
    const pl = sem.d[i];
    add(porId(pl.almoco).ing, dH + F);
    add(porId(pl.jantar).ing, dH + F);
    if (S.perfil.sopa) add(SOPA.ing, dH + F);
    if (r) for (const o of r.ordem) if (o.item && !o.main) add(o.item.ing, 1);
  }
  const sec = {};
  for (const [k, g] of Object.entries(tot)) {
    const i = ING[k]; let q;
    if (i.u) q = Math.ceil(g / i.u) + ' ' + i.un;
    else { const r = Math.ceil(g / 50) * 50; q = r >= 1000 ? fmt(Math.ceil(r / 100) / 10, 1) + (i.ml ? ' L' : ' kg') : r + (i.ml ? ' ml' : ' g'); }
    (sec[i.s] = sec[i.s] || []).push({ k, n: i.n, q });
  }
  const ordem = ['Talho', 'Peixaria', 'Charcutaria', 'Frutas e legumes', 'Laticínios e ovos', 'Padaria', 'Mercearia', 'Congelados'];
  return ordem.filter(s => sec[s]).map(s => ({ s, itens: sec[s].sort((a, b) => a.n.localeCompare(b.n, 'pt')) }));
}

// ---------- Ecrãs ----------
const $ = s => document.querySelector(s);
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  const h = { hoje: vHoje, refeicoes: vRefeicoes, treino: vTreino, perfil: vPerfil }[UI.tab]();
  $('#main').innerHTML = h;
  $('#sub').textContent = bonito(hoje());
  renderTimer();
}

function avisoPerfil() {
  return `<div class="card"><h2>Bem-vindo, ${esc(S.perfil.nome || 'Hugo')} 👋</h2>
  <p class="small">Para calcular as tuas calorias, proteína e porções, preenche primeiro a idade, o peso e a altura, e junta a tua família.</p>
  <button class="btn pri full" data-act="tab" data-v="perfil">Preencher perfil</button></div>`;
}

function itemHtml(o, data) {
  const n = nutri(o.item.ing, o.dose);
  const F = dosesFamilia();
  let quem = '';
  if (o.main) {
    quem = `<div class="muted">Tu: <b>${fmt(o.dose, 2)} doses</b> · ${fmt(n.k)} kcal · ${fmt(n.p)} g prot.`;
    if (S.familia.length) quem += `<br>Família: cozinhar ${fmt(o.dose + F, 1)} doses no total (${S.familia.length + 1} pessoas)`;
    quem += '</div>';
  } else quem = `<div class="muted">${fmt(n.k)} kcal · ${fmt(n.p)} g prot.</div>`;
  const ings = Object.entries(o.item.ing).map(([k, g]) => {
    const i = ING[k], gg = g * o.dose;
    const q = i.u ? `${fmt(gg / i.u, gg / i.u % 1 ? 1 : 0)} ${i.un}` : `${Math.round(gg / 5) * 5} ${i.ml ? 'ml' : 'g'}`;
    return `<li>${esc(i.n)}: ${q}</li>`;
  }).join('');
  return `<div class="meal"><div class="row between"><span class="slot">${o.label}</span>
    <button class="btn sm" data-act="trocar" data-d="${data}" data-s="${o.slot}">⇄ Trocar</button></div>
    <div class="name">${esc(o.item.n)}</div>${quem}
    <details><summary>Ingredientes${o.item.prep ? ' e preparação' : ''} (a tua dose)</summary><ul class="ing">${ings}</ul>${o.item.prep ? `<div class="small">${esc(o.item.prep)}</div>` : ''}</details></div>`;
}

function vHoje() {
  if (!perfilCompleto()) return avisoPerfil();
  const data = UI.dia, d = S.dias[data] || {}, tp = tipoPlaneado(data), R = refeicoesDia(data), m = R.metas;
  const isHoje = data === hoje();
  let h = `<div class="row between" style="margin-bottom:10px">
    <button class="btn sm" data-act="dia" data-v="-1">‹</button>
    <b>${isHoje ? 'Hoje · ' : ''}${bonito(data)}</b>
    <button class="btn sm" data-act="dia" data-v="1">›</button></div>`;

  // Treino
  h += `<div class="card"><div class="row between"><h2>${TIPO_ICO[tp]} ${TIPO_TXT[tp]}</h2>`;
  if (tp === 'ginasio') { const s = sessaoPrevista(data); h += s ? `<span class="pill">${s.n}</span>` : ''; }
  if (tp === 'futebol') h += `<span class="pill blue">1 hora</span>`;
  h += `</div>`;
  if (tp !== 'descanso') {
    h += `<div class="row" style="margin-top:6px"><button class="btn ok ${d.estado === 'feito' ? 'on' : ''}" style="flex:1" data-act="marcar" data-d="${data}" data-v="feito">✓ Fiz</button>
      <button class="btn no ${d.estado === 'nao' ? 'on' : ''}" style="flex:1" data-act="marcar" data-d="${data}" data-v="nao">✗ Não fiz</button></div>`;
    if (d.estado === 'nao') h += `<div class="note">Sem treino: as metas e as tuas porções passaram para dia de descanso.${tp === 'ginasio' ? ' O treino que falhaste passa para o próximo dia de ginásio.' : ''}</div>`;
    else if (tp === 'ginasio' && d.estado !== 'feito' && data === hoje()) h += `<button class="btn pri full" style="margin-top:8px" data-act="tab" data-v="treino">Abrir o treino de hoje</button>`;
  } else {
    h += `<label class="f">Fizeste algum treino extra?</label><select data-act="extra" data-d="${data}">
      <option value="">Não, dia de descanso</option>
      ${['ginasio', 'futebol', 'cardio'].map(t => `<option value="${t}" ${d.extra === t ? 'selected' : ''}>${TIPO_TXT[t]}</option>`).join('')}</select>`;
  }
  h += `</div>`;

  // Metas
  const pct = (a, b) => clamp(a / b * 100, 0, 100);
  h += `<div class="card"><h2>Meta do dia ${R.tipo === 'descanso' ? '<span class="pill grey">descanso</span>' : '<span class="pill">treino</span>'}</h2>
  <div class="grid2">
    <div class="stat"><b>${fmt(m.k)}</b><span>kcal · plano ${fmt(R.tot.k)}</span><div class="bar"><i style="width:${pct(R.tot.k, m.k)}%"></i></div></div>
    <div class="stat"><b>${m.p} g</b><span>proteína · plano ${fmt(R.tot.p)}</span><div class="bar"><i style="width:${pct(R.tot.p, m.p)}%"></i></div></div>
    <div class="stat"><b>${m.c} g</b><span>hidratos · plano ${fmt(R.tot.c)}</span></div>
    <div class="stat"><b>${m.f} g</b><span>gordura · plano ${fmt(R.tot.f)}</span></div>
  </div>`;
  if (R.tot.p < m.p * 0.9) h += `<div class="note">Faltam cerca de ${fmt(m.p - R.tot.p)} g de proteína: junta um skyr (25 g) ou mais uma lata de atum.</div>`;
  if (R.tipo === 'futebol') h += `<div class="note green">Dia de futebol: mais hidratos ao almoço e no lanche antes do jogo. Bebe água durante o jogo.</div>`;
  h += `</div>`;

  // Refeições
  h += `<div class="card"><h2>Refeições</h2>`;
  for (const o of R.ordem) {
    if (o.treino) h += `<div class="trainmark">${TIPO_ICO[o.treino]} ${o.treino === 'futebol' ? 'Futebol (1 h)' : o.treino === 'cardio' ? 'Cardio' : 'Ginásio (40 min)'}</div>`;
    else h += itemHtml(o, data);
  }
  if (S.perfil.sopa) h += `<div class="muted" style="margin-top:6px">🥣 Sopa de legumes ao jantar para todos (incluída nas contas).</div>`;
  h += `</div>`;

  // Água
  const copos = m.agua / 250, agua = d.agua || 0;
  h += `<div class="card"><div class="row between"><h2>💧 Água</h2><span class="muted">${fmt(agua * 0.25, 2)} / ${fmt(m.agua / 1000, 2)} L</span></div><div class="cups">`;
  for (let i = 0; i < copos; i++) h += `<button class="${i < agua ? 'on' : ''}" data-act="agua" data-d="${data}" data-v="${i + 1}"></button>`;
  h += `</div><div class="muted" style="margin-top:4px">Cada copo = 250 ml</div></div>`;
  return h;
}

function vRefeicoes() {
  const wk = addDias(segunda(hoje()), UI.semanaOff * 7);
  let h = `<div class="seg"><button class="${UI.refSub === 'semana' ? 'on' : ''}" data-act="refsub" data-v="semana">Semana</button>
    <button class="${UI.refSub === 'compras' ? 'on' : ''}" data-act="refsub" data-v="compras">Lista de compras</button></div>
    <div class="row between" style="margin-bottom:10px"><button class="btn sm" data-act="sem" data-v="-1">‹</button>
    <b>Semana de ${parse(wk).getDate()} ${MESES[parse(wk).getMonth()]}${UI.semanaOff === 0 ? ' (atual)' : UI.semanaOff === 1 ? ' (próxima)' : ''}</b>
    <button class="btn sm" data-act="sem" data-v="1">›</button></div>`;
  if (UI.refSub === 'semana') {
    const sem = semana(wk);
    h += `<div class="card">`;
    for (let i = 0; i < 7; i++) {
      const data = addDias(wk, i), pl = sem.d[i], tp = tipoPlaneado(data);
      h += `<div class="day ${data === hoje() ? 'today' : ''}"><div class="row between"><span class="dname">${DIAS_NOME[parse(data).getDay()]}</span><span class="muted">${TIPO_ICO[tp]} ${TIPO_TXT[tp]}</span></div>
        <div class="row between"><span class="small"><span class="muted">Almoço:</span> ${esc(porId(pl.almoco).n)}</span><button class="btn sm" data-act="trocar" data-d="${data}" data-s="almoco">⇄</button></div>
        <div class="row between"><span class="small"><span class="muted">Jantar:</span> ${esc(porId(pl.jantar).n)}</span><button class="btn sm" data-act="trocar" data-d="${data}" data-s="jantar">⇄</button></div></div>`;
    }
    h += `</div><button class="btn full" data-act="novasemana" data-v="${wk}">🎲 Gerar outra ementa para esta semana</button>
      <p class="muted">Peixe e carne alternam, com pratos de leguminosas a meio. Toca em ⇄ para ver pratos alternativos. As tuas porções ajustam-se ao treino de cada dia; a família come doses normais.</p>`;
  } else {
    const L = compras(wk), chk = S.compras[wk] || {};
    const pessoas = S.familia.length + 1;
    h += `<div class="card"><div class="row between"><h2>🛒 Para ${pessoas} ${pessoas === 1 ? 'pessoa' : 'pessoas'}</h2><button class="btn sm" data-act="partilhar" data-v="${wk}">Partilhar</button></div>
      <p class="muted">Almoços, jantares${S.perfil.sopa ? ', sopa' : ''} e os teus pequenos-almoços e lanches. Não inclui sal, especiarias, limão nem ervas.</p>`;
    for (const g of L) {
      h += `<h3>${g.s}</h3>`;
      for (const it of g.itens) h += `<label class="chk ${chk[it.k] ? 'done' : ''}"><input type="checkbox" data-act="chk" data-w="${wk}" data-k="${it.k}" ${chk[it.k] ? 'checked' : ''}><span>${esc(it.n)}</span><span class="q">${it.q}</span></label>`;
    }
    h += `</div>`;
  }
  return h;
}

function vTreino() {
  const fds = [0, 6].includes(parse(hoje()).getDay());
  const wk = fds ? addDias(segunda(hoje()), 7) : segunda(hoje());
  let h = `<div class="card"><h2>${fds ? 'Próxima semana' : 'Esta semana'}</h2>`;
  for (let i = 0; i < 5; i++) {
    const data = addDias(wk, i), tp = tipoPlaneado(data), d = S.dias[data] || {}, s = sessaoPrevista(data);
    const est = d.estado === 'feito' ? '<span class="pill">✓ feito</span>' : d.estado === 'nao' ? '<span class="pill bad">falhado</span>' : data < hoje() && data >= S.inicio ? '<span class="pill grey">por marcar</span>' : '';
    h += `<div class="row between" style="padding:6px 0"><span class="${data === hoje() ? 'dname' : ''}">${DIAS_CURTO[parse(data).getDay()]} · ${TIPO_ICO[tp]} ${tp === 'ginasio' ? (s ? s.n : 'Ginásio') : 'Futebol 1 h'}</span>${est}</div>`;
  }
  h += `<div class="muted">Sábado e domingo: descanso. Se falhares um treino de ginásio, o seguinte retoma onde ficaste.</div></div>`;

  const t = sessaoTreino();
  const rasc = S.rascunho && S.rascunho.id === t.id ? S.rascunho : null;
  h += `<div class="card"><div class="row between"><h2>${t === sessaoAtual() ? 'Próximo treino' : 'Treino de hoje'}: ${t.n}</h2><span class="pill">40 min</span></div>
    <div class="muted">${t.foco}</div>
    <div class="note green">Aquecimento (3 min): passadeira ou bicicleta leve, rodar braços e anca. Depois: funcional → máquinas → cardio.</div>`;
  const last = ultimoLog(t.id);
  let bloco = '';
  t.ex.forEach((ex0, ei) => {
    const ex = exAtivo(t, ei), lastE = ultimoLogEx(t, ei);
    if (ex.b !== bloco) {
      if (bloco) h += `</div>`;
      bloco = ex.b;
      h += `<div class="blk blk-${bloco}"><div class="blkh">${BLOCOS[bloco].t}</div><div class="muted">${BLOCOS[bloco].info}</div>`;
    }
    const sg = sugestao(t.id, ei);
    const col = ex.b === 'cardio' ? ['nível', 'min'] : ex.b === 'func' ? [ex.kg ? 'kg' : '', 'reps em 40 s'] : ['kg', 'reps'];
    const desc = ex.b === 'cardio' ? esc(ex.plano)
      : ex.b === 'func' ? `${ex.s} voltas × 40 s`
      : `${ex.s} séries × ${ex.r[0] === ex.r[1] ? ex.r[0] : ex.r[0] + '–' + ex.r[1]} repetições · descanso ${ex.d} s`;
    const tbtn = (ALT[ex0.img] ? `<button class="btn sm" data-act="trocarex" data-e="${ei}">⇄ Trocar</button>` : '')
      + (ex.b === 'cardio' ? '' : `<button class="btn sm" data-act="timer" data-v="${ex.d}">⏱ ${ex.d}s</button>`);
    h += `<div class="ex"><div class="row between" style="align-items:flex-start"><b>${esc(ex.n)}</b><span class="row" style="gap:4px">${tbtn}</span></div>
      ${ex.trocado ? `<div><span class="pill ${ex.trocado === 'hoje' ? 'warn' : 'blue'}">${ex.trocado === 'hoje' ? 'Trocado só hoje' : 'Trocado no plano'}</span> <span class="muted">em vez de ${esc(ex.orig.n)}</span></div>` : ''}
      <div class="muted">${desc}</div>
      <div class="fotos"><figure data-act="zoom" data-v="${ex.img}_0"><img loading="lazy" src="img/${ex.img}_0.jpg" alt=""><figcaption>Início</figcaption></figure>
        <figure data-act="zoom" data-v="${ex.img}_1"><img loading="lazy" src="img/${ex.img}_1.jpg" alt=""><figcaption>Fim</figcaption></figure></div>
      <details class="como"><summary>Como fazer corretamente</summary><ol>${ex.como.map(c => `<li>${esc(c)}</li>`).join('')}</ol></details>
      <div style="margin-top:6px"><span class="pill wrap ${sg.cls}">${esc(sg.txt)}</span></div>
      <div class="sets"><span class="h">${ex.b === 'func' ? 'Volta' : ex.b === 'cardio' ? '' : 'Série'}</span><span class="h">${col[0]}</span><span class="h">${col[1]}</span><span></span>`;
    for (let si = 0; si < ex.s; si++) {
      const v = rasc && rasc.sets[ei] && rasc.sets[ei][si] || {};
      const pv = lastE && lastE.sets[ei] && lastE.sets[ei][si] || {};
      const ok = v.reps !== undefined && v.reps !== '';
      const ph1 = pv.kg !== undefined && pv.kg !== '' ? esc(pv.kg) : col[0] || '—';
      const ph2 = pv.reps !== undefined && pv.reps !== '' ? esc(pv.reps) : ex.b === 'maq' ? ex.r[1] : ex.b === 'cardio' ? ex.r[0] : '';
      h += `<span class="n">${ex.b === 'cardio' ? '' : si + 1}</span>
        ${col[0] ? `<input inputmode="decimal" placeholder="${ph1}" value="${v.kg !== undefined ? esc(v.kg) : ''}" data-act="set" data-e="${ei}" data-s="${si}" data-f="kg">` : '<span></span>'}
        <input inputmode="numeric" placeholder="${ph2}" value="${v.reps !== undefined ? esc(v.reps) : ''}" data-act="set" data-e="${ei}" data-s="${si}" data-f="reps">
        <span class="d ${ok ? 'on' : ''}">●</span>`;
    }
    h += `</div></div>`;
  });
  if (bloco) h += `</div>`;
  h += `<button class="btn pri full" style="margin-top:10px" data-act="terminar">Terminar treino e guardar</button>
    <div class="muted" style="margin-top:6px">Os valores a cinzento são os da última vez. Fica guardado como treino de hoje.</div></div>`;

  h += `<div class="card"><h2>⚽ Dia de futebol</h2><ul class="ing">
    <li>Refeição com hidratos 3 h antes (já está no plano desse dia).</li>
    <li>Aquecimento de 10 min: corrida leve, mobilidade de anca, sprints curtos.</li>
    <li>Bebe 500 ml de água na hora antes e vai bebendo durante o jogo.</li>
    <li>Depois: o lanche pós-futebol com proteína e hidratos.</li></ul></div>`;

  const hist = [];
  for (const [tid, l] of Object.entries(S.logs)) for (const x of l) hist.push({ tid, data: x.data });
  hist.sort((a, b) => b.data.localeCompare(a.data));
  if (hist.length) {
    h += `<div class="card"><h2>Histórico</h2>${hist.slice(0, 10).map(x => `<div class="row between small" style="padding:4px 0"><span>${bonito(x.data)}</span><span class="pill grey">${esc((TREINOS.find(t => t.id === x.tid) || { n: 'Treino' }).n)}</span></div>`).join('')}</div>`;
  }
  return h;
}

function vPerfil() {
  const p = S.perfil;
  let h = `<div class="card"><h2>Os teus dados</h2>
    <label class="f">Nome</label><input data-act="pf" data-k="nome" value="${esc(p.nome)}">
    <div class="grid2"><div><label class="f">Sexo</label><select data-act="pf" data-k="sexo"><option value="M" ${p.sexo === 'M' ? 'selected' : ''}>Masculino</option><option value="F" ${p.sexo === 'F' ? 'selected' : ''}>Feminino</option></select></div>
    <div><label class="f">Idade</label><input inputmode="numeric" data-act="pf" data-k="idade" value="${esc(p.idade)}"></div>
    <div><label class="f">Peso (kg)</label><input inputmode="decimal" data-act="pf" data-k="peso" value="${esc(p.peso)}"></div>
    <div><label class="f">Altura (cm)</label><input inputmode="numeric" data-act="pf" data-k="altura" value="${esc(p.altura)}"></div></div>
    <label class="f">Objetivo</label><select data-act="pf" data-k="objetivo">
      <option value="perder" ${p.objetivo === 'perder' ? 'selected' : ''}>Perder gordura</option>
      <option value="manter" ${p.objetivo === 'manter' ? 'selected' : ''}>Manter e ganhar forma</option>
      <option value="ganhar" ${p.objetivo === 'ganhar' ? 'selected' : ''}>Ganhar massa muscular</option></select>
    <div class="grid2"><div><label class="f">Dia do futebol</label><select data-act="pf" data-k="futebolDia">
      ${[1, 2, 3, 4, 5].map(i => `<option value="${i}" ${+p.futebolDia === i ? 'selected' : ''}>${DIAS_NOME[i]}</option>`).join('')}</select></div>
    <div><label class="f">Treino de ginásio</label><select data-act="pf" data-k="horaTreino">
      <option value="manha" ${p.horaTreino === 'manha' ? 'selected' : ''}>De manhã</option>
      <option value="tarde" ${p.horaTreino !== 'manha' ? 'selected' : ''}>Ao fim do dia</option></select></div></div>
    <label class="chk" style="margin-top:8px"><input type="checkbox" data-act="pfchk" data-k="sopa" ${p.sopa ? 'checked' : ''}><span>Sopa de legumes ao jantar</span></label>`;
  if (perfilCompleto()) {
    const a = metas('descanso'), b = metas('ginasio'), c = metas('futebol');
    h += `<div class="note green">Descanso: ${fmt(a.k)} kcal · Ginásio: ${fmt(b.k)} kcal · Futebol: ${fmt(c.k)} kcal. Proteína: ${a.p} g por dia.</div>`;
  }
  h += `</div>`;

  h += `<div class="card"><h2>👨‍👩‍👧 Família</h2><p class="muted">Quem come contigo ao almoço e ao jantar. A idade serve para calcular a dose de cada um.</p>
    <div class="member muted small"><span>Nome</span><span>Idade</span><span>Sexo</span><span></span></div>`;
  S.familia.forEach((m, i) => {
    h += `<div class="member"><input value="${esc(m.nome)}" data-act="fam" data-i="${i}" data-k="nome" placeholder="Nome">
      <input inputmode="numeric" value="${esc(m.idade)}" data-act="fam" data-i="${i}" data-k="idade">
      <select data-act="fam" data-i="${i}" data-k="sexo"><option value="F" ${m.sexo === 'F' ? 'selected' : ''}>F</option><option value="M" ${m.sexo === 'M' ? 'selected' : ''}>M</option></select>
      <button class="icon" data-act="famdel" data-i="${i}">✕</button></div>
      <div class="muted" style="margin:-2px 0 8px">≈ ${fmt(doseFamiliar(m), 2)} dose por refeição</div>`;
  });
  h += `<button class="btn full" data-act="famadd">+ Adicionar pessoa</button></div>`;

  const EX = [['peixe', 'Peixe'], ['marisco', 'Marisco'], ['porco', 'Porco'], ['carne', 'Toda a carne (vegetariano)'], ['lactose', 'Lactose'], ['gluten', 'Glúten'], ['ovo', 'Ovo'], ['frutos_secos', 'Frutos secos']];
  h += `<div class="card"><h2>Não comemos…</h2><p class="muted">O que escolheres aqui sai das ementas (alergias, intolerâncias ou só não gostarem).</p>
    ${EX.map(([k, n]) => `<label class="chk"><input type="checkbox" data-act="excl" data-k="${k}" ${p.excl.includes(k) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`;

  const ng = (S.naoGosto || []).map(porId).filter(Boolean);
  h += `<div class="card"><h2>👎 Pratos que não querem</h2>${ng.length ? ng.map(x => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="small">${esc(x.n)}</span><button class="btn sm" data-act="gostar" data-v="${x.id}">Repor</button></div>`).join('')
    : '<p class="muted">Ainda nenhum. Quando trocares um prato com "Sempre (não gosto)", aparece aqui e podes repô-lo.</p>'}</div>`;
  h += `<div class="card"><h2>⚖️ Evolução do peso</h2><div class="row"><input inputmode="decimal" id="novopeso" placeholder="Peso de hoje (kg)"><button class="btn pri" data-act="peso">Registar</button></div>${grafPeso()}</div>`;

  h += `<div class="card"><h2>Cópia de segurança</h2><p class="muted">Copia este texto para guardar os teus dados, ou cola uma cópia antiga e toca em Restaurar.</p>
    <textarea id="backup">${esc(JSON.stringify(S))}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn" style="flex:1" data-act="exportar">Partilhar cópia</button><button class="btn" style="flex:1" data-act="importar">Restaurar</button></div></div>
    <p class="muted" style="padding:0 6px">As metas são estimativas para adultos saudáveis. Não substituem um nutricionista nem um personal trainer, sobretudo com lesões, doenças ou medicação.</p>`;
  return h;
}

function grafPeso() {
  const P = S.pesos.slice(-30);
  if (P.length < 2) return P.length ? `<p class="muted">Primeiro registo: ${fmt(P[0].kg, 1)} kg em ${bonito(P[0].data)}.</p>` : '<p class="muted">Regista o peso 1 vez por semana, de manhã e em jejum.</p>';
  const ks = P.map(x => x.kg), mn = Math.min(...ks) - 1, mx = Math.max(...ks) + 1, W = 300, H = 140;
  const pts = P.map((x, i) => [10 + i * (W - 20) / (P.length - 1), H - 15 - (x.kg - mn) / (mx - mn) * (H - 30)]);
  const dif = P[P.length - 1].kg - P[0].kg;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline fill="none" stroke="#15803d" stroke-width="2.5" points="${pts.map(p => p.join(',')).join(' ')}"/>
    ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#15803d"/>`).join('')}
    <text x="10" y="12" font-size="11" fill="#66706a">${fmt(mx - 1, 1)} kg</text><text x="10" y="${H - 2}" font-size="11" fill="#66706a">${fmt(mn + 1, 1)} kg</text></svg>
    <p class="muted">${fmt(P[P.length - 1].kg, 1)} kg agora · ${dif > 0 ? '+' : ''}${fmt(dif, 1)} kg desde ${bonito(P[0].data)}</p>`;
}

// ---------- Temporizador de descanso ----------
function renderTimer() {
  let el = $('#timerbox');
  if (!UI.timer) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'timerbox'; el.className = 'timer'; document.body.appendChild(el); }
  const left = Math.max(0, Math.ceil((UI.timer.end - Date.now()) / 1000));
  el.innerHTML = left > 0 ? `<span>Descanso</span><b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b><button class="btn sm" data-act="timerstop">Parar</button>`
    : `<span>Próxima série! 💪</span><button class="btn sm" data-act="timerstop">OK</button>`;
}
setInterval(() => {
  if (!UI.timer) return;
  if (!UI.timer.done && Date.now() >= UI.timer.end) {
    UI.timer.done = true;
    try { if (window.Android && Android.vibrate) Android.vibrate(600); else if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {}
  }
  renderTimer();
}, 500);

// ---------- Partilhar ----------
function partilhar(txt) {
  if (window.Android && Android.share) { Android.share(txt); return; }
  if (navigator.share) { navigator.share({ text: txt }).catch(() => {}); return; }
  try { navigator.clipboard.writeText(txt); toast('Copiado'); } catch (e) { toast('Não foi possível partilhar'); }
}

// ---------- Eventos ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v;
  if (b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
  switch (a) {
    case 'tab': UI.tab = v; window.scrollTo(0, 0); break;
    case 'dia': UI.dia = addDias(UI.dia, +v); break;
    case 'marcar': marcar(b.dataset.d, v); break;
    case 'trocar': abrirPratos(b.dataset.d, b.dataset.s); return;
    case 'pratosel': aplicarPrato(b.dataset.d, b.dataset.s, b.dataset.id, b.dataset.m); fecharTrocas();
      toast(b.dataset.m === 'sempre' ? 'Trocado em todas as semanas · lista atualizada' : 'Trocado · lista de compras atualizada'); break;
    case 'gostar': S.naoGosto = (S.naoGosto || []).filter(x => x !== v); save(); toast('Volta a aparecer nas próximas ementas'); break;
    case 'agua': { const d = S.dias[b.dataset.d] = S.dias[b.dataset.d] || {}; d.agua = d.agua === +v ? +v - 1 : +v; save(); break; }
    case 'refsub': UI.refSub = v; break;
    case 'sem': UI.semanaOff = clamp(UI.semanaOff + +v, -4, 4); break;
    case 'novasemana': S.semanas[v] = gerarSemana(v, String(Date.now())); delete S.compras[v]; save(); toast('Nova ementa'); break;
    case 'partilhar': {
      const L = compras(v), chk = S.compras[v] || {};
      const txt = '🛒 Lista de compras – semana de ' + bonito(v) + '\n' + L.map(g => '\n' + g.s.toUpperCase() + '\n' + g.itens.filter(i => !chk[i.k]).map(i => '• ' + i.n + ' – ' + i.q).join('\n')).join('\n');
      partilhar(txt); return;
    }
    case 'trocarex': abrirTrocas(+b.dataset.e); return;
    case 'fechar': if (e.target === b || b.tagName === 'BUTTON') fecharTrocas(); return;
    case 'altsel': definirTroca(sessaoTreino().id, +b.dataset.e, b.dataset.img, b.dataset.m); fecharTrocas(); toast(b.dataset.m === 'hoje' ? 'Trocado só para hoje' : 'Trocado no plano'); break;
    case 'altreset': reporTroca(sessaoTreino().id, +b.dataset.e); fecharTrocas(); toast('Exercício original reposto'); break;
    case 'zoom': {
      const z = document.createElement('div'); z.className = 'zoom'; z.innerHTML = `<img src="img/${v}.jpg" alt="">`;
      z.addEventListener('click', ev => { ev.stopPropagation(); z.remove(); }); document.body.appendChild(z); return;
    }
    case 'timer': UI.timer = { end: Date.now() + +v * 1000 }; break;
    case 'timerstop': UI.timer = null; break;
    case 'terminar': {
      const t = sessaoTreino(), r = S.rascunho && S.rascunho.id === t.id ? S.rascunho : null;
      if (!r || !r.sets.some(x => x && x.some(s => s && s.reps !== undefined && s.reps !== ''))) { toast('Regista pelo menos uma série'); return; }
      const data = hoje();
      (S.logs[t.id] = S.logs[t.id] || []).push({ data, imgs: t.ex.map((_, i) => exAtivo(t, i).img), sets: t.ex.map((_, i) => (r.sets[i] || []).map(s => s || {})) });
      const d = S.dias[data] = S.dias[data] || {};
      if (d.estado === 'feito' && d.treinoId) { /* já marcado: corrige o tipo */ d.treinoId = t.id; }
      else { d.estado = 'feito'; d.treinoId = t.id; S.rot++; if (tipoPlaneado(data) === 'descanso') d.extra = 'ginasio'; }
      S.rascunho = null; save(); toast('Treino guardado 💪'); UI.tab = 'hoje'; UI.dia = data; window.scrollTo(0, 0); break;
    }
    case 'famadd': S.familia.push({ nome: '', idade: '', sexo: 'F' }); save(); break;
    case 'famdel': S.familia.splice(+b.dataset.i, 1); save(); break;
    case 'peso': {
      const kg = parseFloat(($('#novopeso').value || '').replace(',', '.'));
      if (!(kg > 30 && kg < 300)) { toast('Peso inválido'); return; }
      const data = hoje(); S.pesos = S.pesos.filter(x => x.data !== data); S.pesos.push({ data, kg }); S.pesos.sort((a, b) => a.data.localeCompare(b.data));
      S.perfil.peso = kg; save(); toast('Registado'); break;
    }
    case 'exportar': partilhar(JSON.stringify(S)); return;
    case 'importar': {
      try { const o = JSON.parse($('#backup').value); if (!o.perfil) throw 0; S = Object.assign(defaultState(), o); save(); toast('Dados restaurados'); }
      catch (err) { toast('Texto inválido'); return; }
      break;
    }
    default: return;
  }
  render();
});

document.addEventListener('change', e => {
  const el = e.target, a = el.dataset && el.dataset.act; if (!a) return;
  if (a === 'pf') { S.perfil[el.dataset.k] = el.value.replace(',', '.'); save(); render(); }
  else if (a === 'pfchk') { S.perfil[el.dataset.k] = el.checked; save(); render(); }
  else if (a === 'excl') {
    const k = el.dataset.k, ex = new Set(S.perfil.excl); el.checked ? ex.add(k) : ex.delete(k); S.perfil.excl = [...ex];
    // refaz as ementas a partir desta semana
    const wk = segunda(hoje()); for (const w of Object.keys(S.semanas)) if (w >= wk) delete S.semanas[w];
    save(); render();
  }
  else if (a === 'fam') { S.familia[+el.dataset.i][el.dataset.k] = el.value; save(); render(); }
  else if (a === 'extra') { const d = S.dias[el.dataset.d] = S.dias[el.dataset.d] || {}; if (el.value) d.extra = el.value; else delete d.extra; save(); render(); }
  else if (a === 'chk') { const c = S.compras[el.dataset.w] = S.compras[el.dataset.w] || {}; if (el.checked) c[el.dataset.k] = true; else delete c[el.dataset.k]; save(); el.closest('.chk').classList.toggle('done', el.checked); }
});

document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || el.dataset.act !== 'set') return;
  const t = sessaoTreino();
  if (!S.rascunho || S.rascunho.id !== t.id) S.rascunho = { id: t.id, sets: [] };
  const ei = +el.dataset.e, si = +el.dataset.s;
  const row = S.rascunho.sets[ei] = S.rascunho.sets[ei] || [];
  const cell = row[si] = row[si] || {};
  cell[el.dataset.f] = el.value.replace(',', '.');
  // ao escrever as reps, preenche o kg com o da série anterior ou da última vez
  if (el.dataset.f === 'reps' && (cell.kg === undefined || cell.kg === '')) {
    const prev = row[si - 1] && row[si - 1].kg;
    const last = ultimoLogEx(t, ei), lk = last && last.sets[ei] && last.sets[ei][si] && last.sets[ei][si].kg;
    const kg = prev || lk;
    if (kg) { cell.kg = kg; const k = el.previousElementSibling; if (k) k.value = kg; }
  }
  save();
  const dot = el.nextElementSibling && el.nextElementSibling.classList.contains('d') ? el.nextElementSibling : null;
  if (dot) dot.classList.toggle('on', !!cell.reps);
});

document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => { UI.tab = b.dataset.tab; window.scrollTo(0, 0); render(); }));

// Ao voltar à app noutro dia, mostra o dia certo
document.addEventListener('visibilitychange', () => { if (!document.hidden) { UI.dia = hoje(); render(); } });

render();
