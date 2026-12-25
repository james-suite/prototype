/* James 2.0 — Runtime compartilhado do protótipo Stitch */
(function () {
  var THEME_KEY = 'james-proto-theme';
  var STITCH_THEME_KEY = 'james_tema';
  var SHELL_KEY = 'james_prev_shell';
  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Persiste tema claro/escuro entre todas as telas (compatível com james_tema do Stitch)
  function applySavedTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY) || localStorage.getItem(STITCH_THEME_KEY);
      if (saved === 'dark') {
        document.documentElement.classList.add('dark');
      } else if (saved === 'light') {
        document.documentElement.classList.remove('dark');
      }
    } catch (_) {}
  }

  function observeThemeChanges() {
    if (!window.MutationObserver) return;
    new MutationObserver(function () {
      try {
        var mode = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        localStorage.setItem(THEME_KEY, mode);
        localStorage.setItem(STITCH_THEME_KEY, mode);
      } catch (_) {}
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  // 2. Transição suave quando a sidebar muda entre tela cheia (256px) e rail+subsidebar (60px)
  function detectShellState() {
    var railWrap = document.querySelector('[data-rail-wrap]');
    var sub = document.getElementById('moduleSubSidebar');
    var full = document.getElementById('appSidebar') || document.querySelector('aside');
    var width = 0;
    if (railWrap && railWrap.offsetWidth) {
      width = railWrap.offsetWidth;
    } else if (full && full.offsetWidth) {
      width = full.offsetWidth;
    }
    return {
      mode: railWrap ? 'rail' : (full ? 'full' : 'none'),
      hasSub: !!(sub && sub.offsetWidth),
      width: Math.round(width),
    };
  }

  function runShellTransition() {
    var prev = null;
    try {
      var raw = sessionStorage.getItem(SHELL_KEY);
      prev = raw ? JSON.parse(raw) : null;
    } catch (_) {}

    var curr = detectShellState();

    // Salva o estado atual para a próxima navegação
    function saveCurrentShell() {
      try {
        sessionStorage.setItem(SHELL_KEY, JSON.stringify(detectShellState()));
      } catch (_) {}
    }
    window.addEventListener('pagehide', saveCurrentShell);
    document.addEventListener('click', function (ev) {
      var link = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (link && !link.getAttribute('href').startsWith('#')) {
        saveCurrentShell();
      }
    }, true);

    if (prefersReduced || !prev || prev.mode === 'none' || curr.mode === 'none') return;
    if (window.innerWidth < 1024) return;

    // Animação suave no <main> apenas quando navegamos de outra tela do protótipo
    var main = document.querySelector('main');
    if (main) {
      main.classList.add('james-main-enter');
      setTimeout(function () {
        main.classList.remove('james-main-enter');
      }, 240);
    }

    // Se mudou de full <-> rail ou apareceu sub-sidebar, faz morph explícito de largura + slide
    if (prev.mode !== curr.mode || prev.hasSub !== curr.hasSub) {
      var target = document.querySelector('[data-rail-wrap]') || document.getElementById('appSidebar') || document.querySelector('aside');
      var sub = document.getElementById('moduleSubSidebar');
      var root = document.documentElement;

      if (target && prev.width && Math.abs(prev.width - curr.width) > 12) {
        var finalWidth = target.style.width;
        target.style.width = prev.width + 'px';
        void target.offsetWidth;
        root.classList.add('james-shell-morphing');
        requestAnimationFrame(function () {
          target.style.width = curr.width + 'px';
        });
        setTimeout(function () {
          target.style.width = finalWidth;
          root.classList.remove('james-shell-morphing');
        }, 260);
      }

      if (sub && !prev.hasSub && curr.hasSub) {
        sub.style.opacity = '0';
        sub.style.transform = 'translateX(-12px)';
        void sub.offsetWidth;
        root.classList.add('james-shell-morphing');
        requestAnimationFrame(function () {
          sub.style.opacity = '1';
          sub.style.transform = 'translateX(0)';
        });
        setTimeout(function () {
          sub.style.opacity = '';
          sub.style.transform = '';
          root.classList.remove('james-shell-morphing');
        }, 260);
      }
    }
  }

  // 3. Transforma [role="radiogroup"] no radio-block sliding do James Laravel
  function isButtonActive(btn) {
    if (!btn) return false;
    if (btn.getAttribute('aria-checked') === 'true') return true;
    if (btn.getAttribute('aria-pressed') === 'true') return true;
    if (btn.dataset.active === 'true' || btn.dataset.selected === 'true') return true;
    var input = btn.querySelector && btn.querySelector('input[type="radio"]:checked');
    if (input) return true;
    var cls = btn.className || '';
    if (
      /bg-light-acao-suave|bg-light-superficie|bg-light-acao(?!\/)|bg-red-500\/10|bg-green-500\/10|bg-emerald-500\/10|bg-amber-500\/10|bg-light-erro-suave|bg-light-ok-suave|bg-light-alerta-suave|bg-light-info-suave/.test(cls) &&
      !/bg-light-rebaixo/.test(cls)
    ) {
      return true;
    }
    if (/border-light-acao(?!\/)|border-red-500|border-green-500|border-emerald-500|border-light-erro|border-light-ok/.test(cls)) {
      return true;
    }
    return false;
  }

  function syncGroupIndicator(group, animate) {
    var indicator = group.querySelector(':scope > .james-radio-indicator');
    var items = Array.prototype.slice.call(
      group.querySelectorAll(':scope > button, :scope > label')
    );
    if (!indicator || !items.length) return false;

    var selected = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].dataset.jamesActive === 'true') {
        selected = items[i];
        break;
      }
    }
    if (!selected) {
      for (var j = 0; j < items.length; j++) {
        if (isButtonActive(items[j])) {
          selected = items[j];
          break;
        }
      }
    }
    if (!selected) selected = items[0];

    if (!group.offsetWidth || !selected.offsetWidth || !selected.offsetHeight) {
      return false;
    }

    var prevTransition = indicator.style.transition;
    if (!animate) indicator.style.transition = 'none';

    indicator.style.width = selected.offsetWidth + 'px';
    indicator.style.height = selected.offsetHeight + 'px';
    indicator.style.transform =
      'translate(' + (selected.offsetLeft - 4) + 'px, ' + (selected.offsetTop - 4) + 'px)';
    indicator.style.visibility = 'visible';

    if (!animate) {
      void indicator.offsetWidth;
      indicator.style.transition = prevTransition;
    }

    items.forEach(function (el) {
      var active = el === selected;
      el.setAttribute('aria-checked', active ? 'true' : 'false');
      el.dataset.jamesActive = active ? 'true' : 'false';
    });

    return true;
  }

  function upgradeRadioGroup(group) {
    if (group.dataset.jamesRadioInit === '1') return;
    var items = Array.prototype.slice.call(
      group.querySelectorAll(':scope > button, :scope > label')
    );
    if (items.length < 2) return;

    group.dataset.jamesRadioInit = '1';
    group.classList.add('james-radio-group');

    var indicator = document.createElement('span');
    indicator.className = 'james-radio-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.style.visibility = 'hidden';
    group.insertBefore(indicator, group.firstChild);

    var initial = null;
    for (var i = 0; i < items.length; i++) {
      if (isButtonActive(items[i])) {
        initial = items[i];
        break;
      }
    }
    if (!initial) initial = items[0];
    items.forEach(function (el) {
      el.dataset.jamesActive = el === initial ? 'true' : 'false';
      el.setAttribute('role', el.tagName === 'BUTTON' ? 'radio' : el.getAttribute('role') || 'radio');
      el.setAttribute('aria-checked', el === initial ? 'true' : 'false');
    });

    group.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('button, label') : null;
      if (!target || target.parentElement !== group) return;
      items.forEach(function (el) {
        el.dataset.jamesActive = el === target ? 'true' : 'false';
      });
      syncGroupIndicator(group, true);
    });

    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        syncGroupIndicator(group, false);
      }).observe(group);
    }

    requestAnimationFrame(function () {
      if (!syncGroupIndicator(group, false)) {
        setTimeout(function () {
          syncGroupIndicator(group, false);
        }, 80);
      }
    });
  }

  function initAllRadioGroups() {
    var groups = document.querySelectorAll('[role="radiogroup"]');
    for (var i = 0; i < groups.length; i++) {
      upgradeRadioGroup(groups[i]);
    }
  }

  // 4. Input de moeda estilo James 1 (centavos deslizantes, sem precisar digitar vírgula)
  var MONEY_IDS = [
    'ac-valor', 'cas-custo', 'vd-valor', 'pat-aquisicao', 'pat-atual',
    'vc-valor-pago', 'ass-valor', 'inv-preco', 'rec-val', 'tx-valor',
    'crt-limite', 'prd-preco', 'vig-valor'
  ];

  function formatBRLFromCents(cents) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format((cents || 0) / 100);
  }

  function initMoneyInputs() {
    MONEY_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.dataset.jamesMoneyInit === '1') return;
      el.dataset.jamesMoneyInit = '1';
      el.setAttribute('inputmode', 'numeric');

      // Converte valor inicial existente (ex: "14.500,00" ou "180,00") para BRL formatado
      var initialRaw = String(el.value || '').trim();
      if (initialRaw) {
        var digits = initialRaw.replace(/\D/g, '');
        if (digits) {
          el.value = formatBRLFromCents(parseInt(digits, 10));
        }
      }

      el.addEventListener('input', function () {
        var digits = String(el.value || '').replace(/\D/g, '');
        if (!digits) {
          el.value = '';
          return;
        }
        el.value = formatBRLFromCents(parseInt(digits, 10));
      });
    });
  }

  // 5. Prefetch instantâneo em hover/focus/touch para navegação quase imediata (HTTP/HTTPS)
  function initPrefetch() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    var prefetched = new Set();
    function prefetch(href) {
      if (!href || prefetched.has(href)) return;
      prefetched.add(href);
      var link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = href;
      document.head.appendChild(link);
    }
    function handle(ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      var raw = a.getAttribute('href');
      if (!raw || raw.startsWith('#') || raw.startsWith('http') || raw.startsWith('mailto:')) return;
      if (a.origin !== location.origin) return;
      prefetch(a.href);
    }
    document.addEventListener('pointerover', handle, { passive: true });
    document.addEventListener('focusin', handle, { passive: true });
    document.addEventListener('touchstart', handle, { passive: true });
  }

  // 6. Bottom navbar responsiva automática em telas < 1024px (sem pasta mobile/)
  function initMobileBottomNav() {
    var path = location.pathname || '';
    if (/\/(onboarding|erros)\//.test(path) || /\/telas\.html$/.test(path)) return;
    if (document.querySelector('.james-mobile-nav')) return;

    var script = document.querySelector('script[src*="james-proto.js"]');
    var root = script ? script.getAttribute('src').replace(/assets\/james-proto\.js.*$/, '') : '';
    var normPath = path.replace(/\\/g, '/');

    function isActive(target) {
      if (target === 'index.html') {
        return normPath.endsWith('/prototype/') || normPath.endsWith('/prototype/index.html') || /\/index\.html$/.test(normPath) && !/\/(hoje|financas|acertos|agenda|chat)\//.test(normPath);
      }
      return normPath.indexOf('/' + target.replace(/index\.html$/, '')) !== -1;
    }

    var nav = document.createElement('nav');
    nav.className = 'james-mobile-nav';
    nav.setAttribute('aria-label', 'Navegação inferior mobile');
    nav.innerHTML =
      '<a href="' + root + 'index.html"' + (isActive('index.html') ? ' aria-current="page"' : '') + '>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>' +
        '<span>Início</span>' +
      '</a>' +
      '<a href="' + root + 'chat/index.html"' + (isActive('chat/index.html') ? ' aria-current="page"' : '') + '>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
        '<span>Chat</span>' +
      '</a>' +
      '<button type="button" id="jamesMobileCreateBtn" aria-label="Criar novo" aria-expanded="false">' +
        '<span class="james-mobile-fab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>' +
      '</button>' +
      '<a href="' + root + 'agenda/index.html"' + (isActive('agenda/index.html') ? ' aria-current="page"' : '') + '>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
        '<span>Agenda</span>' +
      '</a>' +
      '<button type="button" id="jamesMobileMoreBtn" aria-label="Mais módulos" aria-expanded="false">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
        '<span>Mais</span>' +
      '</button>';

    var backdrop = document.createElement('div');
    backdrop.className = 'james-mobile-sheet-backdrop';

    var createSheet = document.createElement('div');
    createSheet.className = 'james-mobile-sheet';
    createSheet.setAttribute('role', 'dialog');
    createSheet.setAttribute('aria-label', 'Criar novo');
    createSheet.innerHTML =
      '<div class="james-mobile-sheet-handle" aria-hidden="true"></div>' +
      '<div class="james-mobile-sheet-head"><h3>Criar novo</h3><button type="button" class="james-mobile-sheet-close" data-close-sheet="1">Fechar</button></div>' +
      '<div class="james-mobile-sheet-grid">' +
        '<a href="' + root + 'financas/nova-transacao.html">Transação</a>' +
        '<a href="' + root + 'acertos/novo.html">Acerto</a>' +
        '<a href="' + root + 'agenda/nova-tarefa.html">Tarefa</a>' +
        '<a href="' + root + 'agenda/novo-compromisso.html">Compromisso</a>' +
        '<a href="' + root + 'registros/nova-entrada.html">Entrada no Diário</a>' +
        '<a href="' + root + 'registros/enviar-documento.html">Documento</a>' +
        '<a href="' + root + 'bens/casa-novo-item.html">Item de Casa</a>' +
        '<a href="' + root + 'rotina/nova-receita.html">Receita</a>' +
      '</div>';

    var moreSheet = document.createElement('div');
    moreSheet.className = 'james-mobile-sheet';
    moreSheet.setAttribute('role', 'dialog');
    moreSheet.setAttribute('aria-label', 'Mais módulos');
    moreSheet.innerHTML =
      '<div class="james-mobile-sheet-handle" aria-hidden="true"></div>' +
      '<div class="james-mobile-sheet-head"><h3>Módulos</h3><button type="button" class="james-mobile-sheet-close" data-close-sheet="1">Fechar</button></div>' +
      '<div class="james-mobile-sheet-grid">' +
        '<a href="' + root + 'hoje/index.html">Hoje</a>' +
        '<a href="' + root + 'financas/index.html">Finanças</a>' +
        '<a href="' + root + 'financas/assinaturas.html">Assinaturas</a>' +
        '<a href="' + root + 'acertos/index.html">Acertos</a>' +
        '<a href="' + root + 'registros/contatos.html">Contatos</a>' +
        '<a href="' + root + 'registros/produtos.html">Produtos</a>' +
        '<a href="' + root + 'bens/veiculos.html">Veículos</a>' +
        '<a href="' + root + 'bens/casa.html">Casa</a>' +
        '<a href="' + root + 'bens/patrimonio.html">Patrimônio</a>' +
        '<a href="' + root + 'bens/saude.html">Saúde</a>' +
        '<a href="' + root + 'rotina/midia.html">Mídia</a>' +
        '<a href="' + root + 'rotina/cozinha.html">Cozinha</a>' +
        '<a href="' + root + 'rotina/viagens.html">Viagens</a>' +
        '<a href="' + root + 'rotina/links.html">Links</a>' +
        '<a href="' + root + 'registros/diario.html">Diário</a>' +
        '<a href="' + root + 'registros/documentos.html">Documentos</a>' +
        '<a href="' + root + 'registros/lugares.html">Lugares</a>' +
        '<a href="' + root + 'sistema/notificacoes.html">Notificações</a>' +
        '<a href="' + root + 'sistema/auditoria.html">Auditoria</a>' +
        '<a href="' + root + 'sistema/configuracoes.html">Configurações</a>' +
        '<a href="' + root + 'sistema/portabilidade.html">Portabilidade</a>' +
        '<a href="' + root + 'telas.html">Todas as telas</a>' +
      '</div>';

    document.body.classList.add('has-james-mobile-nav');
    document.body.appendChild(backdrop);
    document.body.appendChild(createSheet);
    document.body.appendChild(moreSheet);
    document.body.appendChild(nav);

    var createBtn = document.getElementById('jamesMobileCreateBtn');
    var moreBtn = document.getElementById('jamesMobileMoreBtn');

    function closeAll() {
      backdrop.classList.remove('open');
      createSheet.classList.remove('open');
      moreSheet.classList.remove('open');
      createBtn.setAttribute('aria-expanded', 'false');
      moreBtn.setAttribute('aria-expanded', 'false');
    }

    createBtn.addEventListener('click', function () {
      var willOpen = !createSheet.classList.contains('open');
      closeAll();
      if (willOpen) {
        backdrop.classList.add('open');
        createSheet.classList.add('open');
        createBtn.setAttribute('aria-expanded', 'true');
      }
    });

    moreBtn.addEventListener('click', function () {
      var willOpen = !moreSheet.classList.contains('open');
      closeAll();
      if (willOpen) {
        backdrop.classList.add('open');
        moreSheet.classList.add('open');
        moreBtn.setAttribute('aria-expanded', 'true');
      }
    });

    backdrop.addEventListener('click', closeAll);
    createSheet.querySelector('[data-close-sheet]').addEventListener('click', closeAll);
    moreSheet.querySelector('[data-close-sheet]').addEventListener('click', closeAll);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closeAll();
    });
  }

  // 7. Atalho global Alt+H abre o catálogo de telas (telas.html)
  function bindShortcuts() {
    document.addEventListener('keydown', function (ev) {
      if (ev.altKey && (ev.key === 'h' || ev.key === 'H')) {
        ev.preventDefault();
        if (location.pathname.indexOf('/telas.html') !== -1) return;
        var s = document.querySelector('script[src*="james-proto.js"]');
        var base = s ? s.getAttribute('src').replace(/assets\/james-proto\.js.*$/, '') : '';
        location.href = base + 'telas.html';
      }
    });
  }

  // 8. Fonte única de dados fake + persistência localStorage (window.JamesStore)
  var STORE_KEY = 'james_proto_store_v2';
  function getTodayBR() {
    var d = new Date();
    return String(d.getDate()).padStart(2, '0') + '/' +
      String(d.getMonth() + 1).padStart(2, '0') + '/' +
      d.getFullYear();
  }
  function getGreetingBR() {
    var h = new Date().getHours();
    var saud = h < 12 ? 'Bom dia' : (h < 18 ? 'Boa tarde' : 'Boa noite');
    return saud + ', Arthur';
  }
  function getFullDateBR() {
    var now = new Date();
    var str = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
  function defaultSeed() {
    var today = getTodayBR();
    return {
      user: { name: 'Arthur', email: 'arthur@james.local' },
      contacts: ['Contato Alpha', 'Contato Beta', 'Contato Gama', 'Contato Delta'],
      transactions: [
        { id: 'seed-1', date: today, desc: 'Supermercado Central', note: '2 itens · compra mensal', account: 'Conta Alpha · Cartão', tag: 'Mercado', tagType: 'neutral', amountCents: -24580, tipo: 'despesa' },
        { id: 'seed-2', date: '18/12/2026', desc: 'Reembolso almoço', note: 'Acerto recebido de Contato Beta', account: 'Banco Beta Principal', tag: 'Acertos', tagType: 'ok', amountCents: 12000, tipo: 'receita' },
        { id: 'seed-3', date: '01/12/2026', desc: 'Salário Mensal', note: 'Recorrência mensal confirmada', account: 'Banco Beta Principal', tag: 'Renda fixa', tagType: 'ok', amountCents: 485000, tipo: 'receita' },
        { id: 'seed-4', date: '01/12/2026', desc: 'Farmácia Exemplo', note: 'Parcela 1/2 · Fatura dez', account: 'Conta Alpha · Cartão', tag: 'Saúde', tagType: 'neutral', amountCents: -9450, tipo: 'despesa' }
      ],
      settlements: [
        { id: 'set-1', contact: 'Contato Alpha', desc: 'Jantar compartilhado + mercado', date: '15/12/2026', amountCents: 8500, direction: 'receber' },
        { id: 'set-2', contact: 'Contato Beta', desc: 'Assinatura anual dividida', date: '12/12/2026', amountCents: 8000, direction: 'receber' },
        { id: 'set-3', contact: 'Contato Gama', desc: 'Rateio frete farmácia', date: '11/12/2026', amountCents: 983, direction: 'receber' },
        { id: 'set-4', contact: 'Contato Delta', desc: 'Estacionamento centro', date: '10/12/2026', amountCents: 2500, direction: 'pagar' }
      ],
      tasks: [
        { key: 'rev-50k', label: 'Agendar revisão de 50.000 km do Veículo' },
        { key: 'cert-cart', label: 'Anexar certidão atualizada no Procedimento Cartório' },
        { key: 'backup-sem', label: 'Exportar backup semanal criptografado' }
      ],
      tasksDone: {},
      chatMessages: []
    };
  }
  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.transactions)) return parsed;
      }
    } catch (_) {}
    var seed = defaultSeed();
    saveStore(seed);
    return seed;
  }
  function saveStore(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  window.JamesStore = {
    todayBR: getTodayBR,
    greetingBR: getGreetingBR,
    fullDateBR: getFullDateBR,
    get: loadStore,
    save: saveStore,
    addContact: function (name) {
      var clean = String(name || '').trim();
      if (!clean) return null;
      var st = loadStore();
      if (st.contacts.indexOf(clean) === -1) {
        st.contacts.push(clean);
        saveStore(st);
      }
      return clean;
    },
    addTransaction: function (tx) {
      var st = loadStore();
      st.transactions.unshift(tx);
      saveStore(st);
      return tx;
    },
    removeTransaction: function (id) {
      var st = loadStore();
      st.transactions = st.transactions.filter(function (t) { return t.id !== id; });
      st.settlements = st.settlements.filter(function (s) { return s.txId !== id; });
      saveStore(st);
    },
    addSettlement: function (s) {
      var st = loadStore();
      st.settlements.unshift(s);
      saveStore(st);
      return s;
    },
    toggleTask: function (key, done) {
      var st = loadStore();
      st.tasksDone = st.tasksDone || {};
      st.tasksDone[key] = !!done;
      saveStore(st);
    },
    openTasksCount: function () {
      var st = loadStore();
      var tasks = st.tasks || [];
      var done = st.tasksDone || {};
      return tasks.filter(function (t) { return !done[t.key]; }).length;
    },
    financeTotals: function () {
      var st = loadStore();
      var rec = 0, desp = 0;
      st.transactions.forEach(function (t) {
        if (t.amountCents >= 0) rec += t.amountCents;
        else desp += Math.abs(t.amountCents);
      });
      return { receitasCents: rec, despesasCents: desp, saldoCents: rec - desp };
    },
    saveChatMessages: function (msgs) {
      var st = loadStore();
      st.chatMessages = msgs || [];
      saveStore(st);
    },
    resetDemo: function () {
      try { localStorage.removeItem(STORE_KEY); } catch (_) {}
      var seed = defaultSeed();
      saveStore(seed);
      return seed;
    },
    formatBRL: function (cents) {
      return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format((cents || 0) / 100);
    },
    settlementByContact: function () {
      var st = loadStore();
      var map = {};
      st.settlements.forEach(function (s) {
        var name = s.contact || 'Outro';
        if (!map[name]) map[name] = { contact: name, netCents: 0, count: 0, items: [] };
        map[name].netCents += (s.direction === 'pagar' ? -(s.amountCents || 0) : (s.amountCents || 0));
        map[name].count += 1;
        map[name].items.push(s);
      });
      return Object.keys(map).map(function (k) { return map[k]; });
    },
    settlementTotals: function () {
      var byContact = this.settlementByContact();
      var receber = 0, pagar = 0;
      byContact.forEach(function (c) {
        if (c.netCents >= 0) receber += c.netCents;
        else pagar += Math.abs(c.netCents);
      });
      return { receberCents: receber, pagarCents: pagar, liquidoCents: receber - pagar };
    }
  };

  // 8b. Motor compartilhado de Morph (FLIP + números animados + reduced-motion)
  window.JamesMorph = {
    EASE: 'cubic-bezier(0.16, 1, 0.3, 1)',
    prefersReduced: function () {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    },
    animateNumber: function (el, targetVal, renderFn, duration) {
      if (!el) return;
      var fromVal = parseFloat(el.dataset.morphNum);
      el.dataset.morphNum = String(targetVal);
      if (isNaN(fromVal) || fromVal === targetVal || this.prefersReduced()) {
        el.textContent = renderFn(targetVal);
        return;
      }
      var start = performance.now();
      var dur = duration || 420;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = renderFn(Math.round(fromVal + (targetVal - fromVal) * eased));
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    },
    flipItems: function (selector, mutateFn, opts) {
      opts = opts || {};
      function getKey(el) {
        return el.getAttribute('data-flip-key') || el.getAttribute('data-tx-id') || el.id || el;
      }
      var container = opts.container || null;
      var firstH = container ? container.getBoundingClientRect().height : 0;
      var els = Array.prototype.slice.call(document.querySelectorAll(selector));
      var first = new Map();
      if (!this.prefersReduced()) {
        els.forEach(function (el) { first.set(getKey(el), el.getBoundingClientRect()); });
      }
      mutateFn();
      if (this.prefersReduced()) return;

      if (container && container.animate) {
        var lastH = container.getBoundingClientRect().height;
        if (Math.abs(firstH - lastH) > 2) {
          container.animate([
            { height: firstH + 'px', overflow: 'hidden' },
            { height: lastH + 'px', overflow: 'hidden' }
          ], { duration: opts.duration || 380, easing: window.JamesMorph.EASE });
        }
      }

      var delayStep = opts.stagger || 22;
      var maxDelay = opts.maxDelay || 160;
      var i = 0;
      Array.prototype.slice.call(document.querySelectorAll(selector)).forEach(function (el) {
        if (el.offsetParent === null || !el.animate) return;
        var f = first.get(getKey(el));
        var delay = Math.min(maxDelay, i * delayStep);
        if (!f) {
          i++;
          el.animate([
            { opacity: 0, transform: 'translateY(8px) scale(0.985)' },
            { opacity: 1, transform: 'translateY(0) scale(1)' }
          ], { duration: opts.duration || 360, delay: delay, easing: window.JamesMorph.EASE, fill: 'backwards' });
          return;
        }
        var l = el.getBoundingClientRect();
        var dx = f.left - l.left;
        var dy = f.top - l.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        i++;
        el.animate([
          { transform: 'translate(' + dx + 'px, ' + dy + 'px)' },
          { transform: 'translate(0, 0)' }
        ], { duration: opts.duration || 380, delay: delay, easing: window.JamesMorph.EASE, fill: 'backwards' });
      });
    }
  };

  // 9. Normaliza nome do usuário ("Usuário Local" -> "Arthur") e grupos colapsados fora do Tab
  function applyGlobalIdentityAndA11y() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.indexOf('Usuário Local') !== -1) {
        node.nodeValue = node.nodeValue.replace(/Usuário Local/g, 'Arthur');
      }
      if (node.nodeValue && node.nodeValue.trim() === 'UL') {
        node.nodeValue = node.nodeValue.replace('UL', 'AR');
      }
      if (node.nodeValue && node.nodeValue.trim() === '148' && window.JamesStore) {
        var len = window.JamesStore.get().transactions.length;
        node.nodeValue = node.nodeValue.replace('148', String(len));
      }
    }
    var groups = document.querySelectorAll('[data-nav-group]');
    function syncGroupFocus(g) {
      var collapsed = g.getAttribute('data-collapsed') === 'true';
      var itemsWrap = g.querySelector('.nav-group-items');
      if (!itemsWrap) return;
      if (collapsed) {
        itemsWrap.setAttribute('inert', '');
        itemsWrap.setAttribute('aria-hidden', 'true');
      } else {
        itemsWrap.removeAttribute('inert');
        itemsWrap.removeAttribute('aria-hidden');
      }
    }
    groups.forEach(function (g) {
      syncGroupFocus(g);
      new MutationObserver(function () { syncGroupFocus(g); }).observe(g, {
        attributes: true,
        attributeFilter: ['data-collapsed']
      });
    });
  }

  // 10. Busca global (Ctrl+K): navegação por teclado, Enter, Esc e empty state
  function initCmdPaletteEnhancements() {
    var palette = document.getElementById('cmdPalette');
    var input = document.getElementById('cmdInput');
    var list = document.getElementById('cmdList');
    if (!palette || !input || !list || palette.dataset.jamesCmdInit === '1') return;
    palette.dataset.jamesCmdInit = '1';

    var script = document.querySelector('script[src*="james-proto.js"]');
    var root = script ? script.getAttribute('src').replace(/assets\/james-proto\.js.*$/, '') : '';
    var extras = [
      { label: 'Nova Transação', hint: 'Ação rápida', href: root + 'financas/nova-transacao.html' },
      { label: 'Hoje — Feed do Dia', hint: 'Ação rápida', href: root + 'hoje/index.html' },
      { label: 'Revisão guiada', hint: 'Hoje', href: root + 'hoje/revisao-guiada.html' },
      { label: 'Onboarding (Passo 1)', hint: 'Estados', href: root + 'onboarding/01-boas-vindas.html' },
      { label: 'Erro 404 (Página não encontrada)', hint: 'Erros', href: root + 'erros/404.html' },
      { label: 'Erro Offline', hint: 'Erros', href: root + 'erros/offline.html' },
      { label: 'Todas as telas (Catálogo)', hint: 'Sistema', href: root + 'telas.html' }
    ];
    extras.forEach(function (ex) {
      var exists = Array.prototype.some.call(list.querySelectorAll('a[href]'), function (a) {
        return a.textContent.trim().toLowerCase() === ex.label.toLowerCase();
      });
      if (!exists) {
        var a = document.createElement('a');
        a.href = ex.href;
        a.className = 'cmd-item flex items-center justify-between px-3 py-2 rounded hover:bg-light-rebaixo dark:hover:bg-dark-rebaixo text-body-md text-light-tinta dark:text-dark-tinta';
        a.innerHTML = '<span>' + ex.label + '</span><span class="font-mono text-mono-xs text-light-tinta-3 dark:text-dark-tinta-3">' + ex.hint + '</span>';
        list.appendChild(a);
      }
    });

    var empty = document.createElement('div');
    empty.id = 'cmdEmptyState';
    empty.className = 'hidden px-3 py-5 text-center text-body-md text-light-tinta-3 dark:text-dark-tinta-3';
    list.appendChild(empty);

    var activeIdx = -1;
    function visibleItems() {
      return Array.prototype.filter.call(list.querySelectorAll('.cmd-item'), function (el) {
        return !el.classList.contains('hidden') && el.style.display !== 'none';
      });
    }
    function setActive(idx) {
      var items = visibleItems();
      items.forEach(function (el) {
        el.classList.remove('bg-light-acao-suave', 'dark:bg-dark-acao-suave', 'ring-1', 'ring-light-acao/40');
      });
      if (!items.length) { activeIdx = -1; return; }
      activeIdx = (idx + items.length) % items.length;
      var cur = items[activeIdx];
      cur.classList.add('bg-light-acao-suave', 'dark:bg-dark-acao-suave', 'ring-1', 'ring-light-acao/40');
      cur.scrollIntoView({ block: 'nearest' });
    }
    function updateFilterState() {
      var q = (input.value || '').trim().toLowerCase();
      var items = Array.prototype.slice.call(list.querySelectorAll('.cmd-item'));
      var shown = 0;
      items.forEach(function (el) {
        var match = !q || el.textContent.toLowerCase().indexOf(q) !== -1;
        el.classList.toggle('hidden', !match);
        el.style.display = match ? '' : 'none';
        if (match) shown++;
      });
      if (shown === 0) {
        empty.innerHTML = 'Nada encontrado para <strong class="text-light-tinta dark:text-dark-tinta">"' +
          q.replace(/</g, '&lt;') + '"</strong>.<div class="mt-2 text-mono-xs">Tente: Nova Transação, Hoje, Acertos, Erro 404</div>';
        empty.classList.remove('hidden');
        activeIdx = -1;
      } else {
        empty.classList.add('hidden');
        setActive(0);
      }
    }

    input.addEventListener('input', updateFilterState);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setActive(activeIdx + 1);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        setActive(activeIdx - 1);
      } else if (ev.key === 'Enter') {
        var items = visibleItems();
        if (items.length && activeIdx >= 0 && items[activeIdx]) {
          ev.preventDefault();
          items[activeIdx].click();
        }
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        palette.classList.add('hidden');
      }
    });
    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        setTimeout(updateFilterState, 20);
      }
    });
  }

  applySavedTheme();

  function boot() {
    observeThemeChanges();
    runShellTransition();
    initAllRadioGroups();
    initMoneyInputs();
    initPrefetch();
    initMobileBottomNav();
    bindShortcuts();
    applyGlobalIdentityAndA11y();
    initCmdPaletteEnhancements();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.addEventListener('load', function () {
    var groups = document.querySelectorAll('.james-radio-group');
    for (var i = 0; i < groups.length; i++) {
      syncGroupIndicator(groups[i], false);
    }
  });
})();
