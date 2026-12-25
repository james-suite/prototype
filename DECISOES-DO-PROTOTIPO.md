# Decisões do Protótipo (propostas reversíveis)

Registro das escolhas feitas ao executar o pacote `james2-prototipo-2026-12-24`.
**Nenhuma linha aqui é decisão fechada do Arthur** — são propostas reversíveis para validar usabilidade no protótipo.

## 01 — Shell e navegação
- **Reuso do repositório `prototype/`:** o pacote caiu sobre o protótipo navegável já existente em `james-suite/prototype/` (com mascote oficial, tokens e páginas de todos os módulos), então evoluímos in-place em vez de duplicar outra pasta.
- **Scrollbar oculta em sidebars:** aplicada via `scrollbar-width: none` e `::-webkit-scrollbar { display: none }` em `#appSidebar`, `#appSidebarFull`, `#appSidebarRail`, `#moduleSubSidebar` e `[data-rail-wrap]`. Só `<main>` rola.
- **Medidas aplicadas:**
  - Raio externo/interno aninhado: card/grupo `12px`, padding `4px`, item/controle interno `8px` (`12 = 8 + 4`).
  - Agrupamento por espaço: label → campo `6px–8px`; entre blocos/grupos `24px–32px`.
  - Padding de botão: horizontal `2×` o vertical (ex.: `px-4 py-2`, `px-6 py-3`).
  - Transição de shell/sub-sidebar: `180ms–220ms` (`--duration-shell: 220ms`).
  - Loading sem resize (`.james-btn-loading`): `display: inline-grid` com label e spinner em `grid-area: 1 / 1`; inativo em `opacity: 0`.
- **Mobile:** bottom navbar padrão `Início / Chat / + / Agenda / Mais` com `+` e `Mais` fixos abrindo sheets.

## 02 — Nova Transação e Finanças
- **Rateio de desconto global proporcional:** distribuído por `round((item * desconto) / subtotal)` em centavos, com ajuste de resto (`±1` centavo) no item de maior valor para fechar exatamente no centavo.
- **Participações por item:** padrão `100% Arthur`; modos rápidos `Arthur (100%)`, `Dividir (50/50)`, `Outra pessoa (100%)`. Qualquer participação de outra pessoa deriva acerto a receber; item `100%` de outro não entra no gasto pessoal do Arthur.
- **Orçamentos por categoria e skeleton loading em Finanças:** incluídos na visão de Finanças (`financas/index.html`) com barras de progresso e botão de simulação de skeleton para testar o estado de carregamento.

## 03 — Chat, Hoje, erros e onboarding
- **Mascote vivo sem painel manual:** no Chat, o estado visual (repouso, ouvindo, pensando, falando) reage ao ciclo de envio/resposta sem botões manuais de estado.
- **Mascote oficial estável:** removido o gerador SVG inline do chat que quebrava o personagem em blocos nos estados `Pensando`/`Falando`; agora o chat usa diretamente os sprites oficiais em `assets/mascot/` (`mascote-crop.png` em repouso e os GIFs oficiais nos estados ativos). O estado *Ouvindo* segue aguardando aprovação visual final do Arthur.
- **Persistência única (`window.JamesStore`):** transações, acertos com nome de pessoa, contatos, tarefas de Hoje e histórico do chat persistem em `localStorage`. Botão **Restaurar dados de demonstração** fica em `sistema/configuracoes.html`.
- **404 na raiz:** criado `prototype/404.html` para GitHub Pages, com mascote oficial, código `404`, volta ao início e links para os outros 8 estados em `erros/`.
- **Onboarding:** reutilizado o fluxo existente em `onboarding/` (conta única, sem login/cadastro/convite; pular em tema, moeda e fuso).

## 04 — Docs (segurança, backup, WhatsApp, Push iOS, Calendário, WASM)
- Defaults publicados em `docs/docs/versions/2.0/content/` sempre marcados como **proposta aguardando validação do Arthur**, com justificativa curta e alternativa descartada nomeada.

## 05 — Morph máximo (reference/morph.md)
- **Motor compartilhado `window.JamesMorph`:** FLIP (`flipItems`), contador animado (`animateNumber`), curva `cubic-bezier(0.16, 1, 0.3, 1)` sem bounce, duração `300–420ms`, stagger `24ms` com teto `160ms`.
- **Medidas aplicadas:** raio externo `12px` / interno `8px` / padding `4px`; padding horizontal de botão `2×` o vertical; gaps `8px` (label→campo) vs `24–32px` (entre grupos).
- **Seed v2 (`james_proto_store_v2`):** todos os 4 contatos de Acertos (`Alpha 85,00 + Beta 80,00 + Gama 9,83 = 174,83` a receber; `Delta 25,00` a pagar; líquido `+149,83`) fecham no centavo entre Dashboard, Hoje e Acertos.
- **Reduced motion:** animações espaciais colapsam para troca instantânea ou opacidade, mantendo feedback legível.
