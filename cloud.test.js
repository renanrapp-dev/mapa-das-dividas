/* Testes da decisão de sincronização da nuvem (sem tocar no Firebase real). */
const test = require('node:test');
const assert = require('node:assert');
const Cloud = require('./cloud.js');

test('nuvem vazia e aparelho com dados: primeira subida é cópia do aparelho', () => {
  assert.strictEqual(Cloud.decideSync(1000, null, true, false), 'upload');
});
test('aparelho vazio e nuvem com dados: baixa da nuvem', () => {
  assert.strictEqual(Cloud.decideSync(0, 1000, false, true), 'download');
});
test('os dois vazios: nada a fazer', () => {
  assert.strictEqual(Cloud.decideSync(0, null, false, false), 'same');
});
test('nuvem mais nova vence', () => {
  assert.strictEqual(Cloud.decideSync(1000, 2000, true, true), 'download');
});
test('aparelho mais novo vence', () => {
  assert.strictEqual(Cloud.decideSync(2000, 1000, true, true), 'upload');
});
test('carimbos iguais: nada a fazer', () => {
  assert.strictEqual(Cloud.decideSync(1500, 1500, true, true), 'same');
});
test('hasData reconhece dívidas e lançamentos', () => {
  assert.strictEqual(Cloud.hasData({ debts: [{}], tx: [] }), true);
  assert.strictEqual(Cloud.hasData({ debts: [], tx: [{}] }), true);
  assert.strictEqual(Cloud.hasData({ debts: [], tx: [], esposa: { debts: [{}] } }), true);
  assert.strictEqual(Cloud.hasData({ debts: [], tx: [] }), false);
  assert.strictEqual(Cloud.hasData(null), false);
});
