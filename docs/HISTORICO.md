# Histórico de entregas

Mais recente primeiro. Cada entrega lista as funcionalidades afetadas (ver `funcionalidades/`).

## 2026-11-30 — Projeto passa a instalar no Windows
- `npm install` falhava no Windows (Node 24.15): o `better-sqlite3` não tinha binário pronto e tentava compilar, exigindo Visual Studio com C++.
- Trocado pelo SQLite que já vem no Node (`node:sqlite`), com um adaptador para o Kysely. Sem módulo nativo, o projeto instala igual em Windows, macOS e Linux.
- `package.json`: `engines.node >= 22.13`; `@types/node` 22. Testado: banco novo (migrações + demonstração), exclusão em cascata, build e app em produção (leitura e gravação).
- Afeta: [11](funcionalidades/11-banco-de-dados.md), README, apresentação.

## 2026-11-27 — Apresentação visual do sistema
- `docs/apresentacao.html`: página animada com cenas 3D, separada em **Entender o sistema** (não técnica) e **Por dentro** (técnica).
- Ao mudar uma funcionalidade, atualizar também as constantes do `<script>` dessa página quando o texto exibido mudar.

## 2026-11-27 — Resultado da jornada em massa
- Na jornada, os inscritos marcados podem ser **aprovados**, **reprovados** ou ter a **desistência** registrada de uma vez (mesma barra da seleção). Também dá para **limpar o resultado**.
- Novos filtros: Aprovados, Reprovados, Desistentes. Indicador "aprovados" no topo da jornada.
- Desistentes saem da base de participação e frequência.
- Banco: migração `002_resultado_inscricao` (colunas `resultado` e `resultado_em` em `inscricoes`).
- Correção: marcar várias linhas rapidamente perdia marcações.
- Documentação por funcionalidade criada em `docs/`.
- Afeta: [04](funcionalidades/04-participantes-e-inscricoes.md), [05](funcionalidades/05-resultado-da-jornada.md), [07](funcionalidades/07-indicadores.md), [11](funcionalidades/11-banco-de-dados.md).

## 2026-11-27 — Menu lateral recolhível, responsividade e esqueletos
- Menu lateral com o `Sidebar` do shadcn: recolhe para ícones (botão, borda ou Ctrl/⌘+B), estado salvo em cookie; no mobile vira gaveta.
- Textos de carregamento substituídos por esqueletos no formato de cada tela.
- Correção: gaveta do mobile não fechava ao navegar.
- Afeta: [10](funcionalidades/10-interface-e-navegacao.md).

## 2026-11-27 — Primeira versão (port do protótipo HTML)
- Projeto Next.js 16 + Tailwind v4 + shadcn/ui criado a partir de `design/community-hub.html`, com código em português.
- Banco SQLite com suporte a Postgres (Kysely), migrações e dados de demonstração.
- Todas as funcionalidades do protótipo: comunidades, eventos, encontros, presença, inscrições, importação (CSV/XLSX/Teams) com desfazer, indicadores, regras, backup.
- Correção: após importar, a aba "Importações" não abria automaticamente.
- Afeta: todas (01–11).
