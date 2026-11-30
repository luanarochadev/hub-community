# 03 · Encontros e presença

## Objetivo
Registrar quanto tempo cada pessoa ficou em cada encontro e transformar isso em presença válida.

## Como usar
- Aba **Encontros e frequência**: gráfico de % de presença por encontro (com linha da meta) e um cartão por encontro com barra presentes/parciais/ausentes, % e ações: **Importar Teams**, **Presenças** (grade do encontro), editar e excluir (só em série).
- **+ Encontro** (série) cria um encontro 7 dias após o último, dentro do período.
- Na aba Participantes, **Presença** abre os minutos da pessoa em todos os encontros.
- Nos modais de presença: digitar minutos, ou **Integral** (= duração) / **Falta** (= 0). "Marcar todos com presença integral" na grade.

## Regras de negócio
- Presença é guardada em **minutos** por (encontro, pessoa). Minutos ≤ 0 = sem registro.
- Classificação (`classificarMinutos`): **P** presente se minutos ≥ `percentualPresenca`% da duração; **½** parcial se > 0 e abaixo disso (**não conta**); **·** falta; **futuro** se o encontro ainda não terminou.
- Encontro "já passou" quando `data + fim` ≤ agora (no fuso configurado).
- Validação de encontros (`validarEncontros`): data e horários obrigatórios, fim > início, sem duplicata (mesma data + início), dentro do período do evento.
- Não é possível excluir o último encontro de um evento.
- Em encontro único, editar o encontro atualiza também data/horário do evento.
- Minutos aceitos pelo servidor: 0 a 1440.

## Onde está no código
- Ações: `salvarEncontro`, `excluirEncontro`, `salvarPresencasPessoa`, `salvarPresencasEncontro` em `src/acoes/encontros.ts`
- Tela: `src/components/detalhe/aba-encontros.tsx` (inclui `GraficoFrequencia`)
- Modais: `modal-encontro.tsx`, `modais-presenca.tsx`
- Regras: `statusNoEncontro`, `estatisticasEncontro`, `estatisticasPessoa` em `src/lib/dominio/regras.ts`

## Histórico
- 2026-11-27 — Primeira versão.
