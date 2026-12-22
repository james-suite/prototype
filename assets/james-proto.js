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

  // 5. Atalho global Alt+H abre o catálogo de telas (telas.html)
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

  applySavedTheme();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      observeThemeChanges();
      runShellTransition();
      initAllRadioGroups();
      initMoneyInputs();
      initPrefetch();
      bindShortcuts();
    });
  } else {
    observeThemeChanges();
    runShellTransition();
    initAllRadioGroups();
    initMoneyInputs();
    initPrefetch();
    bindShortcuts();
  }

  window.addEventListener('load', function () {
    var groups = document.querySelectorAll('.james-radio-group');
    for (var i = 0; i < groups.length; i++) {
      syncGroupIndicator(groups[i], false);
    }
  });
})();
