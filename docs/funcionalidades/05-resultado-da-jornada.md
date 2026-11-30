# 05 · Resultado da jornada

## Objetivo
Registrar a decisão final da coordenação sobre cada inscrito de uma **jornada de certificação**: aprovado, reprovado ou desistente — de forma individual ou em massa.

## Como usar
1. Abra a jornada → aba **Participantes**.
2. Marque as linhas desejadas (ou use "marcar todos visíveis" junto com um filtro, ex.: *Atingiu*).
3. Na barra violeta, linha **Resultado**:
   - **Aprovar** — sem confirmação
   - **Reprovar** — pede confirmação
   - **Desistência** — pede confirmação
   - **Limpar resultado** — volta para "sem resultado"
4. Um aviso informa quantos foram atualizados e quantos foram ignorados.

Os filtros **Aprovados / Reprovados / Desistentes** listam cada grupo e o topo da jornada mostra o total de **aprovados**.

## Regras de negócio
- Só existe para jornadas (`tipo = 'jornada'`).
- **Aprovar / Reprovar só vale para Selecionados.** Inscritos não selecionados marcados são ignorados e o aviso diz quantos.
- **Desistência vale para qualquer inscrito** (selecionado ou não).
- **Desistentes saem da base** de participação, frequência, "atingiram X%" e dos filtros de frequência; a linha fica esmaecida.
- O resultado tem prioridade visual sobre o status calculado (ex.: alguém que "atingiu" mas foi reprovado mostra "Reprovado").
- O resultado é **independente da frequência**: o sistema não aprova automaticamente quem atingiu a meta — a frequência é o apoio à decisão.
- Desmarcar a seleção (voltar para Inscrito) limpa aprovado/reprovado; desistência é mantida.
- `resultado_em` guarda quando a decisão foi registrada (ainda não é exibido).

## Onde está no código
- Tipo: `ResultadoInscricao` em `src/lib/dominio/tipos.ts`; rótulos em `RESULTADOS` (`constantes.ts`)
- Regras: `podeReceberResultado`, `ehDesistente`, `contagemResultados` em `src/lib/dominio/regras.ts`
- Ação: `definirResultadoInscricoes` em `src/acoes/participantes.ts`
- Tela: barra "Resultado", `SeloLinha` e filtros em `src/components/detalhe/aba-participantes.tsx`; indicador em `visao-detalhe.tsx`
- Banco: colunas `inscricoes.resultado` e `inscricoes.resultado_em` (migração `2026_11_27_002_resultado_inscricao`)

## Decisões e limitações
- Capacitações não têm resultado (só jornadas) — se precisar, basta liberar em `podeReceberResultado`.
- Ainda não há: exportar a lista de aprovados, certificado, nem histórico de quem decidiu (falta autenticação).

## Histórico
- 2026-11-27 — Criado: aprovar, reprovar, desistência e limpar em massa; filtros; indicador de aprovados.
