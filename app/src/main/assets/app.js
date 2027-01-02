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
      futebolDia: 3, horaTreino: 'tarde', sopa: true, excl: [], diasEmenta: [1, 2, 3, 4] },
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
let NOSAVE = false;
function save() { if (NOSAVE) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

let UI = { wiz: null, tab: 'hoje', dia: hoje(), semanaOff: [0, 6].includes(new Date().getDay()) ? 1 : 0, refSub: 'semana', timer: null };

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
function porId(id) { if (id === 'livre') return LIVRE; return RECEITAS.find(r => r.id === id) || PEQ.find(r => r.id === id) || Object.values(LANCHES).flat().find(r => r.id === id); }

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
  const ajuste = p.objetivo === 'perder' ? -Math.round((+p.ritmo || 0.5) * 7700 / 7) : p.objetivo === 'ganhar' ? 300 : 0;
  const kmin = Math.max(bmr, p.sexo === 'M' ? 1500 : 1200); // nunca abaixo do metabolismo basal
  const extra = p.objetivo === 'perder' ? (+p.ajusteKcal || 0) : 0; // ajustes das revisões quinzenais
  const k = Math.round(Math.max(kmin, bmr * 1.35 + treino + ajuste + extra) / 10) * 10;
  // perder: 1,6 g por kg do peso-objetivo (realista e suficiente para manter músculo)
  const prot = p.objetivo === 'perder' ? Math.round((+p.alvo || w) * 1.6) : Math.round(w * 1.8);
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
    d.push({ almoco: escolhe(catA), jantar: escolhe(catJ), peq: pick(PEQ), pre: pick(LANCHES.pre), pos: pick(LANCHES.pos), lanche: pick(LANCHES.lanche) });  // mm/mt escolhidos depois, conforme a meta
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
function baseDoSlot(slot) { return slot === 'almoco' || slot === 'jantar' ? RECEITAS : slot === 'peq' ? PEQ : slot === 'mm' || slot === 'mt' ? LANCHES.lanche : LANCHES[slot]; }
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
  const nome = { almoco: 'almoço', jantar: 'jantar', peq: 'pequeno-almoço', pre: 'lanche antes do treino', pos: 'pós-treino', lanche: 'lanche', mm: 'meio da manhã', mt: 'meio da tarde' }[slot];
  let h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">Trocar ${nome}</h2><button class="icon" data-act="fechar">✕</button></div>
    <p class="muted">${bonito(data)} · agora: <b>${esc(atual.n)}</b></p>
    <p class="muted"><b>Só neste dia</b> troca apenas esta refeição. <b>Sempre</b> é para pratos de que não gostam: sai das ementas e é trocado nas semanas já planeadas. A lista de compras atualiza sozinha.</p>`;
  h += `<div class="alt"><div style="flex:1"><div class="name">🍴 Troca livre</div><div class="muted">Comes outra coisa nesta refeição (fora, take-away, o que houver). Registas o que comeste e eu faço as contas.${slot === 'jantar' && jantarParaAmanha(data) ? ' O almoço de amanhã deixa de ser sobras e passa a ser um prato do plano.' : ''}</div>
    <button class="btn sm" style="margin-top:6px" data-act="pratolivre" data-d="${data}" data-s="${slot}">Troca livre (só neste dia)</button></div></div>`;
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
  dia[slot] = id; if (dia.fora) delete dia.fora[slot];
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
// O teu pequeno-almoço (montado no questionário). null = não tomas; undefined = ainda não definido
function peqProprio() {
  const it = S.perfil.peqItens;
  if (!it) return undefined;
  const ids = Object.keys(it).filter(k => it[k] > 0);
  if (!ids.length) return null;
  const ing = {}, nomes = [];
  for (const id of ids) {
    const x = PEQ_ITENS.find(p => p.id === id); if (!x) continue;
    nomes.push((it[id] > 1 ? it[id] + '× ' : '') + x.n);
    for (const [k, g] of Object.entries(x.ing)) ing[k] = (ing[k] || 0) + g * it[id];
  }
  return { id: 'meu', n: nomes.join(' + '), ing, proprio: true };
}
// Lanche a meio da manhã/tarde: escolhe um com calorias perto do orçamento (≈10 % da meta)
function lancheSugerido(data, slot, pool, alvo) {
  // perto do orçamento de calorias e, de preferência, com proteína (sacia mais)
  const l = lista(pool).map(x => { const n = nutri(x.ing); return { x, d: Math.abs(n.k - alvo) - n.p * 4 }; }).sort((a, b) => a.d - b.d).slice(0, 4);
  const r = rng(data + slot)();
  return l[Math.floor(r * l.length)].x.id;
}
function refeicoesDia(data) {
  const tipo = tipoEfetivo(data), pl = planoDia(data), m = metas(tipo);
  const tarde = S.perfil.horaTreino !== 'manha' || tipo === 'futebol';
  const orc = m.k * 0.1;
  for (const sl of ['mm', 'mt']) if (!pl[sl] || !porId(pl[sl])) { pl[sl] = lancheSugerido(data, sl, LANCHES.lanche, orc); save(); }
  const pp = peqProprio();
  const E = {};
  if (pp !== null) E.peq = { slot: 'peq', label: pp ? 'Pequeno-almoço (o teu)' : 'Pequeno-almoço', item: pp || porId(pl.peq) };
  if (tipo === 'descanso') {
    E.mm = { slot: 'mm', label: 'Meio da manhã', item: porId(pl.mm) };
    E.mt = { slot: 'mt', label: 'Meio da tarde', item: porId(pl.mt) };
  } else if (tarde) {
    E.mm = { slot: 'mm', label: 'Meio da manhã', item: porId(pl.mm) };
    E.pre = { slot: 'pre', label: tipo === 'futebol' ? 'Meio da tarde (antes do futebol)' : 'Meio da tarde (antes do treino)', item: porId(pl.pre) };
    E.pos = { slot: 'pos', label: tipo === 'futebol' ? 'Depois do futebol' : 'Pós-treino', item: porId(pl.pos) };
  } else {
    E.pos = { slot: 'pos', label: 'Meio da manhã (pós-treino)', item: porId(pl.pos) };
    E.mt = { slot: 'mt', label: 'Meio da tarde', item: porId(pl.mt) };
  }
  const extras = Object.values(E);
  // troca livre: a refeição passa a ser o que registares (ou uma estimativa enquanto não registas)
  for (const e of extras) {
    e.dose = 1;
    if (isLivre(data, e.slot)) { const c = comidoSlot(data, e.slot); e.est = c.k || nutri(e.item.ing).k; e.livre = true; e.comido = c; e.item = ITEM_LIVRE; }
  }
  const sob = almocoSobras(data);
  const almLivre = sob === 'livre' || isLivre(data, 'almoco'), janLivre = isLivre(data, 'jantar');
  const alm = almLivre ? ITEM_LIVRE : porId(sob || pl.almoco), jan = janLivre ? ITEM_LIVRE : porId(pl.jantar);
  const lAlm = sob === 'livre' ? 'Almoço · sobras de domingo' : almLivre ? 'Almoço · troca livre' : sob ? 'Almoço · sobras do jantar de ontem' : 'Almoço';
  const lJan = janLivre ? 'Jantar · troca livre' : jantarParaAmanha(data) ? 'Jantar · faz a dobrar para o almoço de amanhã' : 'Jantar';
  const kExtras = extras.reduce((s, e) => s + (e.livre ? e.est : nutri(e.item.ing).k), 0);
  const base = m.k - kExtras;
  const reserva = Math.round(base * 0.42 / 10) * 10; // o que se aponta para uma refeição principal livre
  const cA = almLivre ? comidoSlot(data, 'almoco') : null, cJ = janLivre ? comidoSlot(data, 'jantar') : null;
  const kA = almLivre ? (cA.k || reserva) : 0, kJ = janLivre ? (cJ.k || reserva) : 0;
  const sopaOn = S.perfil.sopa && !janLivre;
  const kMainsPlan = (almLivre ? 0 : nutri(alm.ing).k) + (janLivre ? 0 : nutri(jan.ing).k) + (sopaOn ? nutri(SOPA.ing).k : 0);
  const dose = kMainsPlan > 0 ? clamp(Math.round((base - kA - kJ) / kMainsPlan * 20) / 20, 0.6, 2.2) : 1;
  const main = (slot, label, item) => {
    const lv = slot === 'almoco' ? almLivre : janLivre;
    return { slot, label, item, dose, main: true, livre: lv, auto: slot === 'almoco' && sob === 'livre', kAlvo: reserva, comido: slot === 'almoco' ? cA : cJ,
      sobras: slot === 'almoco' && !!sob && sob !== 'livre', dobro: slot === 'jantar' && !janLivre && jantarParaAmanha(data) };
  };
  let ordem;
  if (tipo === 'descanso') ordem = [E.peq, E.mm, main('almoco', lAlm, alm), E.mt, main('jantar', lJan, jan)];
  else if (tarde) ordem = [E.peq, E.mm, main('almoco', lAlm, alm), E.pre, { treino: tipo }, E.pos, main('jantar', lJan, jan)];
  else ordem = [E.peq, { treino: tipo }, E.pos, main('almoco', lAlm, alm), E.mt, main('jantar', lJan, jan)];
  ordem = ordem.filter(Boolean);
  let tot = { k: 0, p: 0, c: 0, f: 0 };
  const junta = (k, p) => { tot.k += k; tot.p += p; tot.c += k * 0.45 / 4; tot.f += k * 0.3 / 9; };
  for (const o of ordem) {
    if (!o.item) continue;
    if (o.livre) { const c = o.comido || { k: 0, p: 0 }; if (c.k) junta(c.k, c.p); else { const k = o.main ? o.kAlvo : o.est; junta(k, k * 0.25 / 4); } continue; }
    const n = nutri(o.item.ing, o.dose); for (const k in tot) tot[k] += n[k];
  }
  if (sopaOn) { const n = nutri(SOPA.ing, dose); for (const k in tot) tot[k] += n[k]; }
  return { tipo, metas: m, ordem, dose, tot, sopaOn };
}

// Dicas sobre o pequeno-almoço habitual
function dicasPeq() {
  const it = S.perfil.peqItens || {}, pp = peqProprio(), m = metas('descanso'), out = [];
  if (pp === null) { out.push('Sem pequeno-almoço, o lanche a meio da manhã é ainda mais importante para não chegares ao almoço cheio de fome.'); return out; }
  if (!pp) return out;
  const n = nutri(pp.ing);
  if (it.croissant || it.pastel || it.bolachas) out.push('Troca o bolo/croissant/bolachas por pão integral com fiambre de peru: menos calorias e ficas saciado mais tempo.');
  if (n.p < 15) out.push(`Tem pouca proteína (${fmt(n.p)} g). Junta um skyr, um ovo ou fiambre de peru para teres menos fome a meio da manhã.`);
  if (it.acucar) out.push(`Cada pacote de açúcar são ~25 kcal. Tenta reduzir aos poucos.`);
  if (it.sumo) out.push('Prefere a fruta inteira ao sumo: tem fibra e sacia mais.');
  if (n.k > m.k * 0.3) out.push(`Tem ${fmt(n.k)} kcal, muito para o teu objetivo (ideal até ~${fmt(m.k * 0.25)} kcal).`);
  if (!out.length) out.push('Bom pequeno-almoço para o teu objetivo 👍');
  return out;
}

// ---------- Plano de perda de peso ----------
function planoPeso() {
  const p = S.perfil;
  if (p.objetivo !== 'perder' || !+p.alvo || !+p.pesoInicial || !p.dataPlano) return null;
  const ritmo = +p.ritmo || 0.5, ini = +p.pesoInicial, alvo = +p.alvo, total = ini - alvo;
  const semanas = Math.ceil(total / ritmo);
  const fim = addDias(p.dataPlano, semanas * 7);
  const decorridas = Math.max(0, (parse(hoje()) - parse(p.dataPlano)) / 864e5 / 7);
  const esperado = Math.max(alvo, ini - ritmo * decorridas);
  const ult = S.pesos.length ? S.pesos[S.pesos.length - 1] : { kg: +p.peso, data: p.dataPlano };
  const atual = +ult.kg;
  const prog = clamp((ini - atual) / total, 0, 1);
  const diasSemPesar = (parse(hoje()) - parse(ult.data)) / 864e5;
  return { ritmo, ini, alvo, total, semanas, fim, esperado, atual, prog, diasSemPesar };
}
const PESAGEM_DIAS = 15;
function ultimaRevisao() {
  const r = S.perfil.ultimaRevisao;
  return r && r.data ? r : { data: S.perfil.dataPlano || hoje(), kg: +S.perfil.pesoInicial || +S.perfil.peso };
}
// Compara o ritmo real com o planeado e ajusta as calorias (passos de 100–150 kcal)
function reverPlano(kg) {
  const p = S.perfil, P = planoPeso();
  if (!P) return null;
  const rv = ultimaRevisao(), dias = (parse(hoje()) - parse(rv.data)) / 864e5;
  if (dias < 12) return null; // revisão só de ~15 em 15 dias
  const semanas = dias / 7, ritmoReal = (rv.kg - kg) / semanas, prev = P.ritmo;
  const antes = metas('descanso').k;
  let delta = 0, titulo, txt;
  if (kg <= +p.alvo) {
    titulo = 'Objetivo atingido! 🎉'; txt = `Chegaste aos ${fmt(kg, 1)} kg. Vai ao Perfil e muda o objetivo para "Manter", para as calorias subirem.`;
  } else if (ritmoReal < 0) {
    delta = -150; titulo = 'O peso subiu um pouco';
    txt = `Subiste ${fmt(-ritmoReal * semanas, 1)} kg em ${Math.round(dias)} dias. Pode ser retenção de líquidos, mas por precaução baixei 150 kcal por dia. Confirma se estás a seguir as porções e os lanches.`;
  } else if (ritmoReal < prev * 0.5) {
    delta = -150; titulo = 'Estás a perder mais devagar do que o plano';
    txt = `Perdeste ${fmt(ritmoReal, 2)} kg por semana (o plano é ${fmt(prev, 2)}). Baixei 150 kcal por dia.`;
  } else if (ritmoReal < prev * 0.8) {
    delta = -100; titulo = 'Um pouco abaixo do ritmo';
    txt = `Perdeste ${fmt(ritmoReal, 2)} kg por semana (o plano é ${fmt(prev, 2)}). Baixei 100 kcal por dia.`;
  } else if (ritmoReal > prev * 1.6) {
    delta = 150; titulo = 'Estás a perder depressa demais';
    txt = `Perdeste ${fmt(ritmoReal, 2)} kg por semana (o plano é ${fmt(prev, 2)}). Perder depressa demais faz perder músculo, por isso subi 150 kcal por dia.`;
  } else if (ritmoReal > prev * 1.3) {
    delta = 100; titulo = 'Acima do ritmo previsto';
    txt = `Perdeste ${fmt(ritmoReal, 2)} kg por semana (o plano é ${fmt(prev, 2)}). Subi 100 kcal por dia para manteres um ritmo saudável.`;
  } else {
    titulo = 'No ritmo certo 👍'; txt = `Perdeste ${fmt(ritmoReal, 2)} kg por semana, como previsto. O plano mantém-se.`;
  }
  const velho = +p.ajusteKcal || 0;
  p.ajusteKcal = clamp(velho + delta, -400, 300);
  p.peso = String(kg);
  let depois = metas('descanso').k;
  if (delta < 0 && depois > antes + delta + 20) txt += ' Chegaste ao mínimo de calorias recomendado, por isso em vez de comer ainda menos junta 10 minutos de cardio aos treinos ou uma caminhada de 30 minutos nos dias de descanso.';
  const reg = { data: hoje(), kg, ritmo: Math.round(ritmoReal * 100) / 100, delta: p.ajusteKcal - velho, antes, depois, titulo, txt };
  (S.revisoes = S.revisoes || []).push(reg);
  p.ultimaRevisao = { data: hoje(), kg };
  return reg;
}
function mostrarRevisao(r) {
  fecharTrocas();
  const h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">Revisão do plano</h2><button class="icon" data-act="fechar">✕</button></div>
    <h3 style="text-transform:none;color:var(--ink);font-size:16px">${esc(r.titulo)}</h3><p class="small">${esc(r.txt)}</p>
    <div class="grid2"><div class="stat"><b>${fmt(r.antes)}</b><span>kcal antes (descanso)</span></div><div class="stat"><b>${fmt(r.depois)}</b><span>kcal agora (descanso)</span></div></div>
    <p class="muted">As tuas porções do almoço e do jantar já foram ajustadas. Próxima pesagem: ${bonito(addDias(r.data, PESAGEM_DIAS))}.</p>
    ${r.delta ? '<button class="btn full" data-act="anularrev">Não quero este ajuste</button>' : ''}
    <button class="btn pri full" style="margin-top:8px" data-act="fechar">OK</button></div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
}
function lembrarPesagem() {
  if (UI.wiz !== null || !planoPeso() || S.perfil.lembrouEm === hoje()) return;
  const rv = ultimaRevisao(); if ((parse(hoje()) - parse(rv.data)) / 864e5 < PESAGEM_DIAS) return;
  S.perfil.lembrouEm = hoje(); save();
  const h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">⚖️ Hora de te pesares</h2><button class="icon" data-act="fechar">✕</button></div>
    <p class="small">Passaram 15 dias desde a última pesagem. Pesa-te de manhã, em jejum e depois de ir à casa de banho. Com o peso novo vejo se estás no ritmo e ajusto as calorias se for preciso.</p>
    <div class="row"><input inputmode="decimal" id="novopeso" placeholder="Peso (kg)"><button class="btn pri" data-act="peso">Registar</button></div>
    <button class="btn full" style="margin-top:8px" data-act="fechar">Lembra-me mais tarde</button></div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
}
function cartaoPlano() {
  const P = planoPeso(); if (!P) return '';
  let estado;
  if (P.atual <= P.alvo) estado = '<div class="note green">Objetivo atingido! 🎉 Vai ao Perfil e muda o objetivo para "Manter".</div>';
  else if (P.atual <= P.esperado + 0.5) estado = '<span class="pill">Dentro do plano 👍</span>';
  else estado = '<span class="pill warn">Um pouco atrás: mantém a consistência</span>';
  let h = `<div class="card"><div class="row between"><h2>📉 O teu plano</h2><span class="muted">${fmt(P.ritmo, 2)} kg/semana</span></div>
    <div class="row between small"><span>${fmt(P.ini, 1)} kg</span><b>${fmt(P.atual, 1)} kg</b><span>🎯 ${fmt(P.alvo, 1)} kg</span></div>
    <div class="bar" style="height:10px"><i style="width:${P.prog * 100}%"></i></div>
    <div class="muted" style="margin-top:6px">Perdidos ${fmt(Math.max(0, P.ini - P.atual), 1)} de ${fmt(P.total, 1)} kg · esperado agora: ${fmt(P.esperado, 1)} kg · fim previsto: ${bonito(P.fim)}</div>
    <div style="margin-top:6px">${estado}</div>`;
  const rv = ultimaRevisao(), dRev = Math.floor((parse(hoje()) - parse(rv.data)) / 864e5), falta = PESAGEM_DIAS - dRev;
  if (falta <= 0) h += `<div class="note"><b>⚖️ Pesagem quinzenal:</b> já passaram ${dRev} dias. Pesa-te de manhã, em jejum, e eu revejo o plano se for preciso.</div>
    <div class="row" style="margin-top:6px"><input inputmode="decimal" id="novopeso" placeholder="Peso (kg)"><button class="btn pri" data-act="peso">Registar</button></div>`;
  else h += `<div class="muted" style="margin-top:6px">⚖️ Próxima pesagem e revisão do plano: daqui a ${falta} ${falta === 1 ? 'dia' : 'dias'} (${bonito(addDias(rv.data, PESAGEM_DIAS))}).</div>`;
  if (+S.perfil.ajusteKcal) h += `<div class="muted">Ajuste atual das revisões: ${+S.perfil.ajusteKcal > 0 ? '+' : ''}${S.perfil.ajusteKcal} kcal/dia.</div>`;
  return h + `</div>`;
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

// Dias da semana (0 = domingo) em que a app sugere refeições
function temEmentaDia(i) { const d = S.perfil.diasEmenta; return !Array.isArray(d) || d.includes(i); }
function temEmenta(data) { const d = S.perfil.diasEmenta; return !Array.isArray(d) || d.includes(parse(data).getDay()); }

// O jantar de um dia é o almoço do dia seguinte (quando os dois dias têm ementa)
// Segunda ao almoço são sempre as sobras de domingo: do jantar planeado, ou 'livre' se domingo não tem ementa
const LIVRE = { id: 'livre', n: 'Sobras de domingo', ing: {}, livre: true };
const ITEM_LIVRE = { id: 'livre', n: 'Refeição livre', ing: {}, livre: true };
function isLivre(data, slot) { const d = planoDia(data); return !!(d.livre && d.livre[slot]); }
function setLivre(data, slot, on) { const d = planoDia(data); d.livre = d.livre || {}; if (on) d.livre[slot] = true; else delete d.livre[slot]; save(); }
function comidoSlot(data, slot) {
  const l = ((S.dias[data] || {}).comi || []).filter(x => x.r === slot);
  return { l, k: l.reduce((s, x) => s + x.k * x.q, 0), p: l.reduce((s, x) => s + x.p * x.q, 0) };
}
function almocoSobras(data) {
  const ant = addDias(data, -1);
  if (!temEmenta(data) || isLivre(data, 'almoco')) return null;
  if (temEmenta(ant)) return isLivre(ant, 'jantar') ? null : planoDia(ant).jantar;
  return parse(data).getDay() === 1 ? 'livre' : null;
}
function almocoId(data) { return almocoSobras(data) || planoDia(data).almoco; }
function jantarParaAmanha(data) { const am = addDias(data, 1); return temEmenta(data) && temEmenta(am) && !isLivre(data, 'jantar') && !isLivre(am, 'almoco'); }

// ---------- Lista de compras ----------
function compras(wk) {
  const sem = semana(wk), F = dosesFamilia(), tot = {};
  const add = (ing, f, fora = []) => { for (const [k, g] of Object.entries(ing)) if (!fora.includes(k)) tot[k] = (tot[k] || 0) + g * f; };
  for (let i = 0; i < 7; i++) {
    const data = addDias(wk, i);
    if (!temEmenta(data)) continue;
    const r = perfilCompleto() ? refeicoesDia(data) : null;
    const dH = r ? r.dose : 1.1;
    const pl = sem.d[i];
    const aSob = almocoSobras(data), pMon = parse(data).getDay() === 1 && !temEmenta(addDias(data, -1));
    if (!aSob && !pMon && !isLivre(data, 'almoco')) add(porId(pl.almoco).ing, dH + F, foraDaLista(data, 'almoco')); // as sobras já foram compradas no dia em que se cozinhou
    if (!isLivre(data, 'jantar')) {
      let fJ = dH + F;
      if (jantarParaAmanha(data)) fJ += (perfilCompleto() ? refeicoesDia(addDias(data, 1)).dose : 1.1) + F;
      add(porId(pl.jantar).ing, fJ, foraDaLista(data, 'jantar'));
      if (S.perfil.sopa) add(SOPA.ing, dH + F, foraDaLista(data, 'sopa'));
    }
    if (r) for (const o of r.ordem) if (o.item && !o.main && !o.livre) add(o.item.ing, 1);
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

// ---------- Questionário inicial ----------
function wdNovo() {
  const p = S.perfil;
  return { nome: p.nome || '', sexo: p.sexo || 'M', idade: p.idade || '', altura: p.altura || '', peso: p.peso || '', alvo: p.alvo || '',
    ritmo: +p.ritmo || 0.5, peqItens: Object.assign({}, p.peqItens || {}), semPeq: p.peqItens && !Object.values(p.peqItens).some(x => x > 0) };
}
function peqPicker(itens, ctx) {
  let tot = { k: 0, p: 0 };
  let h = '';
  for (const x of PEQ_ITENS) {
    const q = itens[x.id] || 0, n = nutri(x.ing);
    tot.k += n.k * q; tot.p += n.p * q;
    h += `<div class="pq ${q ? 'on' : ''}"><div style="flex:1"><div class="small">${esc(x.n)}</div><div class="muted">${fmt(n.k)} kcal</div></div>
      <button class="btn sm" data-act="pq" data-id="${x.id}" data-v="-1" data-c="${ctx}">−</button><b class="q">${q}</b>
      <button class="btn sm" data-act="pq" data-id="${x.id}" data-v="1" data-c="${ctx}">+</button></div>`;
  }
  return `<div class="pqtot">Total: <b>${fmt(tot.k)} kcal</b> · ${fmt(tot.p)} g proteína</div>${h}`;
}
function ritmos(w) {
  return [
    { v: 0.25, n: 'Muito gradual', d: 'Quase não se nota a diferença no prato' },
    { v: 0.5, n: 'Gradual', d: 'O ritmo recomendado: perdes gordura sem perder músculo', rec: true },
    { v: 0.75, n: 'Mais rápido', d: 'Exige mais disciplina', max: w * 0.01 < 0.75 },
  ];
}
function vWizard() {
  const w = UI.wd, st = UI.wiz, totalSteps = 5;
  const msg = UI.wmsg ? `<div class="note">${esc(UI.wmsg)}</div>` : '';
  const nav = (next = 'Continuar') => `${msg}<div class="row" style="margin-top:14px">${st > 0 ? '<button class="btn" data-act="wzback">‹ Voltar</button>' : ''}<button class="btn pri" style="flex:1" data-act="wznext">${next}</button></div>`;
  const inp = (k, ph, mode = 'decimal') => `<input inputmode="${mode}" data-act="wz" data-k="${k}" value="${esc(w[k])}" placeholder="${ph}">`;
  let h = `<div class="steps">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= st ? 'on' : ''}"></i>`).join('')}</div><div class="card">`;
  if (st === 0) {
    h += `<h2>Olá! 👋 Vamos montar o teu plano</h2><p class="small">Vou fazer-te umas perguntas rápidas: idade, peso, objetivo e o que costumas comer ao pequeno-almoço.</p>
      <p class="small">Com isso defino um plano de <b>perda de peso gradual</b> e sugiro o que comer a meio da manhã e a meio da tarde.</p>` + nav('Começar');
  } else if (st === 1) {
    h += `<h2>Sobre ti</h2><label class="f">Nome</label>${inp('nome', 'O teu nome', 'text')}
      <label class="f">Sexo</label><div class="seg"><button class="${w.sexo === 'M' ? 'on' : ''}" data-act="wzsexo" data-v="M">Masculino</button><button class="${w.sexo === 'F' ? 'on' : ''}" data-act="wzsexo" data-v="F">Feminino</button></div>
      <div class="grid2"><div><label class="f">Idade</label>${inp('idade', 'anos', 'numeric')}</div><div><label class="f">Altura (cm)</label>${inp('altura', 'ex.: 178', 'numeric')}</div></div>
      <p class="muted">A altura é precisa para calcular quantas calorias gastas.</p>` + nav();
  } else if (st === 2) {
    const hm = (+w.altura || 170) / 100, min = Math.ceil(18.5 * hm * hm), sug = Math.round(24.9 * hm * hm);
    h += `<h2>O teu peso</h2><div class="grid2"><div><label class="f">Peso atual (kg)</label>${inp('peso', 'ex.: 92')}</div>
      <div><label class="f">Peso que queres atingir (kg)</label>${inp('alvo', 'ex.: 82')}</div></div>
      <p class="muted">Para a tua altura, o peso saudável vai de ${min} a ${sug} kg. Um primeiro objetivo de perder 5–10 % do peso já faz muita diferença.</p>` + nav();
  } else if (st === 3) {
    const peso = +w.peso, perder = peso - +w.alvo;
    h += `<h2>A que ritmo?</h2><p class="small">Tens ${fmt(perder, 1)} kg para perder. Escolhe o ritmo:</p>`;
    for (const r of ritmos(peso)) {
      if (r.max) continue;
      const sem = Math.ceil(perder / r.v), def = Math.round(r.v * 7700 / 7);
      h += `<button class="opt ${w.ritmo === r.v ? 'on' : ''}" data-act="wzritmo" data-v="${r.v}"><div class="row between"><b>${r.n} · ${fmt(r.v, 2)} kg/semana</b>${r.rec ? '<span class="pill">⭐ Recomendado</span>' : ''}</div>
        <div class="muted">${r.d}</div><div class="muted">≈ ${sem} semanas (até ${bonito(addDias(hoje(), sem * 7))}) · menos ~${def} kcal por dia</div></button>`;
    }
    h += nav();
  } else if (st === 4) {
    h += `<h2>O teu pequeno-almoço</h2><p class="small">O que costumas comer? Toca em + nas coisas que comes habitualmente.</p>
      <label class="chk"><input type="checkbox" data-act="wzsempeq" ${w.semPeq ? 'checked' : ''}><span>Não costumo tomar pequeno-almoço</span></label>
      ${w.semPeq ? '' : peqPicker(w.peqItens, 'wiz')}` + nav();
  } else if (st === 5) {
    // pré-visualização com os dados novos (sem gravar)
    const old = S.perfil; NOSAVE = true; S.perfil = Object.assign({}, old, perfilDoWizard());
    const P = { a: metas('descanso'), g: metas('ginasio'), f: metas('futebol') };
    const R = refeicoesDia(hoje());
    const dc = dicasPeq();
    const perder = S.perfil.objetivo === 'perder';
    const sem = perder ? Math.ceil((+w.peso - +w.alvo) / w.ritmo) : 0;
    const lanches = R.ordem.filter(o => o.slot && !o.main && o.slot !== 'peq');
    S.perfil = old; NOSAVE = false;
    h += `<h2>O teu plano ✅</h2>
      ${perder ? `<p class="small">De <b>${fmt(+w.peso, 1)} kg</b> para <b>${fmt(+w.alvo, 1)} kg</b> a ${fmt(w.ritmo, 2)} kg por semana: cerca de <b>${sem} semanas</b>, até ${bonito(addDias(hoje(), sem * 7))}.</p>` : '<p class="small">Objetivo: manter o peso e ganhar forma.</p>'}
      <div class="grid2"><div class="stat"><b>${fmt(P.a.k)}</b><span>kcal em dia de descanso</span></div><div class="stat"><b>${fmt(P.g.k)}</b><span>kcal em dia de ginásio</span></div>
      <div class="stat"><b>${fmt(P.f.k)}</b><span>kcal em dia de futebol</span></div><div class="stat"><b>${P.a.p} g</b><span>proteína por dia</span></div></div>
      <h3>Pequeno-almoço</h3>${dc.map(d => `<div class="small">💡 ${esc(d)}</div>`).join('')}
      <h3>Lanches sugeridos para hoje</h3>${lanches.map(o => `<div class="small"><b>${esc(o.label)}:</b> ${esc(o.item.n)} (${fmt(nutri(o.item.ing).k)} kcal)</div>`).join('')}
      <p class="muted">Podes trocar qualquer lanche no ecrã Hoje. De 15 em 15 dias peço-te o peso e ajusto o plano se for preciso.</p>` + nav('Começar o plano');
  }
  return h + `</div><p class="muted" style="padding:0 6px">Plano para adultos saudáveis. Com doenças, medicação ou gravidez, fala primeiro com um médico ou nutricionista.</p>`;
}
function perfilDoWizard() {
  const w = UI.wd, peso = +w.peso, alvo = +w.alvo;
  return { nome: w.nome, sexo: w.sexo, idade: w.idade, altura: w.altura, peso: String(peso), alvo: String(alvo), ritmo: w.ritmo,
    objetivo: alvo < peso - 0.4 ? 'perder' : alvo > peso + 0.4 ? 'ganhar' : 'manter',
    peqItens: w.semPeq ? {} : Object.assign({}, w.peqItens) };
}
function validaWizard() {
  const w = UI.wd, st = UI.wiz;
  if (st === 1) {
    if (!(+w.idade >= 18 && +w.idade <= 90)) return +w.idade > 0 && +w.idade < 18 ? 'Esta app é pensada para adultos. Para menores, o plano deve ser feito com um médico.' : 'Indica a tua idade.';
    if (!(+w.altura >= 130 && +w.altura <= 220)) return 'Indica a altura em centímetros (ex.: 178).';
  }
  if (st === 2) {
    if (!(+w.peso >= 35 && +w.peso <= 300)) return 'Indica o teu peso atual em kg.';
    if (!(+w.alvo >= 35 && +w.alvo <= 300)) return 'Indica o peso que queres atingir.';
    const hm = +w.altura / 100, min = 18.5 * hm * hm;
    if (+w.alvo < min) return `Esse peso fica abaixo do saudável para a tua altura. O mínimo recomendado é ${Math.ceil(min)} kg.`;
  }
  if (st === 4 && !w.semPeq && !Object.values(w.peqItens).some(x => x > 0)) return 'Escolhe o que comes, ou marca "Não costumo tomar pequeno-almoço".';
  return '';
}
function concluirWizard() {
  const np = perfilDoWizard();
  Object.assign(S.perfil, np, { pesoInicial: np.peso, dataPlano: hoje(), wizard: true, ajusteKcal: 0, ultimaRevisao: { data: hoje(), kg: +np.peso } });
  S.revisoes = [];
  const data = hoje(), kg = +np.peso;
  S.pesos = S.pesos.filter(x => x.data !== data); S.pesos.push({ data, kg }); S.pesos.sort((a, b) => a.data.localeCompare(b.data));
  // os lanches voltam a ser escolhidos para as novas metas
  const wk = segunda(hoje());
  for (const [k, sem] of Object.entries(S.semanas)) if (k >= wk) sem.d.forEach(d => { delete d.mm; delete d.mt; });
  save();
}
function abrirPeqEditor() {
  fecharTrocas();
  const it = S.perfil.peqItens || {}, sem = S.perfil.peqItens && !Object.values(it).some(x => x > 0);
  const dc = dicasPeq();
  const h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">O teu pequeno-almoço</h2><button class="icon" data-act="fechar">✕</button></div>
    ${dc.map(d => `<div class="note">💡 ${esc(d)}</div>`).join('')}
    <label class="chk"><input type="checkbox" data-act="peqsem" ${sem ? 'checked' : ''}><span>Não costumo tomar pequeno-almoço</span></label>
    ${sem ? '' : peqPicker(it, 'sheet')}<button class="btn pri full" style="margin-top:10px" data-act="fechar">Feito</button></div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
  const sy = UI.peqScroll; if (sy) w.querySelector('.sheetc').scrollTop = sy;
}

