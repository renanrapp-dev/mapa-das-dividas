/* Repaginação: auditoria de clique (jsdom). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const html = fs.readFileSync('index.html', 'utf8');

function seed() {
  const now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  return {
    renda: 4000, extra: 0, debts: [
      { id: 'd1', nome: 'Cartão X', situ: 'atraso', saldo: 2000, quit: 800, orig: 1500, desde: '2024-01', neg: true, jurosAtraso: 5 },
      { id: 'd2', nome: 'Financiamento', situ: 'dia', saldo: 6000, parcela: 500, juros: 2, dia: 10, restantes: 12 }
    ],
    tx: [
      { id: 't1', tipo: 'receita', desc: 'Salário', valor: 4000, cat: 'Salário', mes: ym, dia: 6, rec: true },
      { id: 't2', tipo: 'despesa', desc: 'Mercado da esquina', valor: 450, cat: 'Mercado', mes: ym, dia: 7, rec: false },
      { id: 't3', tipo: 'despesa', desc: 'Aluguel', valor: 1200, cat: 'Moradia', mes: ym, dia: 10, rec: true }
    ],
    metas: [], reserva: 1000, aporte: 200, reservaMeses: 6, taxaBruta: 13.75, anos: 5,
    orcamento: {}, hist: [], estrategia: 'desconto', verba: 300, agora: 0, quitadas: [], ativos: [], log: []
  };
}

async function load(extra) {
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Could not load|Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(html, {
    url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.localStorage.setItem('mapa-dividas-v1', JSON.stringify((extra && extra.state) || seed()));
      if (extra && extra.ui) w.localStorage.setItem('mapa-dividas-ui-v2', JSON.stringify(extra.ui));
      const now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      w.localStorage.setItem('diarias.v1', JSON.stringify({
        companies: [{ id: 'c1', name: 'Casa Azul', color: '#5548e6' }],
        entries: [
          { companyId: 'c1', date: ym + '-05', base: 15000, lines: [], avulso: 0, payDate: ym + '-20' },
          { companyId: 'c1', date: ym + '-06', base: 15000, lines: [{ kind: 'unit', value: 1000, qty: 2 }], avulso: 0, payDate: ym + '-20' }
        ],
        confirmed: {}
      }));
      w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {};
      w.addEventListener('error', e => errors.push(e.message));
    }
  });
  await new Promise(r => setTimeout(r, 120));
  const w = dom.window, d = w.document;
  const click = el => { assert.ok(el, 'elemento para clicar existe'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); };
  const view = () => d.querySelector('#view').textContent;
  const byText = (sel, txt) => [...d.querySelectorAll(sel)].find(e => e.textContent.includes(txt));
  return { w, d, errors, click, view, byText };
}

test('início sem backup na entrada, com ações rápidas e resumo tocável', async () => {
  const x = await load();
  assert.doesNotMatch(x.view(), /Fazer backup agora/);
  assert.match(x.view(), /Sobra no dia 10/);
  x.click(x.byText('.quick button', 'Recebimentos'));
  assert.match(x.view(), /Já caiu|Nenhum recebimento/);
  x.click(x.d.querySelector('[data-a="rcb-back"]'));
  assert.match(x.view(), /Gasto no mês/);
  assert.deepEqual(x.errors, []);
});

test('vencimento mini leva a Gastos; filtro e busca funcionam', async () => {
  const x = await load();
  const lg = x.byText('.vencmini', 'Sobra no dia 10');
  assert.ok(lg, 'mini vencimento tocável');
  x.click(lg);
  assert.match(x.view(), /Seus dois vencimentos/);
  const lista = () => [...x.d.querySelectorAll('details.flat')].find(e => e.textContent.includes('Todos os lançamentos')).textContent;
  x.click(x.byText('.catfilter .chip', 'Moradia'));
  assert.match(lista(), /Aluguel/);
  assert.doesNotMatch(lista(), /Mercado da esquina/);
  const chip = x.byText('.catfilter .chip', 'Moradia');
  x.click(chip);
  assert.match(lista(), /Mercado da esquina/);
  const q = x.d.querySelector('#tx-q');
  q.value = 'mercado';
  q.dispatchEvent(new x.w.Event('input', { bubbles: true }));
  assert.match(lista(), /Mercado da esquina/);
  assert.doesNotMatch(lista(), /Aluguel/);
  assert.deepEqual(x.errors, []);
});

test('seletor de mês e indicadores de Dívidas tocáveis', async () => {
  const x = await load();
  x.click(x.byText('#nav button', 'Gastos'));
  x.click(x.d.querySelector('[data-a="mpick"]'));
  assert.equal(x.d.querySelectorAll('.monthcell').length, 12);
  x.click(x.d.querySelector('.monthcell:not(.sel)'));
  assert.match(x.view(), /Gasto no mês/);
  x.click(x.byText('#nav button', 'Dívidas'));
  assert.match(x.view(), /Para quitar hoje/);
  x.click(x.byText('.herostats button', 'Você economiza'));
  assert.match(x.view(), /Quanto você pode pagar|Nome limpo|Ordem recomendada/);
  assert.deepEqual(x.errors, []);
});

test('integração: pagamentos do Diárias aparecem e importam sem duplicar', async () => {
  const x = await load();
  assert.match(x.view(), /Vindo do Diárias/);
  assert.match(x.view(), /Casa Azul/);
  x.click(x.byText('button', 'Importar'));
  assert.match(x.view(), /importado/);
  const st = JSON.parse(x.w.localStorage.getItem('mapa-dividas-v1'));
  const imp = st.tx.filter(t => t.dv && t.dv.indexOf('diarias:') === 0);
  assert.equal(imp.length, 1);
  assert.equal(imp[0].valor, 320);
  assert.equal(imp[0].tipo, 'receita');
  assert.deepEqual(x.errors, []);
});

test('reparo: duplicadas da sincronização são removidas e não voltam', async () => {
  const x = await load();
  // simula o estrago: duas receitas importadas com a chave cortada em 20 caracteres
  const now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const st = JSON.parse(x.w.localStorage.getItem('mapa-dividas-v1'));
  const dup = id => ({ id, tipo: 'receita', desc: 'Diárias · Casa Azul', valor: 320, cat: 'Renda extra', mes: ym, dia: 20, rec: false, dv: 'diarias:c1|' + ym + '-2' });
  st.tx.push(dup('dup1'), dup('dup2'));
  const x2 = await load({ state: st, ui: { diariasAuto: true } });
  await new Promise(r => setTimeout(r, 300));
  const st2 = JSON.parse(x2.w.localStorage.getItem('mapa-dividas-v1'));
  const imp = st2.tx.filter(t => t.dv && t.dv.indexOf('diarias:') === 0);
  assert.equal(imp.length, 1, 'sobra uma só');
  assert.equal(imp[0].valor, 320);
  assert.match(x2.view(), /importado/);
  assert.deepEqual(x2.errors, []);
});
