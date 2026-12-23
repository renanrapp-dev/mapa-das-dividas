const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('./core.js');

const NOW = new Date(2026, 11, 23); // 23/12/2026
const atraso = (extra) => Object.assign(
  { id: 'd' + Math.random(), nome: 'Dívida', situ: 'atraso', saldo: 1000, orig: 0, quit: 0, venc: '', desde: '2025-01', neg: true },
  extra || {});

test('payoff/economia com e sem oferta', () => {
  assert.equal(C.payoffC(atraso({ saldo: 1000, quit: 400 })), 40000);
  assert.equal(C.econC(atraso({ saldo: 1000, quit: 400 })), 60000);
  assert.equal(C.payoffC(atraso({ saldo: 1000, quit: 0 })), 100000);
  assert.equal(C.econC(atraso({ saldo: 1000, quit: 1500 })), 0);
});

test('ordem: oferta vencendo primeiro, +5 anos por último, estratégias', () => {
  const ds = [
    atraso({ nome: 'velha', saldo: 100, desde: '2020-01' }),
    atraso({ nome: 'barata', saldo: 200 }),
    atraso({ nome: 'urgente', saldo: 900, quit: 500, venc: '2027-01-10' }),
    atraso({ nome: 'desconto', saldo: 1000, quit: 200 }),
  ];
  const bola = C.ordemAtraso(ds, NOW, 'bola').map(x => x.d.nome);
  assert.equal(bola[0], 'urgente');
  assert.equal(bola[bola.length - 1], 'velha');
  assert.ok(bola.indexOf('barata') < bola.indexOf('desconto'));
  const desc = C.ordemAtraso(ds, NOW, 'desconto').map(x => x.d.nome);
  assert.equal(desc[1], 'desconto'); // 80% de desconto logo após a urgente
  const av = C.ordemAtraso([atraso({ nome: 'sem', saldo: 100 }), atraso({ nome: 'cara', saldo: 500, jurosAtraso: 5 })], NOW, 'avalanche');
  assert.equal(av[0].d.nome, 'cara');
});

test('plano: acumula verba, quita na ordem e projeta fim', () => {
  const ds = [atraso({ nome: 'a', saldo: 300 }), atraso({ nome: 'b', saldo: 500 })];
  const p = C.planoAtraso(ds, 20000, 0, NOW, 'bola');
  assert.equal(p.total, 80000);
  assert.equal(p.fim, 4); // 200/mês: mês2 paga a(300), mês4 paga b(500)
  assert.equal(p.curve[p.curve.length - 1], 0);
  const sem = C.planoAtraso(ds, 0, 0, NOW, 'bola');
  assert.equal(sem.fim, null);
  assert.equal(C.verbaPara(ds, 0, 4, NOW, 'bola'), 20000);
});

test('plano com acordo: parcelas comprometem a verba e contam no fim', () => {
  const d = atraso({ nome: 'acordo', saldo: 2000, acordo: { entrada: 0, entradaPaga: true, parcela: 200, n: 6, dia: 10, inicio: '2026-12', pagas: 0 } });
  assert.equal(C.payoffC(d), 120000);
  assert.equal(C.econC(d), 80000);
  const p = C.planoAtraso([d], 20000, 0, NOW, 'bola');
  assert.equal(p.fim, 6);
  assert.equal(p.months[0].acordo, 20000);
  assert.equal(p.curve[p.curve.length - 1], 0);
  const prox = C.acordoProxima(d, NOW);
  assert.equal(prox.valor, 20000);
  assert.equal(prox.overdue, true); // venceu dia 10/12, hoje 23/12
});

test('vencimento parcelada: atrasado continua visível', () => {
  const d = { situ: 'dia', dia: 10, venc: '2026-12-10', restantes: 5, parcela: 100, saldo: 500, juros: 2 };
  const nd = C.nextDueD(d, NOW);
  assert.equal(nd.overdue, true);
  assert.equal(nd.days, -13);
  const ok = C.nextDueD(Object.assign({}, d, { venc: '2027-01-10' }), NOW);
  assert.equal(ok.overdue, false);
  assert.equal(ok.days, 18);
});

test('amortização: parcela menor que juros não quita; adiantar economiza', () => {
  const ruim = C.amortSim(100000, 5, 4000, 0); // juros 5000 > parcela 4000
  assert.equal(ruim.infinito, true);
  const base = C.amortSim(100000, 2, 10000, 0);
  const extra = C.amortSim(100000, 2, 10000, 10000);
  assert.ok(base.meses > extra.meses);
  assert.ok(base.juros > extra.juros);
  const semJuros = C.amortSim(120000, 0, 10000, 0);
  assert.equal(semJuros.meses, 12);
  assert.equal(semJuros.juros, 0);
});

