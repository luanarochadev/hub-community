# 07 · Indicadores

## Objetivo
Mostrar os números da comunidade e de cada evento, sempre calculados na hora a partir das presenças.

## Comunidade (3 cartões no topo)
- **Eventos realizados**: eventos não cancelados com ao menos um encontro já realizado. Subtexto: total cadastrado e cancelados fora da conta.
- **Participações**: soma de presenças válidas (P) em todos os encontros de eventos não cancelados. Na jornada, só selecionados (e não desistentes). Encontro único sem relatório mas com total manual soma o total manual (se já aconteceu).
- **Pessoas únicas**: e-mails distintos com ao menos uma presença válida; subtexto mostra quantas pessoas há na base.

## Evento em série (topo do detalhe)
- **Inscritos**, **Selecionados** (jornada), **Participação** = presenças P ÷ (pessoas da base × encontros realizados), **Atingiram X%** = pessoas da base com frequência ≥ meta, **Carga horária** (capacitação) ou **Aprovados** (jornada, resultado definido pela coordenação).
- Gráfico "Frequência por encontro": % da base com P em cada encontro realizado com presença, com linha tracejada da meta.

## Evento de encontro único
- **Participantes**: presenças P do relatório; sem relatório, usa o total manual. **No relatório**: pessoas com qualquer minuto. **Duração**. **Importações** ativas.

## Onde está no código
- `indicadoresComunidade`, `estatisticasEvento`, `estatisticasEncontro`, `contagemResultados` em `src/lib/dominio/regras.ts`
- Exibição: `visao-eventos.tsx` (KPIs), `visao-detalhe.tsx` (topo), `aba-encontros.tsx` (gráfico), `components/comum/visuais.tsx` (`Kpi`, `Anel`)

## Histórico
- 2026-11-27 — Primeira versão.
- 2026-11-27 — Jornada: indicador "aprovados"; desistentes fora da base.
