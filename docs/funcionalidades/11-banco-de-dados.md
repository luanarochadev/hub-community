# 11 · Banco de dados

## Objetivo
Persistência portável entre **SQLite** (padrão, desenvolvimento) e **Postgres** (produção).

## Configuração
- `BANCO_URL`: caminho de arquivo → SQLite embutido no Node (`node:sqlite`, via adaptador `sqlite-nativo.ts`); `postgres://…` → Postgres (`pg`). Padrão `./dados/community-hub.sqlite`.
- Requer Node ≥ 22.13 (`engines` no `package.json`). Nenhum módulo nativo é compilado no `npm install`.
- Migrações rodam automaticamente na primeira consulta; também `npm run db:migrar`.
- `docker compose up -d` sobe um Postgres local para testes.

## Esquema
| Tabela | Chave | Campos principais |
|---|---|---|
| `configuracoes` | id = 1 | percentual_presenca, percentual_aprovacao, faltas_recorrentes |
| `comunidades` | id | nome, cor, ordem, criado_em |
| `pessoas` | id | comunidade_id → comunidades, email, nome, area · único (comunidade_id, email) |
| `eventos` | id | comunidade_id, tipo, nome, facilitador, tema, data_inicio, data_fim, inicio_padrao, fim_padrao, cancelado (0/1), total_manual, criado_em |
| `encontros` | id | evento_id → eventos, data, inicio, fim |
| `inscricoes` | (evento_id, pessoa_id) | status (Inscrito/Selecionado), **resultado** (aprovado/reprovado/desistente/nulo), **resultado_em** |
| `presencas` | (encontro_id, pessoa_id) | minutos (double precision) |
| `importacoes` | id | comunidade_id, evento_id, encontro_id, tipo (inscritos/teams), arquivo, criado_em, importados, criados, ignorados, alteracoes (JSON), desfeita, desfeita_em |

Exclusões em cascata: comunidade → pessoas/eventos/importações; evento → encontros/inscrições/importações; encontro → presenças; pessoa → inscrições/presenças.

## Migrações aplicadas
| Nome | O que faz |
|---|---|
| `2026_11_27_001_esquema_inicial` | cria todas as tabelas |
| `2026_11_27_002_resultado_inscricao` | adiciona `resultado` e `resultado_em` em `inscricoes` |

## Regras para evoluir
- Nova mudança = nova entrada em `src/lib/db/migracoes.ts` (nunca editar migração já aplicada) + tipo em `tabelas.ts` + mapeamento em `consultas.ts`/`gravacao.ts`/`backup.ts`.
- Só SQL portável: booleanos 0/1, datas texto ISO (UTC para instantes; `AAAA-MM-DD`/`HH:mm` para agenda).
- Código em camelCase; o `CamelCasePlugin` converte para snake_case.

## Onde está no código
`src/lib/db/` — `conexao.ts`, `sqlite-nativo.ts` (adaptador do SQLite do Node), `banco.ts` (inicialização), `migracoes.ts`, `tabelas.ts`, `consultas.ts`, `gravacao.ts`, `backup.ts`, `demonstracao.ts`; CLI em `scripts/banco.ts`.

## Decisões e limitações
- **Por que `node:sqlite` e não `better-sqlite3`:** o better-sqlite3 é um módulo nativo; sem binário pronto para a combinação Node/sistema (aconteceu no Windows com Node 24.15), o `npm install` tenta compilar e exige Visual Studio com C++. O SQLite embutido no Node elimina esse problema. O adaptador `src/lib/db/sqlite-nativo.ts` converte a API do Node para a interface do `SqliteDialect` do Kysely, liga `foreign_keys` e WAL, e silencia o aviso "experimental" do módulo.
- O dialeto Postgres ainda **não foi testado** num servidor real (Docker estava desligado na criação).

## Histórico
- 2026-11-27 — Esquema inicial.
- 2026-11-27 — Resultado da inscrição (migração 002).
- 2026-11-30 — Driver SQLite trocado de `better-sqlite3` para `node:sqlite` (corrige `npm install` no Windows).
