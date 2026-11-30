# 10 · Interface e navegação

## Objetivo
Padrões visuais e de navegação comuns a todas as telas.

## Menu lateral
- `Sidebar` do shadcn, `variant="floating"`, `collapsible="icon"`.
- **Desktop (≥ 960px)**: recolhe para só ícones pelo botão do topo, pela borda do menu ou **Ctrl/⌘ + B**; o nome aparece em tooltip. Estado salvo no cookie `sidebar_state` (lido no servidor → sem piscar).
- **Mobile (< 960px)**: vira gaveta (Sheet), aberta pelo botão da barra superior; fecha ao clicar em qualquer link.
- Seções: Comunidades (+ nova), Módulos (Eventos; Certificações, Engajamento e Relatórios "em breve"), rodapé com regras, backup e demonstração.

## Carregamento
- **Nunca** exibir "Carregando…". Cada `<Suspense>` usa um esqueleto com a forma da tela real (`src/components/esqueletos/esqueletos.tsx`): `EsqueletoAplicacao`, `EsqueletoEventos`, `EsqueletoDetalhe`, `EsqueletoBarraLateral`, etc.
- Botões em ação trocam o ícone por `LoaderCircle animate-spin` ou ficam desabilitados.

## Design system
- Tokens do Group Design System (Indra/Minsait) em `src/app/globals.css`, ligados às variáveis do shadcn (`--primary` = azul, `--sidebar` = azul-escuro…).
- Fontes: Manrope (texto) e IBM Plex Mono (datas compactas).
- Breakpoints: `compacto:` ≥ 960px, `amplo:` ≥ 1100px (mobile-first).
- Componentes comuns: `Janela` (modal), `Campo`/`GradeCampos`/`CaixaErros`, `useConfirmar()`, `toast` (sonner), `Kpi`, `Anel`, `ChipPresenca`, `BarraFrequencia`, `PilulaFiltro`, `Busca`, `Vazio`, `Avatar`.

## Onde está no código
- `src/components/layout/` (barra lateral, barra superior, estilos do menu), `src/app/comunidades/[comunidadeId]/layout.tsx`
- `src/components/comum/`, `src/components/esqueletos/`, `src/components/ui/` (shadcn ajustado)

## Decisões e limitações
- O Next 16 mantém a tela anterior montada em segundo plano; por isso a gaveta mobile fecha **no clique** e não "após navegar".
- O breakpoint mobile do shadcn (`use-mobile.ts`) foi alterado para 960px para casar com o design.

## Histórico
- 2026-11-27 — Primeira versão (port do HTML).
- 2026-11-27 — Menu recolhível/gaveta mobile; esqueletos no lugar de textos de carregamento.
