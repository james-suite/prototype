#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'assets', 'db.json');
const calc = require(path.join(__dirname, '..', 'assets', 'calc.js'));
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const now = new Date(2026, 11, 25, 1, 0, 0); // 25/12/2026 01:00 (madrugada)

// 1. Saudação por período real do relógio
assert.strictEqual(calc.saudacao(new Date(2026, 11, 25, 1, 0), 'Arthur'), 'Boa madrugada, Arthur');
assert.strictEqual(calc.saudacao(new Date(2026, 11, 25, 8, 30), 'Arthur'), 'Bom dia, Arthur');
assert.strictEqual(calc.saudacao(new Date(2026, 11, 25, 14, 0), 'Arthur'), 'Boa tarde, Arthur');
assert.strictEqual(calc.saudacao(new Date(2026, 11, 25, 21, 0), 'Arthur'), 'Boa noite, Arthur');

// 2. Saldo total = soma das contas = receitas - despesas (quando saldo inicial é 0)
const fin = calc.resumoFinanceiro(db);
const somaContas = fin.contas.reduce((a, c) => a + c.saldoCents, 0);
assert.strictEqual(fin.saldoTotalCents, somaContas, 'saldoTotal deve igualar soma das contas');
assert.strictEqual(fin.saldoTotalCents, fin.receitasCents - fin.despesasCents, 'saldo deve igualar receitas - despesas');

// 3. Acertos: resumo = soma dos contatos, líquido = receber - pagar
const ac = calc.resumoAcertos(db, now);
const somaReceber = ac.contatos.filter(c => c.netCents >= 0).reduce((a, c) => a + c.netCents, 0);
const somaPagar = ac.contatos.filter(c => c.netCents < 0).reduce((a, c) => a + Math.abs(c.netCents), 0);
assert.strictEqual(ac.receberCents, somaReceber, 'receberCents deve igualar soma dos contatos positivos');
assert.strictEqual(ac.pagarCents, somaPagar, 'pagarCents deve igualar soma dos contatos negativos');
assert.strictEqual(ac.liquidoCents, ac.receberCents - ac.pagarCents, 'liquido deve igualar receber - pagar');
assert.strictEqual(ac.receberCents, 17483);
assert.strictEqual(ac.pagarCents, 2500);
assert.strictEqual(ac.liquidoCents, 14983);

// 4. Transação dividida com desconto rateado no centavo deriva acerto na mesma função
const dbComNova = JSON.parse(JSON.stringify(db));
dbComNova.transacoes.unshift({
  id: 'tx-teste',
  offsetDias: 0,
  desc: 'Compra dividida',
  contaId: 'c-beta',
  tagId: 't-mercado',
  tipo: 'despesa',
  descontoCents: 1000,
  itens: [
    { id: 'i-a', desc: 'Item A', qtd: 1, unitCents: 1000, participacoes: [{ pessoaId: 'u-arthur', pct: 100 }] },
    { id: 'i-b', desc: 'Item B', qtd: 1, unitCents: 1000, participacoes: [{ pessoaId: 'u-arthur', pct: 50 }, { pessoaId: 'p-beta', pct: 50 }] },
    { id: 'i-c', desc: 'Item C', qtd: 1, unitCents: 1000, participacoes: [{ pessoaId: 'p-beta', pct: 100 }] }
  ]
});
const txCalc = calc.calcularTransacao(dbComNova.transacoes[0]);
assert.strictEqual(txCalc.liquidoCents, 2000);
assert.strictEqual(txCalc.gastoArthurCents + txCalc.acertosPorPessoa['p-beta'], 2000);
const acDepois = calc.resumoAcertos(dbComNova, now);
assert.strictEqual(acDepois.receberCents, ac.receberCents + txCalc.acertosPorPessoa['p-beta']);

// 5. Vencimentos classificados pela data real e badges iguais às contagens reais
const venc = calc.classificarVencimentos(db, now);
assert.strictEqual(venc.atrasados.length, 1);
assert.strictEqual(venc.hoje.length, 0);
assert.strictEqual(venc.proximos.length, 1);

const b = calc.badges(db, now);
assert.strictEqual(b.transacoes, db.transacoes.length);
assert.strictEqual(b.acertos, ac.contatos.length);
assert.strictEqual(b.tarefasAbertas, calc.resumoTarefas(db).abertas);
assert.strictEqual(b.vencimentosHoje, venc.hoje.length);
assert.strictEqual(b.vencimentosAtrasados, venc.atrasados.length);

console.log('OK consistência db.json + calc.js:', {
  saldoTotalCents: fin.saldoTotalCents,
  receberCents: ac.receberCents,
  pagarCents: ac.pagarCents,
  liquidoCents: ac.liquidoCents,
  badges: b
});
