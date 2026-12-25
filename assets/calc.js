/* James 2.0 — Funções puras de derivação sobre db.json (browser + Node) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JamesCalc = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  function saudacao(now, nome) {
    var d = now instanceof Date ? now : new Date();
    var h = d.getHours();
    var periodo = h < 5 ? 'Boa madrugada' : (h < 12 ? 'Bom dia' : (h < 18 ? 'Boa tarde' : 'Boa noite'));
    return periodo + ', ' + (nome || 'Arthur');
  }

  function addDays(baseDate, offsetDias) {
    var d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    d.setDate(d.getDate() + (offsetDias || 0));
    return d;
  }

  function formatarDataBR(date) {
    var d = date instanceof Date ? date : new Date(date);
    return String(d.getDate()).padStart(2, '0') + '/' +
      String(d.getMonth() + 1).padStart(2, '0') + '/' +
      d.getFullYear();
  }

  function formatarDiaMesBR(date) {
    var d = date instanceof Date ? date : new Date(date);
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function formatarDataLongaBR(date) {
    var d = date instanceof Date ? date : new Date(date);
    var s = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function resolverData(registro, now) {
    var base = now instanceof Date ? now : new Date();
    if (registro && registro.dataBR) {
      var p = String(registro.dataBR).split('/');
      if (p.length === 3) return new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
    }
    if (registro && registro.dataISO) {
      var parts = String(registro.dataISO).split('-');
      if (parts.length === 3) return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    return addDays(base, (registro && typeof registro.offsetDias === 'number') ? registro.offsetDias : 0);
  }

  function formatBRL(cents) {
    return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format((cents || 0) / 100);
  }

  function calcularTransacao(tx) {
    var itens = Array.isArray(tx.itens) ? tx.itens : [];
    var brutos = itens.map(function (it) {
      return Math.max(0, Math.round((it.qtd || 1) * (it.unitCents || 0)));
    });
    var subtotalCents = brutos.reduce(function (a, b) { return a + b; }, 0);
    var descRaw = Math.max(0, Math.round(tx.descontoCents || 0));
    var descontoCents = Math.min(subtotalCents, descRaw);

    var aloc = brutos.map(function () { return 0; });
    if (subtotalCents > 0 && descontoCents > 0) {
      var soma = 0;
      var maxIdx = 0;
      for (var i = 0; i < brutos.length; i++) {
        if (brutos[i] > brutos[maxIdx]) maxIdx = i;
        aloc[i] = Math.round((brutos[i] * descontoCents) / subtotalCents);
        soma += aloc[i];
      }
      aloc[maxIdx] += (descontoCents - soma);
    }

    var gastoArthurCents = 0;
    var acertosPorPessoa = {};
    var detalhesItens = brutos.map(function (b, idx) {
      var liq = Math.max(0, b - aloc[idx]);
      var parts = (itens[idx] && Array.isArray(itens[idx].participacoes) && itens[idx].participacoes.length)
        ? itens[idx].participacoes
        : [{ pessoaId: 'u-arthur', pct: 100 }];
      var arthurPart = parts.find(function (p) { return p.pessoaId === 'u-arthur'; });
      var pctArthur = arthurPart ? arthurPart.pct : 0;
      var valArthur = pctArthur === 100 ? liq : (pctArthur === 0 ? 0 : Math.floor((liq * pctArthur) / 100));
      var restante = liq - valArthur;
      gastoArthurCents += valArthur;

      var outros = parts.filter(function (p) { return p.pessoaId !== 'u-arthur' && p.pct > 0; });
      if (restante > 0 && outros.length) {
        var outroId = outros[0].pessoaId;
        acertosPorPessoa[outroId] = (acertosPorPessoa[outroId] || 0) + restante;
      }
      return { brutoCents: b, descontoCents: aloc[idx], liquidoCents: liq, arthurCents: valArthur, outroCents: restante };
    });

    return {
      subtotalCents: subtotalCents,
      descontoCents: descontoCents,
      liquidoCents: Math.max(0, subtotalCents - descontoCents),
      gastoArthurCents: gastoArthurCents,
      acertosPorPessoa: acertosPorPessoa,
      detalhesItens: detalhesItens
    };
  }

  function saldosPorConta(db) {
    var mapa = {};
    (db.contas || []).forEach(function (c) {
      mapa[c.id] = { id: c.id, nome: c.nome, saldoCents: c.saldoInicialCents || 0 };
    });
    (db.transacoes || []).forEach(function (tx) {
      var calc = calcularTransacao(tx);
      var delta = tx.tipo === 'receita' ? calc.liquidoCents : -calc.liquidoCents;
      if (tx.contaId && mapa[tx.contaId]) {
        mapa[tx.contaId].saldoCents += delta;
      }
    });
    var lista = Object.keys(mapa).map(function (k) { return mapa[k]; });
    var saldoTotalCents = lista.reduce(function (acc, c) { return acc + c.saldoCents; }, 0);
    return { contas: lista, saldoTotalCents: saldoTotalCents };
  }

  function resumoFinanceiro(db) {
    var receitasCents = 0;
    var despesasCents = 0;
    (db.transacoes || []).forEach(function (tx) {
      var calc = calcularTransacao(tx);
      if (tx.tipo === 'receita') receitasCents += calc.liquidoCents;
      else if (tx.tipo === 'despesa') despesasCents += calc.liquidoCents;
    });
    var sc = saldosPorConta(db);
    return {
      receitasCents: receitasCents,
      despesasCents: despesasCents,
      saldoTotalCents: sc.saldoTotalCents,
      contas: sc.contas
    };
  }

  function acertosPorPessoa(db, now) {
    var pessoasMap = {};
    (db.pessoas || []).forEach(function (p) { pessoasMap[p.id] = p.nome; });
    var acc = {};
    function ensure(pessoaId) {
      if (!acc[pessoaId]) {
        acc[pessoaId] = {
          pessoaId: pessoaId,
          nome: pessoasMap[pessoaId] || pessoaId,
          netCents: 0,
          count: 0,
          lancamentos: []
        };
      }
      return acc[pessoaId];
    }

    (db.acertos_manuais || []).forEach(function (am) {
      var entry = ensure(am.pessoaId);
      var signed = am.direcao === 'pagar' ? -(am.valorCents || 0) : (am.valorCents || 0);
      entry.netCents += signed;
      entry.count += 1;
      entry.lancamentos.push({
        id: am.id,
        desc: am.desc,
        dataBR: formatarDataBR(resolverData(am, now)),
        signedCents: signed,
        origem: 'manual'
      });
    });

    (db.transacoes || []).forEach(function (tx) {
      var calc = calcularTransacao(tx);
      Object.keys(calc.acertosPorPessoa).forEach(function (pid) {
        var val = calc.acertosPorPessoa[pid];
        if (!val) return;
        var entry = ensure(pid);
        entry.netCents += val;
        entry.count += 1;
        entry.lancamentos.push({
          id: 'tx-' + tx.id,
          txId: tx.id,
          desc: tx.desc,
          dataBR: formatarDataBR(resolverData(tx, now)),
          signedCents: val,
          origem: 'transacao'
        });
      });
    });

    return Object.keys(acc).map(function (k) { return acc[k]; });
  }

  function resumoAcertos(db, now) {
    var contatos = acertosPorPessoa(db, now);
    var receberCents = 0;
    var pagarCents = 0;
    contatos.forEach(function (c) {
      if (c.netCents >= 0) receberCents += c.netCents;
      else pagarCents += Math.abs(c.netCents);
    });
    return {
      contatos: contatos,
      receberCents: receberCents,
      pagarCents: pagarCents,
      liquidoCents: receberCents - pagarCents
    };
  }

  function classificarVencimentos(db, now) {
    var base = now instanceof Date ? now : new Date();
    var hojeZero = new Date(base.getFullYear(), base.getMonth(), base.getDate()).getTime();
    var atrasados = [];
    var hoje = [];
    var proximos = [];
    var totalCents = 0;

    (db.vencimentos || []).forEach(function (v) {
      var dt = resolverData(v, base);
      var dtZero = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
      var status = dtZero < hojeZero ? 'atrasado' : (dtZero === hojeZero ? 'hoje' : 'proximo');
      var item = {
        id: v.id,
        titulo: v.titulo,
        valorCents: v.valorCents || 0,
        origem: v.origem || '',
        dataBR: formatarDataBR(dt),
        diaMesBR: formatarDiaMesBR(dt),
        status: status
      };
      totalCents += item.valorCents;
      if (status === 'atrasado') atrasados.push(item);
      else if (status === 'hoje') hoje.push(item);
      else proximos.push(item);
    });

    return { atrasados: atrasados, hoje: hoje, proximos: proximos, todos: atrasados.concat(hoje, proximos), totalCents: totalCents };
  }

  function resumoTarefas(db) {
    var tarefas = db.tarefas || [];
    var concluidas = tarefas.filter(function (t) { return !!t.concluida; }).length;
    return { abertas: tarefas.length - concluidas, concluidas: concluidas, total: tarefas.length };
  }

  function badges(db, now) {
    var venc = classificarVencimentos(db, now);
    var tar = resumoTarefas(db);
    var ac = resumoAcertos(db, now);
    return {
      transacoes: (db.transacoes || []).length,
      acertos: ac.contatos.length,
      tarefasAbertas: tar.abertas,
      vencimentosHoje: venc.hoje.length,
      vencimentosAtrasados: venc.atrasados.length
    };
  }

  return {
    saudacao: saudacao,
    formatarDataBR: formatarDataBR,
    formatarDiaMesBR: formatarDiaMesBR,
    formatarDataLongaBR: formatarDataLongaBR,
    resolverData: resolverData,
    formatBRL: formatBRL,
    calcularTransacao: calcularTransacao,
    saldosPorConta: saldosPorConta,
    resumoFinanceiro: resumoFinanceiro,
    acertosPorPessoa: acertosPorPessoa,
    resumoAcertos: resumoAcertos,
    classificarVencimentos: classificarVencimentos,
    resumoTarefas: resumoTarefas,
    badges: badges
  };
}));
