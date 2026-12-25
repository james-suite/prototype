/* James 2.0 — API única de leitura/escrita sobre assets/db.json + localStorage */
(function (root) {
  var USER_STATE_KEY = 'james_proto_user_state_v3';
  var listeners = [];
  var baseDb = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadUserState() {
    try {
      var raw = localStorage.getItem(USER_STATE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      pessoasExtras: [],
      transacoesExtras: [],
      transacoesRemovidas: [],
      tarefasConcluidas: {},
      chatMensagens: []
    };
  }

  function saveUserState(st) {
    try { localStorage.setItem(USER_STATE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function notify() {
    var db = getMerged();
    listeners.forEach(function (fn) {
      try { fn(db); } catch (_) {}
    });
  }

  function resolveDbJsonUrl() {
    var s = document.querySelector('script[src*="james-proto.js"], script[src*="db.js"]');
    var base = s ? s.getAttribute('src').replace(/assets\/(james-proto|db)\.js.*$/, '') : '';
    return base + 'assets/db.json';
  }

  // Carrega db.json de forma síncrona na inicialização para evitar flicker de dados falsos.
  function loadBaseSync() {
    if (baseDb) return baseDb;
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', resolveDbJsonUrl(), false);
      xhr.send(null);
      if ((xhr.status >= 200 && xhr.status < 300) || (xhr.status === 0 && xhr.responseText)) {
        baseDb = JSON.parse(xhr.responseText);
        return baseDb;
      }
    } catch (_) {}
    baseDb = {
      usuario: { id: 'u-arthur', nome: 'Arthur', email: 'arthur@james.local', iniciais: 'AR' },
      pessoas: [], contas: [], cartoes: [], tags: [],
      transacoes: [], acertos_manuais: [], tarefas: [], compromissos: [], assinaturas: [], vencimentos: []
    };
    return baseDb;
  }

  function getMerged() {
    var db = clone(loadBaseSync());
    var u = loadUserState();

    (u.pessoasExtras || []).forEach(function (p) {
      if (!db.pessoas.some(function (x) { return x.id === p.id || x.nome.toLowerCase() === p.nome.toLowerCase(); })) {
        db.pessoas.push(p);
      }
    });

    var removidas = u.transacoesRemovidas || [];
    db.transacoes = (u.transacoesExtras || []).concat(db.transacoes).filter(function (tx) {
      return removidas.indexOf(tx.id) === -1;
    });

    var doneMap = u.tarefasConcluidas || {};
    db.tarefas = db.tarefas.map(function (t) {
      if (Object.prototype.hasOwnProperty.call(doneMap, t.id)) {
        t.concluida = !!doneMap[t.id];
      }
      return t;
    });

    db.chatMensagens = u.chatMensagens || [];
    return db;
  }

  root.JamesDB = {
    get: getMerged,
    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
    },
    addPessoa: function (nome) {
      var clean = String(nome || '').trim();
      if (!clean) return null;
      var db = getMerged();
      var existing = db.pessoas.find(function (p) { return p.nome.toLowerCase() === clean.toLowerCase(); });
      if (existing) return existing;
      var novo = { id: 'p-' + Date.now(), nome: clean };
      var u = loadUserState();
      u.pessoasExtras = u.pessoasExtras || [];
      u.pessoasExtras.push(novo);
      saveUserState(u);
      notify();
      return novo;
    },
    addTransacao: function (tx) {
      var u = loadUserState();
      u.transacoesExtras = u.transacoesExtras || [];
      u.transacoesExtras.unshift(tx);
      saveUserState(u);
      notify();
      return tx;
    },
    removeTransacao: function (id) {
      var u = loadUserState();
      u.transacoesExtras = (u.transacoesExtras || []).filter(function (t) { return t.id !== id; });
      u.transacoesRemovidas = u.transacoesRemovidas || [];
      if (u.transacoesRemovidas.indexOf(id) === -1) u.transacoesRemovidas.push(id);
      saveUserState(u);
      notify();
    },
    toggleTarefa: function (id, concluida) {
      var u = loadUserState();
      u.tarefasConcluidas = u.tarefasConcluidas || {};
      u.tarefasConcluidas[id] = !!concluida;
      saveUserState(u);
      notify();
    },
    saveChat: function (msgs) {
      var u = loadUserState();
      u.chatMensagens = Array.isArray(msgs) ? msgs : [];
      saveUserState(u);
      notify();
    },
    resetDemo: function () {
      try { localStorage.removeItem(USER_STATE_KEY); } catch (_) {}
      notify();
      return getMerged();
    }
  };
}(typeof self !== 'undefined' ? self : this));
