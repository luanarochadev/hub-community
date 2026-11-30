# 09 · Backup e dados de demonstração

## Objetivo
Exportar/restaurar todos os dados e ter um conjunto fictício para testes e apresentações.

## Como usar (menu lateral)
- **Exportar backup (JSON)** → baixa `community-hub-backup-AAAA-MM-DD.json` (rota `GET /api/backup`).
- **Restaurar backup** → escolhe o arquivo, confirma e **substitui tudo**.
- **Recarregar dados de demonstração** → confirma e **substitui tudo** pelos dados fictícios.
- Terminal: `npm run db:demonstracao`.

## Regras de negócio
- A restauração aceita dois formatos:
  - o deste projeto (`versao: 2`, `comunidades: [...]`);
  - o backup do **protótipo HTML** (`version: 2`, `communities: {...}`) — permite trazer dados reais do localStorage do protótipo.
- Antes de gravar, o backup é saneado (inscrições/presenças de pessoas inexistentes e importações de eventos inexistentes são descartadas).
- Dados de demonstração são gerados a partir da data de hoje (sempre há eventos passados, em andamento e futuros), com e-mails `@exemplo.com`.
- Com banco vazio e `SEMEAR_DEMONSTRACAO` ≠ `false`, a demonstração é carregada automaticamente.

## Onde está no código
- `src/lib/db/backup.ts` (`converterBackup`), `src/lib/db/gravacao.ts` (`gravarBancoCompleto`, `sanearComunidade`)
- `src/lib/db/demonstracao.ts` (`gerarDemonstracao`)
- `src/app/api/backup/route.ts`; ações `restaurarBackup`, `recarregarDemonstracao` em `src/acoes/sistema.ts`

## Decisões e limitações
- Restaurar/recarregar não pede senha (sem autenticação ainda) — cuidado em produção.

## Histórico
- 2026-11-27 — Primeira versão.
- 2026-11-27 — Backup passa a incluir resultado da jornada; demonstração inclui uma desistência.
