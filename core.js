/* Núcleo de cálculo do Mapa das Dívidas: funções puras, sem DOM nem localStorage.
   Valores monetários em centavos (inteiros) salvo indicação contrária.
   Usado pelo app (global MapaCore) e pelos testes (require). */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MapaCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function pad(n) { return (n < 10 ? '0' : '') + n }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)) }
  function cts(x) { return Math.round((Number(x) || 0) * 100) }
  function sum(a, f) { return a.reduce(function (t, x) { return t + f(x) }, 0) }
  function isYM(s) { return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s) }
  function addMonths(ym, k) { var p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) }
  function mDiff(a, b) { var x = a.split('-'), y = b.split('-'); return (+y[0] - +x[0]) * 12 + (+y[1] - +x[1]) }
  var RX_D = /^\d{4}-\d{2}-\d{2}$/, RX_YM = /^\d{4}-(0[1-9]|1[0-2])$/;
  function pDate(s) { if (!RX_D.test(String(s || ''))) return null; var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return (d.getMonth() === +p[1] - 1 && d.getDate() === +p[2]) ? d : null }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }
  function today0(now) { return new Date(now.getFullYear(), now.getMonth(), now.getDate()) }
  function dayDiff(a, b) { return Math.round((a - b) / 864e5) }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate() }
  function addMonthClamp(y, m, day, k) { var t = new Date(y, m + k, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return new Date(t.getFullYear(), t.getMonth(), Math.min(day, last)) }
  function mesesDesde(ym, now) { if (!RX_YM.test(String(ym || ''))) return null; var p = ym.split('-'); return Math.max(0, now.getFullYear() * 12 + now.getMonth() - ((+p[0]) * 12 + (+p[1]) - 1)) }
  function parseMoney(s) {
    s = String(s == null ? '' : s).trim().replace(/[R$\s]/g, ''); if (!s) return NaN;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var v = Number(s); return (isFinite(v) && v >= 0) ? Math.round(v * 100) : NaN;
  }
  function monthlyRate(aa) { return Math.pow(1 + aa / 100, 1 / 12) - 1 }

  /* ---------- acordo parcelado ---------- */
  function cleanAcordo(a) {
    if (!a || typeof a !== 'object') return null;
    var n = clamp(Math.round(num(a.n, 0)), 0, 120), parcela = Math.max(0, num(a.parcela, 0));
    if (!(n > 0) || !(parcela > 0)) return null;
    return {
      entrada: Math.max(0, num(a.entrada, 0)), entradaPaga: !!a.entradaPaga,
      parcela: parcela, n: n, dia: clamp(Math.round(num(a.dia, 1)), 1, 31),
      inicio: isYM(a.inicio) ? a.inicio : '', pagas: clamp(Math.round(num(a.pagas, 0)), 0, n)
    };
  }
  function acordoTotalC(d) { var a = d && d.acordo; return a ? cts(a.entrada) + cts(a.parcela) * a.n : 0 }
  function acordoRestanteC(d) {
    var a = d && d.acordo; if (!a) return 0;
    return (a.entradaPaga ? 0 : cts(a.entrada)) + cts(a.parcela) * Math.max(0, a.n - a.pagas);
  }
  function acordoProxima(d, now) {
    var a = d && d.acordo; if (!a) return null;
    var t0 = today0(now);
    if (!a.entradaPaga && a.entrada > 0) return { tipo: 'entrada', valor: cts(a.entrada), date: t0, days: 0, overdue: false };
    if (a.pagas >= a.n) return null;
    var base = a.inicio || (now.getFullYear() + '-' + pad(now.getMonth() + 1));
    var ym = addMonths(base, a.pagas), p = ym.split('-');
    var dt = addMonthClamp(+p[0], +p[1] - 1, a.dia, 0);
    return { tipo: 'parcela', valor: cts(a.parcela), date: dt, days: dayDiff(dt, t0), overdue: dt < t0, num: a.pagas + 1, n: a.n };
  }

  /* ---------- dívidas em atraso: custo, economia, ordem, plano ---------- */
  function payoffC(d) {
    if (d && d.acordo) return acordoRestanteC(d);
    var s = cts(d.saldo), q = cts(d.quit); return (q > 0 && q < s) ? q : s;
  }
  function econC(d) {
    if (d && d.acordo) return Math.max(0, cts(d.saldo) - acordoTotalC(d));
    return Math.max(0, cts(d.saldo) - payoffC(d));
  }
  function ordemAtraso(ds, now, estrategia) {
    var t0 = today0(now);
    var L = ds.map(function (d, i) {
      var v = pDate(d.venc), age = mesesDesde(d.desde, now), cost = payoffC(d), econ = econC(d);
      return {
        d: d, i: i, cost: cost, econ: econ, age: age, old: (age !== null && age >= 60),
        dl: v ? dayDiff(v, t0) : null, acordo: !!d.acordo,
        descPct: cts(d.saldo) > 0 ? econ / cts(d.saldo) * 100 : 0,
        juros: Math.max(0, num(d.jurosAtraso, 0))
      };
    });
    function urgent(x) { return !x.acordo && x.dl !== null && x.dl >= 0 && x.dl <= 60 }
    L.sort(function (a, b) {
      var ua = urgent(a), ub = urgent(b);
      if (ua !== ub) return ua ? -1 : 1;
      if (ua && ub && a.dl !== b.dl) return a.dl - b.dl;
      if (a.old !== b.old) return a.old ? 1 : -1;
      if (estrategia === 'desconto') return (b.descPct - a.descPct) || (a.cost - b.cost) || (a.i - b.i);
      if (estrategia === 'avalanche') return (b.juros - a.juros) || (b.descPct - a.descPct) || (a.cost - b.cost) || (a.i - b.i);
      return (a.cost - b.cost) || (a.i - b.i); /* bola de neve */
    });
    return L;
  }
  function planoAtraso(ds, verbaC, agoraC, now, estrategia) {
    var L = ordemAtraso(ds, now, estrategia), t0 = today0(now);
    var total = sum(L, function (x) { return x.cost }), econTot = sum(L, function (x) { return x.econ });
    var cash = Math.max(0, agoraC), v = Math.max(0, verbaC);
    var lump = L.filter(function (x) { return !x.acordo });
    var acordos = L.filter(function (x) { return x.acordo });
    /* parcelas de acordo devidas em cada mês do plano (mês 1 = mês atual) */
    function acordoMes(m) {
      var tot = 0;
      acordos.forEach(function (x) {
        var a = x.d.acordo;
        if (m === 1 && !a.entradaPaga) tot += cts(a.entrada);
        var base = a.inicio || (now.getFullYear() + '-' + pad(now.getMonth() + 1));
        var idx = mDiff(base, addMonths(now.getFullYear() + '-' + pad(now.getMonth() + 1), m - 1));
        if (idx >= a.pagas && idx < a.n) tot += cts(a.parcela);
      });
      return tot;
    }
    var acordoFim = 0;
    acordos.forEach(function (x) {
      var a = x.d.acordo, base = a.inicio || (now.getFullYear() + '-' + pad(now.getMonth() + 1));
      var cur = now.getFullYear() + '-' + pad(now.getMonth() + 1);
      var lastIdx = mDiff(cur, addMonths(base, a.n - 1)) + 1;
      acordoFim = Math.max(acordoFim, Math.max(1, lastIdx));
      x.mes = Math.max(1, lastIdx);
    });
    var rem = lump.slice(), months = [], curve = [total], left = total, m;
    for (m = 1; m <= 120 && (rem.length || m <= acordoFim); m++) {
      cash += v;
      var ac = acordoMes(m), pagos = [], gasto = 0;
      if (ac > 0) { cash -= ac; gasto += ac; left -= ac; }
      while (rem.length && cash >= rem[0].cost) { var x = rem.shift(); cash -= x.cost; gasto += x.cost; left -= x.cost; x.mes = m; pagos.push(x); }
      months.push({ m: m, pagos: pagos, gasto: gasto, acordo: ac, sobra: cash });
      curve.push(Math.max(0, left));
      if (v <= 0 && rem.length) break;
      if (!rem.length && m >= acordoFim) break;
    }
    var fim = rem.length ? null : Math.max(months.length, acordoFim, lump.length || acordos.length ? 1 : 0);
    if (!L.length) fim = 0;
    var perdidas = [], expiradas = [];
    L.forEach(function (x) {
      if (x.acordo || x.dl === null) return;
      if (x.dl < 0) { expiradas.push(x); return; }
      var vd = pDate(x.d.venc);
      if (!x.mes) { perdidas.push(x); return; }
      var ini = new Date(t0.getFullYear(), t0.getMonth() + x.mes - 1, 1);
      if (vd < ini) perdidas.push(x);
    });
    return {
      ordem: L, months: months, curve: curve, fim: fim, total: total, econTot: econTot,
      pago: sum(L, function (x) { return x.mes ? x.cost : 0 }),
      econPaga: sum(L, function (x) { return x.mes ? x.econ : 0 }),
      pend: rem, perdidas: perdidas, expiradas: expiradas
    };
  }
  function verbaPara(ds, agoraC, n, now, estrategia) {
    var total = sum(ds, payoffC), lo = 0, hi = total;
    function ok(v) { var p = planoAtraso(ds, v, agoraC, now, estrategia); return p.fim !== null && p.fim <= n; }
    if (ok(0)) return 0;
    if (!ok(hi)) return hi;
    while (lo + 1 < hi) { var mid = Math.floor((lo + hi) / 2); if (ok(mid)) hi = mid; else lo = mid; }
    return hi;
  }

  /* ---------- parceladas: vencimento e amortização ---------- */
  function nextDueD(d, now) {
    var t0 = today0(now), v = pDate(d.venc);
    if (d.acordo) { var ap = acordoProxima(d, now); if (ap) return ap; }
    if (v) return { days: dayDiff(v, t0), date: v, overdue: v < t0 };
    var dt = addMonthClamp(t0.getFullYear(), t0.getMonth(), d.dia || 1, 0);
    if (dt < t0) dt = addMonthClamp(t0.getFullYear(), t0.getMonth(), d.dia || 1, 1);
    return { days: dayDiff(dt, t0), date: dt, overdue: false };
  }
  /* Simula amortização mensal: saldo rende juros, parcela ( + extra ) abate.
     Retorna meses até quitar, total pago e juros; infinito se parcela <= juros. */
  function amortSim(saldoC, jurosMes, parcelaC, extraC) {
    var saldo = saldoC, pag = parcelaC + Math.max(0, extraC || 0), meses = 0, jurosTot = 0, pago = 0;
    if (saldo <= 0) return { meses: 0, juros: 0, pago: 0, infinito: false };
    if (pag <= 0) return { meses: null, juros: null, pago: null, infinito: true };
    while (saldo > 0 && meses < 600) {
      var j = Math.round(saldo * jurosMes / 100);
      if (pag <= j && saldo > pag) return { meses: null, juros: null, pago: null, infinito: true, jurosMes: j };
      jurosTot += j; saldo += j;
      var p = Math.min(pag, saldo); saldo -= p; pago += p; meses++;
    }
    return { meses: meses, juros: jurosTot, pago: pago, infinito: false };
  }
  function cadastroInfo(d, now) {
    if (!d.neg || !d.desde) return null;
    var age = mesesDesde(d.desde, now);
    if (age >= 60) return { old: true, t: 'Passou de 5 anos do vencimento: a negativação não pode mais constar no Serasa ou SPC. Confira seu CPF antes de pagar.' };
    return { old: false, t: 'Se não for paga, a negativação sai do cadastro em ' + addMonths(d.desde, 60).split('-').reverse().join('/') + ' (5 anos do vencimento, CDC art. 43 e Súmula 323 do STJ). Confira seu CPF.' };
  }
  function simulaRF(aporteC, anos, taxaAA) {
    var r = monthlyRate(taxaAA), N = Math.max(0, Math.round(anos * 12)), bruto = 0, ir = 0, k;
    for (k = 1; k <= N; k++) {
      var held = N - k, fv = aporteC * Math.pow(1 + r, held), gain = fv - aporteC, days = held * 30;
      var al = days <= 180 ? 0.225 : (days <= 360 ? 0.20 : (days <= 720 ? 0.175 : 0.15));
      bruto += fv; ir += gain * al;
    }
    var aportado = aporteC * N;
    return { aportado: Math.round(aportado), bruto: Math.round(bruto), ir: Math.round(ir), liquido: Math.round(bruto - ir), ganho: Math.round(bruto - ir - aportado) };
  }

  /* ---------- mês: renda, gastos, sobra ---------- */
  function txOf(state, ym) {
    return state.tx.filter(function (t) { return t.mes === ym || (t.rec && t.mes < ym && (!t.meses || mDiff(t.mes, ym) < t.meses)); });
  }
  function ctxCalc(state, ym) {
    var tx = txOf(state, ym);
    var rec = tx.filter(function (t) { return t.tipo === 'receita' });
    var des = tx.filter(function (t) { return t.tipo === 'despesa' });
    var entL = sum(rec, function (t) { return cts(t.valor) });
    var temSalario = rec.some(function (t) { return t.cat === 'Salário' });
    var base = temSalario ? 0 : cts(state.renda); /* renda base soma com receitas extras; salário lançado substitui a base */
    var ent = entL + base;
    var desp = sum(des, function (t) { return cts(t.valor) });
    var dia = state.debts.filter(function (d) { return d.situ !== 'atraso' });
    function parcelaLancada(d) {
      return des.some(function (t) {
        if (t.mes !== ym) return false;
        if (t.dv && t.dv === d.id) return true;
        /* gasto manual da parcela, sem vínculo: mesmo valor e nome da dívida na descrição */
        return !t.dv && cts(t.valor) === cts(d.parcela) &&
          String(t.desc || '').toLowerCase().indexOf(String(d.nome || '').toLowerCase()) >= 0 && d.nome;
      });
    }
    var parc = sum(dia, function (d) { return parcelaLancada(d) ? 0 : cts(d.parcela) });
    var porCat = {};
    des.forEach(function (t) { porCat[t.cat] = (porCat[t.cat] || 0) + cts(t.valor); });
    return {
      ym: ym, tx: tx, rec: rec, des: des, entL: entL, base: base, ent: ent,
      baseRenda: base > 0, temSalario: temSalario, desp: desp, parc: parc,
      sobra: ent - desp - parc, porCat: porCat
    };
  }

  /* ---------- importação de extrato ---------- */
  var IMP_RULES = [
    ['Assinaturas', /netflix|spotify|disney|\bhbo\b|\bmax\b|prime video|youtube|deezer|globoplay|apple\.com|icloud|google (one|storage)|paramount|crunchyroll|assinatura/],
    ['Restaurantes e delivery', /ifood|rappi|uber ?eats|restaurante|lanchonete|burger|mcdonald|pizza|padaria|cafeteria|\bcafe\b|sorvete|churrasc|sushi|subway|habib/],
    ['Mercado', /supermerc|mercado(?! ?livre)|atacad|assai|carrefour|\bextra\b|pao de acucar|hortifruti|sacolao|acougue|\bdia\b|makro|sams club/],
    ['Transporte', /\buber\b|\b99\b|99 ?pop|posto|combustivel|\bshell\b|ipiranga|estaciona|pedagio|sem parar|conectcar|onibus|\bmetro\b|bilhete unico|cptm|gasolina|oficina|mecanica|seguro auto/],
    ['Saúde', /farmacia|drogaria|\bdroga\b|raia|pacheco|pague menos|unimed|hospital|clinica|laboratorio|dentista|plano de saude|amil|hapvida|sulamerica/],
    ['Educação', /escola|faculdade|universidade|\bcurso\b|udemy|alura|coursera|livraria|colegio/],
    ['Moradia', /aluguel|condominio|\benel\b|cpfl|\blight\b|sabesp|copel|cemig|energia|\bagua\b|\bgas\b|comgas|internet|\bvivo\b|\bclaro\b|\btim\b|\boi\b|\bnet\b|iptu/],
    ['Compras', /amazon|mercado ?livre|shopee|magalu|magazine|americanas|shein|aliexpress|renner|c&a|riachuelo|zara|casas bahia|leroy|kabum/],
    ['Lazer', /cinema|ingresso|steam|playstation|xbox|nintendo|\bshow\b|viagem|hotel|airbnb|decolar|latam|\bgol\b|\bazul\b|academia|smartfit|parque/]];
  var IMP_IGN = /saldo (anterior|do dia|final|inicial|total)|pagamento (de )?fatura|pgto fatura|fatura (do )?cartao|pagamento recebido|pagamento on ?line|aplicacao|resgate/;
  function impNorm(s) { s = String(s == null ? '' : s).toLowerCase(); try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {} return s.replace(/\s+/g, ' ').trim(); }
  function impCat(desc, tipo) {
    var n = impNorm(desc);
    if (IMP_IGN.test(n)) return { cat: 'Outros', ign: true };
    if (tipo === 'receita') return { cat: (/salario|folha|proventos|pagto sal/.test(n) ? 'Salário' : 'Outros'), ign: false };
    for (var i = 0; i < IMP_RULES.length; i++) if (IMP_RULES[i][1].test(n)) return { cat: IMP_RULES[i][0], ign: false };
    return { cat: 'Outros', ign: false };
  }
  function impNum(x) {
    var s = String(x == null ? '' : x).trim(); if (!s) return NaN;
    var neg = /^\(.*\)$/.test(s) || /-/.test(s) || /\bD\b$/.test(s);
    s = s.replace(/[^\d.,]/g, ''); if (!/\d/.test(s)) return NaN;
    var lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (lc >= 0) s = s.replace(/\./g, '').replace(',', '.');
    else if (ld >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var v = parseFloat(s); if (isNaN(v)) return NaN; return neg ? -Math.abs(v) : v;
  }
  function impDate(s, now) {
    s = String(s == null ? '' : s).trim(); var m, y, mo, d; now = now || new Date();
    if ((m = /(\d{4})-(\d{2})-(\d{2})/.exec(s)) || (m = /^(\d{4})(\d{2})(\d{2})/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
    else if ((m = /(\d{1,2})\/(\d{1,2})\/(\d{2})\b/.exec(s))) { d = +m[1]; mo = +m[2]; y = 2000 + (+m[3]); }
    else if ((m = /^(\d{1,2})\/(\d{1,2})$/.exec(s))) { d = +m[1]; mo = +m[2]; y = now.getFullYear(); if (mo > now.getMonth() + 1) y--; }
    else return null;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
    return { ym: y + '-' + pad(mo), dia: d };
  }
  function impRows(text, sep) {
    var rows = [], row = [], cell = '', q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      if (q) { if (c === '"') { if (text.charAt(i + 1) === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text.charAt(i + 1) === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  }
  function impCsv(text) {
    text = text.replace(/^﻿/, '');
    var head = text.split(/\r?\n/).slice(0, 8).join('\n'), sep = ';', best = -1;
    [';', ',', '\t'].forEach(function (c) { var n = head.split(c).length - 1; if (n > best) { best = n; sep = c; } });
    var rows = impRows(text, sep), out = [], h = -1, cols = null, i;
    for (i = 0; i < Math.min(rows.length, 25) && h < 0; i++) {
      var nn = rows[i].map(impNorm);
      var hasD = nn.some(function (x) { return /^(data|date|dt)\b/.test(x); });
      var hasV = nn.some(function (x) { return /valor|amount|quantia|debito|credito/.test(x); });
      if (hasD && hasV) h = i;
    }
    if (h >= 0) {
      var hn = rows[h].map(impNorm); cols = { date: -1, desc: [], val: -1, deb: -1, cre: -1 };
      hn.forEach(function (x, j) {
        if (cols.date < 0 && /^(data|date|dt)\b/.test(x)) cols.date = j;
        else if (/saldo/.test(x)) return;
        else if (/^(debito|saida)|\bdebito\b/.test(x)) cols.deb = j;
        else if (/^(credito|entrada)|\bcredito\b/.test(x)) cols.cre = j;
        else if (cols.val < 0 && /valor|amount|quantia/.test(x)) cols.val = j;
        else if (/descri|histor|lancamento|title|titulo|estabelec|memo|nome|detalh/.test(x)) cols.desc.push(j);
      });
      if (!cols.desc.length) hn.forEach(function (x, j) { if (j !== cols.date && j !== cols.val && j !== cols.deb && j !== cols.cre && !/saldo/.test(x) && !cols.desc.length) cols.desc.push(j); });
    }
    for (i = (h >= 0 ? h + 1 : 0); i < rows.length; i++) {
      var r = rows[i], dt = null, desc = '', raw = NaN, tipo = null, j;
      if (cols) {
        dt = impDate(r[cols.date]);
        desc = cols.desc.map(function (k) { return String(r[k] || '').trim(); }).filter(function (x, ix, a) { return x && a.indexOf(x) === ix; }).join(' - ');
        if (cols.val >= 0) raw = impNum(r[cols.val]);
        else {
          var dv = cols.deb >= 0 ? impNum(r[cols.deb]) : NaN, cv = cols.cre >= 0 ? impNum(r[cols.cre]) : NaN;
          if (!isNaN(dv) && dv !== 0) { raw = Math.abs(dv); tipo = 'despesa'; }
          else if (!isNaN(cv) && cv !== 0) { raw = Math.abs(cv); tipo = 'receita'; }
        }
      } else {
        var cand = -1;
        for (j = 0; j < r.length; j++) {
          if (!dt) { var d2 = impDate(r[j]); if (d2) { dt = d2; continue; } }
          if (!isNaN(impNum(r[j])) && /\d/.test(r[j]) && !/[a-z]{3,}/i.test(r[j])) cand = j;
          else if (String(r[j]).trim().length > desc.length) desc = String(r[j]).trim();
        }
        if (cand >= 0) raw = impNum(r[cand]);
      }
      if (!dt || isNaN(raw) || raw === 0) continue;
      out.push({ ym: dt.ym, dia: dt.dia, desc: desc || 'Sem descrição', raw: raw, tipo: tipo });
    }
    return out;
  }
  function impOfx(text) {
    var out = [], re = /<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi, m;
    function tag(b, t) { var r = new RegExp('<' + t + '>([^<\\r\\n]*)', 'i').exec(b); return r ? r[1].trim() : ''; }
    while ((m = re.exec(text))) {
      var b = m[1], dt = impDate(tag(b, 'DTPOSTED')), raw = impNum(tag(b, 'TRNAMT').replace(/^\+/, ''));
      if (!dt || isNaN(raw) || raw === 0) continue;
      out.push({ ym: dt.ym, dia: dt.dia, desc: tag(b, 'MEMO') || tag(b, 'NAME') || 'Sem descrição', raw: raw, tipo: raw < 0 ? 'despesa' : 'receita' });
    }
    return out;
  }
  function impParse(text) {
    var isOfx = /<OFX>|<STMTTRN>/i.test(text), items = isOfx ? impOfx(text) : impCsv(text);
    return { items: items, explicit: isOfx || (items.length > 0 && items.every(function (x) { return x.tipo; })), conv: items.some(function (x) { return x.raw < 0; }) ? 'neg' : 'pos' };
  }
  function impBuild(items, conv, existing) {
    var cnt = {};
    (existing || []).forEach(function (t) { if (t.exemplo) return; var k = t.tipo + '|' + t.mes + '|' + impNorm(t.desc) + '|' + (+t.valor).toFixed(2); cnt[k] = (cnt[k] || 0) + 1; });
    return items.map(function (x) {
      var tipo = x.tipo || (conv === 'neg' ? (x.raw < 0 ? 'despesa' : 'receita') : (x.raw > 0 ? 'despesa' : 'receita'));
      var valor = Math.round(Math.abs(x.raw) * 100) / 100, c = impCat(x.desc, tipo);
      var k = tipo + '|' + x.ym + '|' + impNorm(x.desc.slice(0, 60)) + '|' + valor.toFixed(2), dup = false;
      if (cnt[k] > 0) { cnt[k]--; dup = true; }
      return { sel: !dup && !c.ign, ym: x.ym, dia: x.dia, desc: x.desc.slice(0, 60), valor: valor, tipo: tipo, cat: c.cat, dup: dup, ign: c.ign };
    });
  }

  /* ---------- progresso, fluxo futuro, relatório, calendário ---------- */
  function histSeries(hist) {
    return Object.keys(hist || {}).filter(isYM).sort().map(function (ym) {
      var e = hist[ym] || {};
      return { ym: ym, ativos: cts(e.a), divida: cts(e.d), patrimonio: cts(e.pl) };
    });
  }
  function progressoQuitacao(state) {
    var quitOriginal = sum(state.quitadas || [], function (q) { return cts(q.p) + cts(q.e) });
    var quitPago = sum(state.quitadas || [], function (q) { return cts(q.p) + cts(q.e) });
    var atual = sum((state.debts || []).filter(function (d) { return d.situ === 'atraso' && !d.exemplo; }),
      function (d) { return Math.max(cts(d.orig), cts(d.saldo)); });
    var total = quitOriginal + atual;
    return { quitado: quitPago, total: total, pct: total > 0 ? quitPago / total * 100 : 0 };
  }
  /* Fluxo projetado: receitas/gastos recorrentes + parcelas + acordos + verba do plano.
     dias = 30/60/90 a partir de hoje (janela rolante, meses inteiros aproximados por dia). */
  function fluxoFuturo(state, now, dias) {
    var t0 = today0(now), fim = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + dias);
    var entra = 0, sai = 0, itens = [];
    function dentro(dt) { return dt > t0 && dt <= fim; }
    function ocorrencias(dia, fn) {
      for (var k = 0; k <= 4; k++) {
        var dt = addMonthClamp(t0.getFullYear(), t0.getMonth(), dia, k);
        if (dt > fim) break;
        if (dentro(dt)) fn(dt);
      }
    }
    var temSalarioRec = false;
    state.tx.forEach(function (t) {
      if (!t.rec || !t.dia) return;
      if (t.tipo === 'receita' && t.cat === 'Salário') temSalarioRec = true;
      ocorrencias(t.dia, function (dt) {
        var ym = dt.getFullYear() + '-' + pad(dt.getMonth() + 1);
        if (t.meses && mDiff(t.mes, ym) >= t.meses) return;
        if (t.tipo === 'receita') { entra += cts(t.valor); itens.push({ date: dt, n: t.desc, v: cts(t.valor) }); }
        else { sai += cts(t.valor); itens.push({ date: dt, n: t.desc, v: -cts(t.valor) }); }
      });
    });
    if (!temSalarioRec && state.renda > 0) {
      /* renda base: assume entrada mensal no dia 5 (estimativa declarada na UI) */
      ocorrencias(5, function (dt) { entra += cts(state.renda); itens.push({ date: dt, n: 'Renda base (estimativa dia 5)', v: cts(state.renda) }); });
    }
    state.debts.forEach(function (d) {
      if (d.situ !== 'atraso') {
        ocorrencias(d.dia || 1, function (dt) { sai += cts(d.parcela); itens.push({ date: dt, n: d.nome + ' (parcela)', v: -cts(d.parcela) }); });
      } else if (d.acordo) {
        var a = d.acordo;
        if (!a.entradaPaga && a.entrada > 0) { sai += cts(a.entrada); itens.push({ date: t0, n: d.nome + ' (entrada do acordo)', v: -cts(a.entrada) }); }
        var base = a.inicio || (now.getFullYear() + '-' + pad(now.getMonth() + 1));
        for (var i = a.pagas; i < a.n; i++) {
          var ym = addMonths(base, i), p = ym.split('-');
          var dt = addMonthClamp(+p[0], +p[1] - 1, a.dia, 0);
          if (dentro(dt)) { sai += cts(a.parcela); itens.push({ date: dt, n: d.nome + ' (acordo ' + (i + 1) + '/' + a.n + ')', v: -cts(a.parcela) }); }
        }
      }
    });
    if (state.verba > 0 && state.debts.some(function (d) { return d.situ === 'atraso' && !d.acordo; })) {
      var meses = Math.max(1, Math.round(dias / 30));
      sai += cts(state.verba) * meses;
      itens.push({ date: fim, n: 'Plano de dívidas (' + meses + 'x verba mensal)', v: -cts(state.verba) * meses });
    }
    itens.sort(function (a, b) { return a.date - b.date; });
    return { dias: dias, entra: entra, sai: sai, saldo: entra - sai, itens: itens };
  }
  function proximosVencimentos(state, now, dias) {
    var t0 = today0(now), out = [];
    state.debts.forEach(function (d) {
      if (d.exemplo) return;
      if (d.situ === 'atraso' && d.acordo) {
        var ap = acordoProxima(d, now);
        if (ap && ap.days <= dias) out.push({ nome: d.nome + (ap.tipo === 'entrada' ? ' (entrada do acordo)' : ' (acordo ' + ap.num + '/' + ap.n + ')'), valor: ap.valor, date: ap.date, days: ap.days, overdue: ap.overdue, id: d.id, tipo: 'acordo' });
      } else if (d.situ === 'atraso') {
        var v = pDate(d.venc);
        if (v && dayDiff(v, t0) <= dias) out.push({ nome: d.nome + ' (oferta)', valor: payoffC(d), date: v, days: dayDiff(v, t0), overdue: v < t0, id: d.id, tipo: 'oferta' });
      } else {
        var nd = nextDueD(d, now);
        if (nd.days <= dias) out.push({ nome: d.nome + ' (parcela)', valor: cts(d.parcela), date: nd.date, days: nd.days, overdue: nd.overdue, id: d.id, tipo: 'parcela' });
      }
    });
    return out.sort(function (a, b) { return a.days - b.days; });
  }
  function icsVencimentos(itens, fmtValor) {
    function dt(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mapa das Dividas//PT-BR//'];
    itens.forEach(function (x, i) {
      var fim = new Date(x.date.getFullYear(), x.date.getMonth(), x.date.getDate() + 1);
      lines.push('BEGIN:VEVENT', 'UID:mapa-dividas-' + i + '-' + dt(x.date) + '@local',
        'DTSTART;VALUE=DATE:' + dt(x.date), 'DTEND;VALUE=DATE:' + dt(fim),
        'SUMMARY:Vence: ' + String(x.nome).replace(/[,;]/g, ' ') + ' — ' + fmtValor(x.valor),
        'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete de vencimento', 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  function addBusinessDays(date, n) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate()), added = 0;
    while (added < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) added++; }
    return d;
  }

  return {
    pad: pad, num: num, clamp: clamp, cts: cts, sum: sum, isYM: isYM, addMonths: addMonths,
    mDiff: mDiff, pDate: pDate, iso: iso, today0: today0, dayDiff: dayDiff, daysInMonth: daysInMonth,
    addMonthClamp: addMonthClamp, mesesDesde: mesesDesde, parseMoney: parseMoney, monthlyRate: monthlyRate,
    cleanAcordo: cleanAcordo, acordoTotalC: acordoTotalC, acordoRestanteC: acordoRestanteC, acordoProxima: acordoProxima,
    payoffC: payoffC, econC: econC, ordemAtraso: ordemAtraso, planoAtraso: planoAtraso, verbaPara: verbaPara,
    nextDueD: nextDueD, amortSim: amortSim, cadastroInfo: cadastroInfo, simulaRF: simulaRF,
    txOf: txOf, ctxCalc: ctxCalc, impNorm: impNorm, impCat: impCat, impNum: impNum, impDate: impDate,
    impParse: impParse, impBuild: impBuild, histSeries: histSeries, progressoQuitacao: progressoQuitacao,
    fluxoFuturo: fluxoFuturo, proximosVencimentos: proximosVencimentos, icsVencimentos: icsVencimentos,
    addBusinessDays: addBusinessDays
  };
});