test('renda: base soma com receita extra; salário lançado substitui a base', () => {
  const state = {
    renda: 3000, debts: [],
    tx: [
      { tipo: 'receita', desc: 'Freela', valor: 500, cat: 'Renda extra', mes: '2026-12', dia: 10, rec: false },
      { tipo: 'despesa', desc: 'Mercado', valor: 800, cat: 'Mercado', mes: '2026-12', dia: 5, rec: false },
    ],
  };
  const c = C.ctxCalc(state, '2026-12');
  assert.equal(c.ent, 350000);
  assert.equal(c.base, 300000);
  assert.equal(c.sobra, 270000);
  state.tx.push({ tipo: 'receita', desc: 'Salário', valor: 3200, cat: 'Salário', mes: '2026-12', dia: 6, rec: false });
  const c2 = C.ctxCalc(state, '2026-12');
  assert.equal(c2.base, 0);
  assert.equal(c2.ent, 370000);
});

test('parcela lançada manualmente sem vínculo não conta duas vezes', () => {
  const state = {
    renda: 0,
    debts: [{ id: 'x1', nome: 'Cartão Loja', situ: 'dia', parcela: 250, saldo: 1000, juros: 3, dia: 10 }],
    tx: [{ tipo: 'despesa', desc: 'Parcela Cartão Loja', valor: 250, cat: 'Outros', mes: '2026-12', dia: 10, rec: false, dv: '' }],
  };
  assert.equal(C.ctxCalc(state, '2026-12').parc, 0);
  state.tx = [];
  assert.equal(C.ctxCalc(state, '2026-12').parc, 25000);
});

test('importação CSV/OFX, categorias e dedupe', () => {
  const csv = 'Data;Descrição;Valor\n05/12/2026;Supermercado Bom;-450,00\n06/12/2026;Salário empresa;3.200,00\n07/12/2026;Pagamento fatura cartão;-900,00';
  const p = C.impParse(csv);
  assert.equal(p.items.length, 3);
  const rows = C.impBuild(p.items, p.conv, [{ tipo: 'despesa', mes: '2026-12', desc: 'Supermercado Bom', valor: 450 }]);
  assert.equal(rows[0].dup, true);
  assert.equal(rows[0].sel, false);
  assert.equal(rows[1].cat, 'Salário');
  assert.equal(rows[2].ign, true);
  const ofx = '<OFX><BANKTRANLIST><STMTTRN><DTPOSTED>20261205<TRNAMT>-89.90<MEMO>Netflix</STMTTRN></BANKTRANLIST></OFX>';
  const po = C.impParse(ofx);
  assert.equal(po.items.length, 1);
  assert.equal(C.impBuild(po.items, po.conv, [])[0].cat, 'Assinaturas');
});

test('parseMoney e datas', () => {
  assert.equal(C.parseMoney('1.234,56'), 123456);
  assert.equal(C.parseMoney('R$ 87,50'), 8750);
  assert.ok(isNaN(C.parseMoney('abc')));
  assert.equal(C.mesesDesde('2021-12', NOW), 60);
  assert.equal(C.addMonths('2026-12', 2), '2027-02');
  assert.equal(C.iso(C.addBusinessDays(new Date(2026, 11, 23), 5)), '2026-12-30');
});

test('simulaRF: IR regressivo e ganho líquido', () => {
  const r = C.simulaRF(10000, 1, 12);
  assert.equal(r.aportado, 120000);
  assert.ok(r.liquido > r.aportado);
  assert.ok(r.ir > 0 && r.bruto > r.liquido);
});

test('hist, progresso, fluxo, vencimentos e ics', () => {
  const state = {
    renda: 3000, reserva: 500, verba: 300,
    ativos: [{ nome: 'Conta', valor: 1000 }],
    quitadas: [{ n: 'Loja', p: 400, e: 600, t: Date.now() }],
    debts: [
      atraso({ nome: 'Banco', saldo: 2000, quit: 1000, venc: '2026-12-28' }),
      { id: 'p1', nome: 'Cartão', situ: 'dia', parcela: 200, saldo: 1000, juros: 4, dia: 28, venc: '2026-12-28', restantes: 5 },
    ],
    tx: [{ tipo: 'receita', desc: 'Salário', valor: 3000, cat: 'Salário', mes: '2026-11', dia: 6, rec: true, meses: 0 },
         { tipo: 'despesa', desc: 'Aluguel', valor: 900, cat: 'Moradia', mes: '2026-11', dia: 10, rec: true, meses: 0 }],
    hist: { '2026-10': { a: 1000, d: 3000, pl: -2000 }, '2026-11': { a: 1200, d: 2500, pl: -1300 } },
  };
  const s = C.histSeries(state.hist);
  assert.equal(s.length, 2);
  assert.equal(s[1].divida, 250000);
  const prog = C.progressoQuitacao(state);
  assert.equal(prog.quitado, 100000);
  assert.equal(prog.total, 300000);
  const f = C.fluxoFuturo(state, NOW, 30);
  assert.ok(f.entra >= 300000);
  assert.ok(f.sai >= 90000 + 20000);
  const venc = C.proximosVencimentos(state, NOW, 7);
  assert.equal(venc.length, 2);
  const ics = C.icsVencimentos(venc, v => 'R$ ' + (v / 100));
  assert.ok(ics.includes('BEGIN:VEVENT') && ics.includes('20261228'));
});