// ---------- Ecrãs ----------
const $ = s => document.querySelector(s);
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  const wiz = UI.wiz !== null && UI.wiz !== undefined;
  $('#tabs').style.display = wiz ? 'none' : '';
  const h = wiz ? vWizard() : { hoje: vHoje, refeicoes: vRefeicoes, treino: vTreino, perfil: vPerfil }[UI.tab]();
  $('#main').innerHTML = h;
  $('#sub').textContent = bonito(hoje());
  renderTimer();
}

function avisoPerfil() {
  return `<div class="card"><h2>Bem-vindo, ${esc(S.perfil.nome || 'Hugo')} 👋</h2>
  <p class="small">Para calcular as tuas calorias, proteína e porções, preenche primeiro a idade, o peso e a altura, e junta a tua família.</p>
  <button class="btn pri full" data-act="tab" data-v="perfil">Preencher perfil</button></div>`;
}

function qtd(k, g) {
  const i = ING[k];
  if (i.u) { const u = g / i.u; return `${fmt(Math.max(0.5, Math.round(u * 2) / 2), u % 1 ? 1 : 0)} ${i.un}`; }
  if (g >= 1000) return `${fmt(Math.round(g / 50) * 50 / 1000, 2)} ${i.ml ? 'L' : 'kg'}`;
  return `${Math.max(5, Math.round(g / 5) * 5)} ${i.ml ? 'ml' : 'g'}`;
}
// Ingredientes que não vão para a lista de compras (por dia e refeição)
function foraDaLista(data, slot) { const d = planoDia(data); return (d.fora && d.fora[slot]) || []; }
function setFora(data, slot, k, fora) {
  const d = planoDia(data); d.fora = d.fora || {};
  const l = new Set(d.fora[slot] || []); fora ? l.add(k) : l.delete(k); d.fora[slot] = [...l]; save();
}
function abrirReceita(data, slot) {
  fecharTrocas();
  const F = dosesFamilia();
  let item, doses, linha = '', aviso = '', passos;
  const R = perfilCompleto() && temEmenta(data) ? refeicoesDia(data) : null;
  const doseH = R ? R.dose : 1.1;
  if (slot === 'sopa') {
    item = SOPA; passos = PASSOS_SOPA;
    doses = doseH + F; linha = `${fmt(doses, 1)} doses (${S.familia.length + 1} ${S.familia.length ? 'pessoas' : 'pessoa'})`;
  } else {
    const id = slot === 'almoco' ? almocoId(data) : planoDia(data)[slot];
    if (id === 'livre') return;
    item = porId(id); passos = PASSOS[item.id];
    const sob = slot === 'almoco' && almocoSobras(data);
    const hojeD = doseH + F;
    if (sob) {
      doses = hojeD; linha = `${fmt(hojeD, 1)} doses para aquecer`;
      aviso = `♻️ Este almoço já foi cozinhado ontem ao jantar. Aquece no micro-ondas 2–3 min (mexe a meio) ou num tacho em lume brando com um pouco de água. A receita fica abaixo só para referência.`;
    } else if (slot === 'jantar' && jantarParaAmanha(data)) {
      const am = perfilCompleto() ? refeicoesDia(addDias(data, 1)).dose + F : hojeD;
      doses = hojeD + am; linha = `${fmt(doses, 1)} doses: ${fmt(hojeD, 1)} para hoje + ${fmt(am, 1)} para o almoço de amanhã`;
    } else { doses = hojeD; linha = `${fmt(doses, 1)} doses (${S.familia.length + 1} ${S.familia.length ? 'pessoas' : 'pessoa'})`; }
  }
  const n1 = nutri(item.ing);
  const tempo = passos ? passos.t : null;
  const sobrasR = slot === 'almoco' && almocoSobras(data), comLista = !sobrasR && temEmenta(data);
  const fora = comLista ? foraDaLista(data, slot) : [];
  const ings = Object.entries(item.ing).map(([k, g]) => comLista
    ? `<li><label class="ingl"><input type="checkbox" data-act="ingchk" data-d="${data}" data-s="${slot}" data-k="${k}" ${fora.includes(k) ? '' : 'checked'}><span>${esc(ING[k].n)}</span></label><b>${qtd(k, g * doses)}</b></li>`
    : `<li><span>${esc(ING[k].n)}</span><b>${qtd(k, g * doses)}</b></li>`).join('');
  const lista = passos ? passos.p : (item.prep ? [item.prep] : []);
  const h = `<div class="sheet" data-act="fechar"><div class="sheetc receita"><div class="row between" style="align-items:flex-start"><h2 style="margin:0">${esc(item.n)}</h2><button class="icon" data-act="fechar">✕</button></div>
    <div class="row wrap" style="margin:8px 0">${tempo ? `<span class="pill grey">⏱ ${tempo} min</span>` : ''}<span class="pill">🍲 ${linha}</span></div>
    ${aviso ? `<div class="note">${aviso}</div>` : ''}
    <div class="row between"><h3>Ingredientes</h3>${comLista ? `<span class="row" style="gap:4px"><button class="btn sm" data-act="ingtodos" data-d="${data}" data-s="${slot}" data-v="1">Todos</button><button class="btn sm" data-act="ingtodos" data-d="${data}" data-s="${slot}" data-v="0">Nenhum</button></span>` : ''}</div>
    ${comLista ? '<div class="muted" style="margin-bottom:4px">🛒 Só os ingredientes marcados vão para a lista de compras. Desmarca o que já tens em casa.</div>' : ''}
    <ul class="ingr">${ings}<li class="muted"><span>Sal, pimenta, ervas e especiarias</span><b>q.b.</b></li></ul>
    <h3>Preparação</h3><ol class="passos">${lista.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <div class="muted" style="margin-top:10px">Por dose de adulto: ${fmt(n1.k)} kcal · ${fmt(n1.p)} g proteína · ${fmt(n1.c)} g hidratos · ${fmt(n1.f)} g gordura${R && slot !== 'sopa' ? `. A tua porção hoje: ${fmt(R.dose, 2)} doses.` : ''}</div>
    <button class="btn pri full" style="margin-top:12px" data-act="fechar">Fechar</button></div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
}

// ---------- Registo do que comi (dias sem ementa) ----------
const REFS = [['peq', 'Pequeno-almoço'], ['alm', 'Almoço'], ['lan', 'Lanches'], ['jan', 'Jantar'], ['out', 'Bebidas e outros']];
let CAT = null;
function catalogo() {
  if (CAT) return CAT;
  const vistos = new Set(), out = [];
  const add = (n, k, p, tag) => { const key = n.toLowerCase(); if (vistos.has(key)) return; vistos.add(key); out.push({ n, k: Math.round(k), p: Math.round(p), tag }); };
  COMIDAS.forEach(c => add(c.n, c.k, c.p, ''));
  RECEITAS.forEach(r => { const x = nutri(r.ing); add(r.n + ' (1 dose)', x.k, x.p, 'receita da app'); });
  PEQ_ITENS.forEach(r => { const x = nutri(r.ing); if (x.k > 5) add(r.n, x.k, x.p, ''); });
  Object.values(LANCHES).flat().forEach(r => { const x = nutri(r.ing); add(r.n, x.k, x.p, ''); });
  return CAT = out;
}
const semAcento = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function resultadosComi(q) {
  const C = catalogo(), w = semAcento(q).split(/\s+/).filter(Boolean);
  const l = w.length ? C.map((c, i) => [c, i]).filter(([c]) => { const t = semAcento(c.n); return w.every(x => t.includes(x)); }) : C.map((c, i) => [c, i]).slice(0, 25);
  if (!l.length) return '<p class="muted">Nada encontrado. Escreve-o à mão em baixo.</p>';
  return l.slice(0, 40).map(([c, i]) => `<div class="cres"><div style="flex:1"><div class="small">${esc(c.n)}</div><div class="muted">${c.k} kcal · ${c.p} g prot.${c.tag ? ' · ' + c.tag : ''}</div></div>
    <div class="qs">${[0.5, 1, 1.5, 2].map(q => `<button class="btn sm" data-act="comisel" data-i="${i}" data-q="${q}">${q === 0.5 ? '½' : q === 1.5 ? '1½' : q}</button>`).join('')}</div></div>`).join('');
}
function abrirComi(data, ref) {
  fecharTrocas();
  UI.comi = { data, ref };
  const SN = { almoco: 'Almoço', jantar: 'Jantar', peq: 'Pequeno-almoço', mm: 'Meio da manhã', mt: 'Meio da tarde', pre: 'Lanche', pos: 'Pós-treino' };
  const nome = (REFS.find(r => r[0] === ref) || [0, SN[ref] || 'Refeição'])[1];
  const h = `<div class="sheet" data-act="fechar"><div class="sheetc"><div class="row between"><h2 style="margin:0">Adicionar ao ${esc(nome.toLowerCase())}</h2><button class="icon" data-act="fechar">✕</button></div>
    <p class="muted">Procura o que comeste e escolhe a quantidade (½, 1, 1½ ou 2 porções).</p>
    <input id="comiq" data-act="comisearch" placeholder="Procurar: francesinha, pizza, cerveja…" autocomplete="off">
    <div id="comiok" class="muted" style="min-height:18px;margin-top:6px"></div>
    <div id="comires">${resultadosComi('')}</div>
    <h3>Não encontras? Escreve à mão</h3>
    <input id="cmn" placeholder="O que comeste" style="margin-bottom:6px">
    <div class="grid2"><input id="cmk" inputmode="numeric" placeholder="kcal (aprox.)"><input id="cmp" inputmode="numeric" placeholder="proteína g (opcional)"></div>
    <button class="btn full" style="margin-top:8px" data-act="comimanual">+ Adicionar</button>
    <button class="btn pri full" style="margin-top:8px" data-act="fechar">Feito</button></div></div>`;
  const w = document.createElement('div'); w.id = 'sheetwrap'; w.innerHTML = h; document.body.appendChild(w);
}
function juntarComi(item) {
  const { data, ref } = UI.comi, d = S.dias[data] = S.dias[data] || {};
  (d.comi = d.comi || []).push(Object.assign({ r: ref }, item));
  save(); render();
  const ok = $('#comiok'); if (ok) ok.innerHTML = `✓ Adicionado: <b>${esc(item.n)}</b> (${fmt(item.k * item.q)} kcal)`;
}
function cartaoComi(data, m) {
  const L = (S.dias[data] || {}).comi || [];
  const tk = L.reduce((s, x) => s + x.k * x.q, 0), tp = L.reduce((s, x) => s + x.p * x.q, 0);
  const resta = m.k - tk, pct = (a, b) => clamp(a / b * 100, 0, 100);
  let h = `<div class="card"><h2>🍽️ O que comi</h2><div class="muted">Sem ementa à ${DIAS_NOME[parse(data).getDay()].toLowerCase()}: regista o que comes e eu faço as contas.</div>
    <div class="grid2" style="margin-top:8px">
      <div class="stat"><b>${fmt(tk)}</b><span>de ${fmt(m.k)} kcal</span><div class="bar"><i style="width:${pct(tk, m.k)}%;${tk > m.k ? 'background:var(--bad)' : ''}"></i></div></div>
      <div class="stat"><b>${fmt(tp)} g</b><span>de ${m.p} g proteína</span><div class="bar"><i style="width:${pct(tp, m.p)}%"></i></div></div></div>
    <div class="${resta >= 0 ? 'note green' : 'note'}">${resta >= 0 ? `Ainda tens cerca de <b>${fmt(resta)} kcal</b> para hoje.` : `Passaste a meta em <b>${fmt(-resta)} kcal</b>. Sem stress: amanhã volta ao plano.`}</div>`;
  for (const [k, nome] of REFS) {
    const it = L.map((x, i) => [x, i]).filter(([x]) => x.r === k);
    const sk = it.reduce((s, [x]) => s + x.k * x.q, 0);
    h += `<div class="meal"><div class="row between"><span class="slot">${nome}${sk ? ` · ${fmt(sk)} kcal` : ''}</span><button class="btn sm" data-act="comiadd" data-d="${data}" data-v="${k}">+ Adicionar</button></div>`;
    h += it.map(([x, i]) => `<div class="row between small" style="padding:3px 0"><span>${x.q !== 1 ? `${x.q === 0.5 ? '½' : x.q === 1.5 ? '1½' : fmt(x.q, x.q % 1 ? 1 : 0)} × ` : ''}${esc(x.n)}</span><span class="row" style="gap:2px"><span class="muted">${fmt(x.k * x.q)} kcal</span><button class="icon" data-act="comidel" data-d="${data}" data-i="${i}">✕</button></span></div>`).join('');
    h += `</div>`;
  }
  h += `<details style="margin-top:6px"><summary class="small" style="color:var(--acc);font-weight:600">Dicas para um dia livre</summary><ul class="ing"><li>Metade do prato com legumes ou salada</li><li>Um quarto com proteína (carne, peixe, ovos)</li><li>Um quarto com arroz, massa ou batata</li><li>Água em vez de refrigerantes; álcool com moderação</li></ul></details>
    <p class="muted">Podes mudar os dias com ementa no Perfil.</p></div>`;
  return h;
}

function itemHtml(o, data) {
  if (o.livre) {
    const c = o.comido || { l: [], k: 0 }, todos = (S.dias[data] || {}).comi || [];
    const alvo = o.main ? o.kAlvo : o.est;
    let h = `<div class="meal livre"><div class="row between"><span class="slot">${o.label}</span>${o.auto ? '' : `<button class="btn sm" data-act="deslivre" data-d="${data}" data-s="${o.slot}">↩ Voltar ao plano</button>`}</div>
      <div class="name">${o.auto ? '♻️ O que sobrou de domingo' : '🍴 Troca livre'}${c.k ? ` · ${fmt(c.k)} kcal` : ''}</div>`;
    h += c.l.map(x => { const i = todos.indexOf(x); return `<div class="row between small" style="padding:3px 0"><span>${x.q !== 1 ? `${x.q === 0.5 ? '½' : x.q === 1.5 ? '1½' : fmt(x.q, x.q % 1 ? 1 : 0)} × ` : ''}${esc(x.n)}</span><span class="row" style="gap:2px"><span class="muted">${fmt(x.k * x.q)} kcal</span><button class="icon" data-act="comidel" data-d="${data}" data-i="${i}">✕</button></span></div>`; }).join('');
    if (!c.k) h += `<div class="muted">Regista o que comeste. Até lá conto com cerca de <b>${fmt(alvo)} kcal</b>${o.main ? ' (metade do prato legumes, ¼ proteína, ¼ hidratos)' : ''}.</div>`;
    return h + `<button class="btn sm" style="margin-top:6px" data-act="comiadd" data-d="${data}" data-v="${o.slot}">+ Adicionar o que comi</button></div>`;
  }
  const n = nutri(o.item.ing, o.dose);
  const F = dosesFamilia();
  let quem = '', mult = o.dose, ingTit = o.item.prep ? 'Ingredientes e preparação (a tua dose)' : 'Ingredientes (a tua dose)';
  if (o.main) {
    quem = `<div class="muted">Tu: <b>${fmt(o.dose, 2)} doses</b> · ${fmt(n.k)} kcal · ${fmt(n.p)} g prot.`;
    const hojeD = o.dose + F;
    if (o.sobras) quem += `<br>♻️ Já foi cozinhado ontem ao jantar: aquece ${fmt(hojeD, 1)} doses${S.familia.length ? ` (${S.familia.length + 1} pessoas)` : ''}.`;
    else if (o.dobro) {
      const am = perfilCompleto() ? refeicoesDia(addDias(data, 1)).dose + F : hojeD;
      mult = hojeD + am;
      quem += `<br>🍲 Cozinha <b>${fmt(mult, 1)} doses</b>: ${fmt(hojeD, 1)} para hoje + ${fmt(am, 1)} para o almoço de amanhã.`;
    } else if (S.familia.length) { mult = hojeD; quem += `<br>Família: cozinhar ${fmt(hojeD, 1)} doses no total (${S.familia.length + 1} pessoas)`; }
    if (mult !== o.dose) ingTit = `Ingredientes para cozinhar (${fmt(mult, 1)} doses)${o.item.prep ? ' e preparação' : ''}`;
    quem += '</div>';
  } else quem = `<div class="muted">${fmt(n.k)} kcal · ${fmt(n.p)} g prot.</div>`;
  const ings = Object.entries(o.item.ing).map(([k, g]) => {
    const i = ING[k], gg = g * mult;
    const q = i.u ? `${fmt(gg / i.u, gg / i.u % 1 ? 1 : 0)} ${i.un}` : `${Math.round(gg / 5) * 5} ${i.ml ? 'ml' : 'g'}`;
    return `<li>${esc(i.n)}: ${q}</li>`;
  }).join('');
  if (o.item.proprio) { const dc = dicasPeq(); if (dc.length && !/Bom pequeno/.test(dc[0])) quem += `<div class="note" style="margin-top:6px">💡 ${esc(dc[0])}</div>`; }
  return `<div class="meal"><div class="row between"><span class="slot">${o.label}</span>
    ${o.item.proprio ? `<button class="btn sm" data-act="editpeq">✎ Editar</button>` : o.sobras ? `<button class="btn sm" data-act="pratolivre" data-d="${data}" data-s="almoco">🍴 Troca livre</button>` : `<button class="btn sm" data-act="trocar" data-d="${data}" data-s="${o.slot}">⇄ Trocar</button>`}</div>
    ${o.main ? `<div class="name link" data-act="receita" data-d="${data}" data-s="${o.slot}">${esc(o.item.n)} <span class="chev">›</span></div>` : `<div class="name">${esc(o.item.n)}</div>`}${quem}
    ${o.main ? `<button class="btn sm" style="margin-top:6px" data-act="receita" data-d="${data}" data-s="${o.slot}">📖 Ver receita</button>`
      : `<details><summary>${ingTit}</summary><ul class="ing">${ings}</ul></details>`}</div>`;
}

function vHoje() {
  if (!perfilCompleto()) return avisoPerfil();
  const data = UI.dia, d = S.dias[data] || {}, tp = tipoPlaneado(data), R = refeicoesDia(data), m = R.metas;
  const isHoje = data === hoje();
  let h = `<div class="row between" style="margin-bottom:10px">
    <button class="btn sm" data-act="dia" data-v="-1">‹</button>
    <b>${isHoje ? 'Hoje · ' : ''}${bonito(data)}</b>
    <button class="btn sm" data-act="dia" data-v="1">›</button></div>`;
  if (isHoje) h += cartaoPlano();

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

  if (!temEmenta(data)) {
    h += cartaoComi(data, m);
  } else {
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
  if (R.sopaOn) h += `<div class="muted link" style="margin-top:6px" data-act="receita" data-d="${data}" data-s="sopa">🥣 Sopa de legumes ao jantar para todos (incluída nas contas) <span class="chev">›</span></div>`;
  h += `</div>`;
  }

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
      if (!temEmenta(data)) { h += `<div class="day ${data === hoje() ? 'today' : ''}"><div class="row between"><span class="dname">${DIAS_NOME[parse(data).getDay()]}</span><span class="muted">${TIPO_ICO[tp]} ${TIPO_TXT[tp]}</span></div><div class="small muted">Sem ementa: comes livremente</div></div>`; continue; }
      h += `<div class="day ${data === hoje() ? 'today' : ''}"><div class="row between"><span class="dname">${DIAS_NOME[parse(data).getDay()]}</span><span class="muted">${TIPO_ICO[tp]} ${TIPO_TXT[tp]}</span></div>
        ${isLivre(data, 'almoco') ? `<div class="row between" style="min-height:34px"><span class="small"><span class="muted">Almoço:</span> 🍴 troca livre</span></div>` : almocoSobras(data) ? `<div class="row between" style="min-height:34px"><span class="small ${almocoSobras(data) === 'livre' ? '' : 'link'}" ${almocoSobras(data) === 'livre' ? '' : `data-act="receita" data-d="${data}" data-s="almoco"`}><span class="muted">Almoço:</span> ♻️ ${almocoSobras(data) === 'livre' ? 'sobras de domingo' : `sobras de ontem (${esc(porId(almocoSobras(data)).n)})`}</span></div>`
          : `<div class="row between"><span class="small link" data-act="receita" data-d="${data}" data-s="almoco"><span class="muted">Almoço:</span> ${esc(porId(pl.almoco).n)}</span><button class="btn sm" data-act="trocar" data-d="${data}" data-s="almoco">⇄</button></div>`}
        ${isLivre(data, 'jantar') ? `<div class="row between" style="min-height:34px"><span class="small"><span class="muted">Jantar:</span> 🍴 troca livre</span></div></div>` : `<div class="row between"><span class="small link" data-act="receita" data-d="${data}" data-s="jantar"><span class="muted">Jantar:</span> ${esc(porId(pl.jantar).n)}${jantarParaAmanha(data) ? ' <span class="muted">· a dobrar 🍲</span>' : ''}</span><button class="btn sm" data-act="trocar" data-d="${data}" data-s="jantar">⇄</button></div></div>`}`;
    }
    h += `</div><button class="btn full" data-act="novasemana" data-v="${wk}">🎲 Gerar outra ementa para esta semana</button>
      <p class="muted">O jantar faz-se a dobrar e é o almoço do dia seguinte (♻️). Peixe e carne alternam, com pratos de leguminosas a meio. Toca em ⇄ para ver pratos alternativos. As tuas porções ajustam-se ao treino de cada dia; a família come doses normais.</p>`;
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
  const P = planoPeso();
  let h = `<div class="card"><h2>🎯 Objetivo e plano</h2>
    ${P ? `<p class="small">Perder de ${fmt(P.ini, 1)} kg para ${fmt(P.alvo, 1)} kg a ${fmt(P.ritmo, 2)} kg/semana · fim previsto ${bonito(P.fim)}.</p>` : `<p class="small">Objetivo atual: ${{ perder: 'perder peso', manter: 'manter', ganhar: 'ganhar massa' }[p.objetivo] || '—'}.</p>`}
    ${(S.revisoes || []).length ? `<h3>Revisões (de 15 em 15 dias)</h3>${S.revisoes.slice(-6).reverse().map(r => `<div class="small" style="padding:4px 0;border-bottom:1px solid var(--line)"><b>${bonito(r.data)}</b> · ${fmt(r.kg, 1)} kg · ${fmt(r.ritmo, 2)} kg/sem. · ${r.delta ? (r.delta > 0 ? '+' : '') + r.delta + ' kcal' : 'sem alteração'}<div class="muted">${esc(r.titulo)}</div></div>`).join('')}` : ''}
    <div class="row" style="margin-top:8px"><button class="btn" style="flex:1" data-act="editpeq">🍳 O meu pequeno-almoço</button><button class="btn" style="flex:1" data-act="wzinicio">↺ Refazer questionário</button></div></div>`;
  h += `<div class="card"><h2>Os teus dados</h2>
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
    <label class="chk" style="margin-top:8px"><input type="checkbox" data-act="pfchk" data-k="sopa" ${p.sopa ? 'checked' : ''}><span>Sopa de legumes ao jantar</span></label>
    <label class="f">Dias com ementa (a app sugere as refeições)</label>
    <div class="dias">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="${temEmentaDia(i) ? 'on' : ''}" data-act="diaementa" data-v="${i}">${DIAS_CURTO[i]}</button>`).join('')}</div>`;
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
  if (P.length < 2) return P.length ? `<p class="muted">Primeiro registo: ${fmt(P[0].kg, 1)} kg em ${bonito(P[0].data)}.</p>` : '<p class="muted">Regista o peso de 15 em 15 dias, de manhã e em jejum.</p>';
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
    case 'receita': abrirReceita(b.dataset.d, b.dataset.s); return;
    case 'pratolivre': setLivre(b.dataset.d, b.dataset.s, true); fecharTrocas(); toast('Troca livre · regista o que comeste'); break;
    case 'deslivre': setLivre(b.dataset.d, b.dataset.s, false); toast('Voltou o prato do plano'); break;
    case 'ingtodos': {
      const it = b.dataset.s === 'sopa' ? SOPA : porId(b.dataset.s === 'almoco' ? almocoId(b.dataset.d) : planoDia(b.dataset.d)[b.dataset.s]);
      Object.keys(it.ing).forEach(k => setFora(b.dataset.d, b.dataset.s, k, v === '0'));
      document.querySelectorAll('#sheetwrap [data-act=ingchk]').forEach(c => c.checked = v === '1');
      toast(v === '1' ? 'Tudo na lista de compras' : 'Nada desta receita na lista'); return;
    }
    case 'comiadd': abrirComi(b.dataset.d, v); return;
    case 'comisel': { const c = catalogo()[+b.dataset.i]; juntarComi({ n: c.n, k: c.k, p: c.p, q: +b.dataset.q }); return; }
    case 'comimanual': {
      const n = ($('#cmn').value || '').trim(), k = parseFloat(($('#cmk').value || '').replace(',', '.')), p = parseFloat(($('#cmp').value || '0').replace(',', '.')) || 0;
      if (!n || !(k >= 0 && k < 5000)) { toast('Escreve o nome e as calorias'); return; }
      juntarComi({ n, k: Math.round(k), p: Math.round(p), q: 1 }); $('#cmn').value = ''; $('#cmk').value = ''; $('#cmp').value = ''; return;
    }
    case 'comidel': { const l = (S.dias[b.dataset.d] || {}).comi; if (l) { l.splice(+b.dataset.i, 1); save(); } break; }
    case 'diaementa': {
      const d = new Set(Array.isArray(S.perfil.diasEmenta) ? S.perfil.diasEmenta : [0, 1, 2, 3, 4, 5, 6]), i = +v;
      d.has(i) ? d.delete(i) : d.add(i); S.perfil.diasEmenta = [...d].sort(); save(); break;
    }
    case 'wznext': {
      const err = validaWizard(); UI.wmsg = err; if (err) break;
      if (UI.wiz === 2 && !(+UI.wd.alvo < +UI.wd.peso - 0.4)) UI.wiz = 4;
      else if (UI.wiz === 5) { concluirWizard(); UI.wiz = null; UI.tab = 'hoje'; UI.dia = hoje(); toast('Plano criado 💪'); }
      else UI.wiz++;
      window.scrollTo(0, 0); break;
    }
    case 'wzback': UI.wmsg = ''; UI.wiz = UI.wiz === 4 && !(+UI.wd.alvo < +UI.wd.peso - 0.4) ? 2 : Math.max(0, UI.wiz - 1); window.scrollTo(0, 0); break;
    case 'wzsexo': UI.wd.sexo = v; break;
    case 'wzritmo': UI.wd.ritmo = +v; break;
    case 'wzinicio': UI.wd = wdNovo(); UI.wiz = 0; UI.wmsg = ''; window.scrollTo(0, 0); break;
    case 'editpeq': UI.peqScroll = 0; abrirPeqEditor(); return;
    case 'pq': {
      const tgt = b.dataset.c === 'wiz' ? UI.wd.peqItens : (S.perfil.peqItens = S.perfil.peqItens || {});
      tgt[b.dataset.id] = clamp((tgt[b.dataset.id] || 0) + +v, 0, 6);
      if (b.dataset.c === 'sheet') { save(); const sc = b.closest('.sheetc'); UI.peqScroll = sc ? sc.scrollTop : 0; abrirPeqEditor(); render(); return; }
      { const y = window.scrollY; render(); window.scrollTo(0, y); } return;
    }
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
    case 'fechar': if (e.target === b || b.tagName === 'BUTTON') { fecharTrocas(); render(); } return;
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
      const inp = b.parentElement.querySelector('input') || $('#novopeso');
      const kg = parseFloat((inp.value || '').replace(',', '.'));
      if (!(kg > 30 && kg < 300)) { toast('Peso inválido'); return; }
      const data = hoje(); S.pesos = S.pesos.filter(x => x.data !== data); S.pesos.push({ data, kg }); S.pesos.sort((a, b) => a.data.localeCompare(b.data));
      S.perfil.peso = String(kg);
      const rv = reverPlano(kg); save(); fecharTrocas();
      if (rv) { render(); mostrarRevisao(rv); return; }
      toast('Registado'); break;
    }
    case 'anularrev': {
      const r = (S.revisoes || [])[S.revisoes.length - 1];
      if (r && r.delta) { S.perfil.ajusteKcal = (+S.perfil.ajusteKcal || 0) - r.delta; r.delta = 0; r.titulo += ' (ajuste anulado)'; save(); toast('Ajuste anulado'); }
      fecharTrocas(); break;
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
  else if (a === 'ingchk') { setFora(el.dataset.d, el.dataset.s, el.dataset.k, !el.checked); }
  else if (a === 'wzsempeq') { UI.wd.semPeq = el.checked; render(); }
  else if (a === 'peqsem') { S.perfil.peqItens = el.checked ? {} : { cafe: 1 }; save(); UI.peqScroll = 0; abrirPeqEditor(); render(); }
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
  const el = e.target;
  if (el.id === 'comiq') { $('#comires').innerHTML = resultadosComi(el.value); return; }
  if (el.dataset && el.dataset.act === 'wz') { UI.wd[el.dataset.k] = el.dataset.k === 'nome' ? el.value : el.value.replace(',', '.'); return; }
  if (!el.dataset || el.dataset.act !== 'set') return;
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

if (!S.perfil.wizard) { UI.wd = wdNovo(); UI.wiz = 0; }
setTimeout(lembrarPesagem, 600);

// Ao voltar à app noutro dia, mostra o dia certo
document.addEventListener('visibilitychange', () => { if (!document.hidden) { UI.dia = hoje(); render(); setTimeout(lembrarPesagem, 400); } });

render();
