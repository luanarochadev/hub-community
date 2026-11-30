# 06 · Importação de planilhas

## Objetivo
Trazer em lote a **lista de inscritos** e o **relatório de presença do Teams**, sem duplicar pessoas e com possibilidade de desfazer.

## Como usar
- **Importar planilha** (tela da comunidade, topo do evento ou alertas/encontros) → escolher evento → tipo (inscritos só em série) → encontro (Teams) → arquivo → **Importar**.
- Depois de importar, abre a aba **Importações** do evento: arquivo, data, encontro, importados / novas pessoas / ignorados e **Desfazer**.

## Formatos aceitos
- CSV/TSV/TXT (separador `,` `;` ou tab detectado; UTF-8, UTF-16 ou Windows-1252) e XLSX (primeira aba).
- Cabeçalho procurado nas 80 primeiras linhas (o relatório do Teams tem seções antes; a leitura para na próxima seção "N. …").
- **Teams**: nome, e-mail (ou Participant ID/UPN) e duração ("1h 12m 30s", "00:45:10", minutos ou fração de dia do Excel). Linhas da mesma pessoa são **somadas**.
- **Inscritos**: nome, e-mail, área, status ("Selecionado" → selecionado). E-mails repetidos/ inválidos são ignorados.

## Regras de negócio
- A leitura da planilha acontece **no navegador**; o servidor recebe só as linhas interpretadas (limite 5.000).
- Pessoas são identificadas pelo **e-mail dentro da comunidade**; nome/área só preenchem campos vazios.
- Teams: minutos arredondados a 0,1; valor igual ao já registrado conta como ignorado.
- Inscritos: quem já está inscrito é ignorado.
- Toda importação guarda exatamente o que mudou (`alteracoes`: pessoas criadas, inscrições e presenças anterior→novo).
- **Desfazer** reverte só o que a importação alterou; se o registro foi editado depois, ele é **preservado** e contado no aviso. Pessoas criadas pela importação são removidas se ficaram sem vínculo.

## Onde está no código
- Leitura: `src/lib/dominio/planilhas.ts` (`lerTabela`, `entradasTeams`, `entradasInscritos`, `interpretarDuracao`)
- Ações: `importarPlanilha`, `desfazerImportacao` em `src/acoes/importacoes.ts`
- Telas: `src/components/modais/modal-importacao.tsx`, `src/components/detalhe/aba-importacoes.tsx`

## Histórico
- 2026-11-27 — Primeira versão; correção da aba Importações abrir após importar.
