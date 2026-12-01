# 04 · Participantes e inscrições

## Objetivo
Gerenciar quem está inscrito em cada evento em série e acompanhar a frequência individual.

## Como usar
- Aba **Participantes**: uma linha por pessoa com área, tempo total, barra de frequência (com marcador da meta), presença por encontro (P / ½ / · / futuro), faltas e status.
- **Adicionar inscrito**: busca pelo e-mail; se a pessoa já existe na comunidade, reaproveita o cadastro (mostra o card verde); senão pede nome e área. Na jornada, escolhe Inscrito/Selecionado.
- **Exportar**: baixa um CSV (`;`, UTF-8 com BOM, abre direto no Excel) com as linhas exibidas — respeita filtro e busca. Colunas: nome, e-mail, área, inscrição, tempo total (min e formatado), frequência %, situação e minutos de cada encontro, faltas e status.
- **Busca** por nome, e-mail ou área. **Remover** (lixeira) tira a pessoa deste evento.
- **Fora da lista**: quem tem presença mas não está inscrito aparece com "+ Inscrever"; o alerta do topo permite inscrever todos.
- **Jornada — ações em massa**: marcar linhas (ou "marcar todos visíveis" no cabeçalho) e usar a barra violeta:
  - *Seleção*: Marcar como Selecionado / Desmarcar seleção
  - *Resultado*: ver [05 · Resultado da jornada](05-resultado-da-jornada.md)
- Eventos de encontro único mostram quem apareceu no relatório (sem inscrição) e o botão "Editar presenças".

## Filtros
Série: Todos · Atingiu · Baixa frequência · Nunca compareceram · Faltas recorrentes (N+) · Em andamento · Fora da lista.
Jornada também: **Aprovados · Reprovados · Desistentes**. Encontro único: Todos · Presença válida · Parcial.

## Regras de negócio
- **Base de cálculo** (`idsContabilizados`): inscritos; na jornada só **Selecionados**; **desistentes nunca contam**. Fora da base, a linha aparece esmaecida.
- Por pessoa (`estatisticasPessoa`): frequência = presenças P ÷ encontros realizados; **atingiu** se frequência ≥ `percentualAprovacao`; **em andamento** se ainda dá para atingir com os encontros futuros; maior sequência de faltas.
- Filtros: *baixa* = contabilizado, não atingiu e tem alguma P; *nunca* = nenhuma P nem ½; *recorrentes* = sequência de faltas ≥ `faltasRecorrentes`.
- Status da linha (ordem de prioridade): Fora da lista › **Aprovado/Reprovado/Desistente** › Não selecionado (jornada) › Aguardando início › Atingiu › Em andamento › Baixa frequência › Nunca compareceu.
- Desmarcar a seleção de alguém limpa aprovado/reprovado (desistência continua).
- Remover participante apaga inscrição e presenças **só deste evento**; a pessoa é apagada da comunidade se não tiver mais nenhum vínculo.
- Alertas do topo: encontros realizados sem presença, pessoas fora da lista, série sem inscritos, jornada com inscritos mas nenhum selecionado.

## Onde está no código
- Ações: `src/acoes/participantes.ts` (`adicionarInscrito`, `inscreverForaDaLista`, `alterarStatusInscricoes`, `definirResultadoInscricoes`, `removerParticipante`)
- Tela: `src/components/detalhe/aba-participantes.tsx`; alertas em `visao-detalhe.tsx`
- Modal: `modal-inscrito.tsx`
- Regras: `linhasParticipantes`, `foraDaLista`, `idsContabilizados` em `src/lib/dominio/regras.ts`

## Histórico
- 2026-11-27 — Primeira versão.
- 2026-11-27 — Resultado da jornada (filtros e status), desistentes fora da base; correção na marcação múltipla.
- 2026-12-01 — Exportação da lista de presença (CSV).
