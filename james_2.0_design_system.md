---
name: "James (ERP Pessoal & Documentação)"
description: "Sistema de design quente e limpo para o ERP pessoal James 2.0, com tema claro suavizado, tema escuro em carvão neutro, contraste WCAG AA preservando #F58216, raio proporcional (4px–12px, sem pill) e shell flutuante leve sem backdrop-blur."
---

# Design System: James 2.0

## 1. Atmosfera e travas
- **Tema claro suavizado:** `#f8f8f6` fundo, `#f2f2ef` sidebar, `#ffffff` superfície, `#f1f1ee` rebaixo, `#e5e5e2` linha, `#d2d2cd` linha forte, `#f7efe7` acao-suave.
- **Tema escuro preservado:** `#1f1f1e` fundo, `#171716` sidebar, `#262624` superfície, `#2e2e2c` rebaixo, `#ecece8` tinta, `#31312f` linha, `#434340` linha forte.
- **Contraste WCAG AA preservando `#F58216`:** texto escuro sobre `#f58216` (`#1f1d1a` no claro / `#171716` no escuro, contraste ~7,7:1 AAA). Nunca texto branco sobre `#f58216`. Texto/links de destaque no claro: `#9d5300` (>5,5:1 AA).
- **Proibido `backdrop-blur` / `backdrop-filter`.**
- **Proibido gradientes roxo/azul, hex solto e emoji como ícone.**
- **Ícones sem Liquid Glass:** sprite oficial de rosto aberto do mascote em quadrado preto (`#171716`), com safe area em todos os tamanhos (`16px`, `32px`, `64px`, `128px`, `180px`, `192px`, `512px`).

## 2. Raio proporcional (piso 4px, teto 12px, nunca pill)
- `xs`: `4px` (badges pequenos, kbd, tags compactas)
- `sm`: `6px` (chips, selos, filtros, botões compactos)
- `DEFAULT`: `8px` (botões padrão, inputs, itens da sidebar)
- `md`: `10px` (bolhas de chat, sub-blocos)
- `lg` / `xl`: `12px` (cards, painéis, shell flutuante, modais)
- Circular (`rounded-full`) apenas onde a forma é significado: avatar circular, ponto de status e barra de progresso.

## 3. Tipografia
- Títulos: `Bricolage Grotesque` (600–700).
- Corpo: `Instrument Sans` (400–600).
- Mono / números tabulares: `JetBrains Mono` (`tabular-nums`).

## 4. Navegação e shell
- **Desktop:** shell flutuante leve (`m-2 rounded-lg border border-light-linha dark:border-dark-linha`) sem `backdrop-blur`. Sidebar limpa só com módulos no 1º nível: `Início`, `Chat`, `Finanças`, `Acertos`, `Contatos`, `Agenda`, `Produtos`, `Veículos`, `Casa`, `Patrimônio`, `Saúde`, `Mídia`, `Cozinha`, `Viagens`, `Links`, `Diário`, `Documentos`, `Lugares`. Rodapé: `Notificações`, `Auditoria`, `Configurações`, `Portabilidade` e perfil.
- **Sub-navegação em camadas:** abas horizontais dentro de cada módulo multi-tela (`Finanças` inclui `Assinaturas`; `Chat` alterna `Chat Central` e `Modo código`; `Patrimônio` conecta `Casa`; `Saúde` inclui `Medicamentos`).
- **Mobile:** bottom navbar personalizável nas configurações; padrão `Início`, `Chat`, `+`, `Agenda`, `Mais`, com `+` e `Mais` abrindo dropdown.

## 5. Briefing, erros, escopo e microcopy
- **Briefing matinal:** tela inicial + Push (07h00), sem WhatsApp.
- **Telas de erro:** tela cheia (16:9 e mobile) com cenário + sprite oficial do mascote, voz do James, saída útil e `prefers-reduced-motion`.
- **Pendências abertas:** driver técnico do WhatsApp (só interface + fila + rate-limit) e aprovação visual final do estado *Ouvindo* do mascote.
- **Microcopy:** pt-BR natural mantendo `thread`, `deploy`, `backup`, `token`, `prompt`.
- **Fora de escopo:** zero `space_id`, zero Open Finance/Pluggy, sem hábitos/freelas/estudos/pets/plantas/TTS/GitHub/Instagram/motor próprio de feriados.
