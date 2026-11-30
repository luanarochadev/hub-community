# Documentação do Community Hub

Registro de **tudo o que já foi feito**, separado por funcionalidade. Antes de começar uma nova demanda, leia o arquivo
da funcionalidade afetada; ao terminar, atualize-o e registre a entrega no [histórico](HISTORICO.md).

## Apresentação
[`apresentacao.html`](apresentacao.html) — página visual (animada, 3D) para apresentar o sistema. Abra no navegador.
Tem duas partes, escolhidas no topo: **Entender o sistema** (não técnica: passo a passo, tipos de evento, simulador de presença, indicadores, resultado da jornada, glossário) e **Por dentro** (técnica: arquitetura, fluxo de dados, tabelas, fórmulas, pastas, comandos).
O conteúdo das listas fica em constantes no `<script>` (`ETAPAS`, `TIPOS`, `STATUS`, `TABELAS`, `STACK`), fáceis de atualizar quando uma funcionalidade mudar.

## Funcionalidades

| # | Funcionalidade | Resumo |
|---|---|---|
| 01 | [Comunidades](funcionalidades/01-comunidades.md) | Infra, Cloud e novas comunidades; dados isolados por comunidade |
| 02 | [Eventos](funcionalidades/02-eventos.md) | Tipos (capacitação, jornada, meetup, onboarding, fórum), cadastro, status, cancelamento |
| 03 | [Encontros e presença](funcionalidades/03-encontros-e-presenca.md) | Agenda de encontros, regra P / ½ / falta, edição manual de presença |
| 04 | [Participantes e inscrições](funcionalidades/04-participantes-e-inscricoes.md) | Inscritos, seleção da jornada, filtros, fora da lista, alertas |
| 05 | [Resultado da jornada](funcionalidades/05-resultado-da-jornada.md) | Aprovar, reprovar e registrar desistência em massa |
| 06 | [Importação de planilhas](funcionalidades/06-importacao-de-planilhas.md) | Lista de inscritos e relatório do Teams (CSV/XLSX), desfazer |
| 07 | [Indicadores](funcionalidades/07-indicadores.md) | KPIs da comunidade, participação, frequência, gráfico |
| 08 | [Regras e percentuais](funcionalidades/08-regras-e-percentuais.md) | % de presença, % de aprovação, faltas recorrentes |
| 09 | [Backup e dados de demonstração](funcionalidades/09-backup-e-demonstracao.md) | Exportar/restaurar JSON, migração do protótipo HTML, demo |
| 10 | [Interface e navegação](funcionalidades/10-interface-e-navegacao.md) | Menu lateral, responsividade, esqueletos, design system |
| 11 | [Banco de dados](funcionalidades/11-banco-de-dados.md) | Esquema, migrações, SQLite × Postgres |

## Como manter
- **Uma funcionalidade = um arquivo.** Funcionalidade nova → novo arquivo numerado + linha nesta tabela.
- Cada arquivo segue o mesmo roteiro: *Objetivo · Como usar · Regras de negócio · Onde está no código · Decisões e limitações · Histórico*.
- Regra de negócio mudou? Atualize a seção **Regras de negócio** (é ela que evita regressões em demandas futuras).
- Toda entrega ganha uma linha no [HISTORICO.md](HISTORICO.md), com data e funcionalidades afetadas.
