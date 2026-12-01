# 02 · Eventos

## Objetivo
Cadastrar e acompanhar os eventos de cada comunidade.

## Tipos
| Tipo | Formato | Inscrição | Cor |
|---|---|---|---|
| Capacitação | série (vários encontros) | sim | azul `#004254` |
| Jornada | série | sim + **seleção** + **resultado** | violeta `#534199` |
| Meetup | encontro único | não (participantes vêm do Teams ou total manual) | laranja `#b54c04` |
| Onboarding | encontro único | não | verde `#246b4e` |
| Fórum | encontro único | não | cinza `#565652` |

Definidos em `TIPOS` (`src/lib/dominio/constantes.ts`); `serie: true` = capacitação e jornada.

## Como usar
- Tela da comunidade: pílulas de categoria (com contagem), busca por nome/facilitador/tema, **+ Novo …** e **Importar planilha**. A categoria fica na URL (`?categoria=jornada`).
- **Período**: filtro de mês e ano pela **data de início** do evento (só aparecem meses/anos que têm eventos; o mês pode ser usado sozinho, para qualquer ano). As contagens das pílulas respeitam o período; o **×** limpa.
- Cartão de evento em série: faixa de encontros (■ realizado com presença · ▨ realizado sem presença · ⬚ futuro), datas compactas, inscritos, selecionados (jornada) e anel de participação.
- Cartão de encontro único: data/hora, responsável, participantes e a origem ("via Teams" ou "informado manualmente").
- Detalhe (`/comunidades/[id]/eventos/[eventoId]`): topo escuro com indicadores, **Editar**, **Importar planilha**, **Excluir**, alertas e abas (Participantes, Encontros e frequência, Importações — aba na URL `?aba=`).

### Cadastro de capacitação / jornada
Nome*, facilitador/instrutor, comunidade (só na criação), início*, término, horário padrão* e o **editor de encontros**:
calendário (clicar num dia inclui/remove), "+ Adicionar encontro" (+7 dias), "Aplicar horário padrão a todos", "Repetir semanalmente" (período + dias da semana). Rodapé mostra total de encontros e carga horária.

### Cadastro de meetup / onboarding / fórum
Nome*, tema/pauta, data*, início, término, responsável, total manual de participantes e (na edição) **cancelado**. Mantém exatamente um encontro.

## Regras de negócio
- **Status do evento** (`statusEvento`): cancelado › sem encontros (rascunho) › concluído (todos os encontros passaram) › em andamento (algum passou) › agendado.
- Ordenação dos cartões: em andamento, agendado, rascunho, concluído, cancelado; depois data de início mais recente.
- Validação série (`validarEventoSerie`): nome, início, término ≥ início, horários padrão válidos (fim > início), ao menos um encontro e encontros válidos (ver 03).
- Validação único (`validarEventoUnico`): nome, data, horários (fim > início), total manual ≥ 0.
- Ao remover um encontro que tem presença registrada, o sistema pede confirmação (as presenças são apagadas ao salvar).
- **Cancelado** sai de todos os indicadores da comunidade.
- **Excluir evento** apaga encontros, inscrições, presenças e importações dele e remove pessoas que ficaram sem nenhum vínculo na comunidade.

## Onde está no código
- Ações: `salvarEventoSerie`, `salvarEventoUnico`, `excluirEvento` em `src/acoes/eventos.ts`
- Tela: `src/components/eventos/visao-eventos.tsx`, `cartoes-evento.tsx`; detalhe em `src/components/detalhe/visao-detalhe.tsx`
- Modais: `modal-evento-serie.tsx`, `modal-evento-unico.tsx`, despachante `modais-evento.tsx`
- Regras: `src/lib/dominio/regras.ts`

## Decisões e limitações
- Os ids dos encontros novos criados no cliente são substituídos por ids do servidor ao salvar.
- Datas/horas são interpretadas no fuso `NEXT_PUBLIC_FUSO_HORARIO` (padrão America/Sao_Paulo).

## Histórico
- 2026-11-27 — Primeira versão.
- 2026-12-01 — Filtro de mês/ano pela data de início.
