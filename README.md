# Community Hub – Infra & Cloud

Gestão de eventos das comunidades técnicas: capacitações, jornadas, meetups, onboardings e fóruns, com inscritos,
presença por encontro (importada do relatório do Teams), frequência, alertas e indicadores por comunidade.

**Stack:** Next.js 16 (App Router, Cache Components) · Tailwind CSS v4 · shadcn/ui · Kysely (SQLite ou Postgres).

## Começando

Requer **Node.js 22.13 ou mais novo** (recomendado 24). Funciona igual em Windows, macOS e Linux — não precisa de Visual Studio, Xcode nem Python, porque o SQLite usado é o que já vem dentro do Node.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Na primeira execução o banco SQLite (`dados/community-hub.sqlite`) é criado, migrado e — com `SEMEAR_DEMONSTRACAO=true` — preenchido com dados fictícios.

## Banco de dados

| `BANCO_URL` | Dialeto |
|---|---|
| `./dados/community-hub.sqlite` (padrão) | SQLite embutido no Node (`node:sqlite`) |
| `postgres://usuario:senha@host:5432/banco` | Postgres (pg) |

```bash
npm run db:migrar          # aplica migrações pendentes
npm run db:demonstracao    # substitui tudo pelos dados de demonstração
docker compose up -d       # Postgres local para testes
```

O backup JSON (menu lateral) exporta tudo e pode ser restaurado. A restauração também aceita o backup exportado pelo protótipo HTML (`design/community-hub.html`).

## Estrutura

```
design/                 HTMLs vindos do Claude Design (referência visual)
src/app/                rotas (comunidades/[comunidadeId], eventos/[eventoId], api/backup)
src/acoes/              Server Actions (gravações)
src/components/ui/      componentes shadcn (ajustados ao design system)
src/components/comum/   peças compartilhadas (Janela, Campo, Kpi, Anel…)
src/components/…        telas: eventos, detalhe, modais, layout
src/lib/dominio/        tipos, regras de negócio, datas, leitura de planilhas
src/lib/db/             conexão, migrações, consultas, backup, demonstração
```

Convenções do projeto: veja [CLAUDE.md](CLAUDE.md).
