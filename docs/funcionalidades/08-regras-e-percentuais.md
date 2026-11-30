# 08 · Regras e percentuais

## Objetivo
Parametrizar os critérios usados em todos os cálculos (valem para todas as comunidades).

## Como usar
Menu lateral → **Regras e percentuais**.

| Campo | Padrão | Uso |
|---|---|---|
| Presença no encontro (% mínimo da duração) | 75 | define P × ½ ([03](03-encontros-e-presenca.md)) |
| Aprovação no evento (% mínimo de frequência) | 75 | "atingiu", meta no gráfico e na barra de frequência |
| Faltas recorrentes (faltas seguidas) | 2 | filtro "Faltas recorrentes" |

## Regras de negócio
- Percentuais entre 1 e 100; faltas recorrentes ≥ 2.
- Mudou a regra → todos os indicadores são recalculados (nada fica gravado pré-calculado).

## Onde está no código
- Ação: `salvarConfiguracoes` em `src/acoes/sistema.ts`; validação `validarConfiguracoes` em `regras.ts`
- Modal: `src/components/modais/modal-configuracoes.tsx`
- Banco: tabela `configuracoes` (linha única, id = 1)

## Histórico
- 2026-11-27 — Primeira versão.
