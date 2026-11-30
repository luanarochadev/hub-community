# 01 · Comunidades

## Objetivo
Separar eventos, pessoas, presenças, importações e indicadores por comunidade técnica (ex.: Infra, Cloud).

## Como usar
- Menu lateral → **Comunidades**: clicar troca a comunidade ativa (rota `/comunidades/[comunidadeId]`). O número ao lado é o total de eventos.
- **+ Nova comunidade** abre um modal pedindo só o nome.
- A raiz `/` redireciona para a primeira comunidade.

## Regras de negócio
- Nome obrigatório e único (comparação sem acento e sem diferenciar maiúsculas).
- A cor é atribuída automaticamente em rodízio (`CORES_COMUNIDADE`).
- **Pessoas pertencem a uma comunidade**: o mesmo e-mail em duas comunidades são duas pessoas diferentes (unicidade `comunidade_id + email`).
- Ordem no menu: `ordem` (ordem de criação).
- Ainda não existe editar/excluir comunidade.

## Onde está no código
- Ação: `criarComunidade` em `src/acoes/sistema.ts`
- Modal: `src/components/modais/modal-comunidade.tsx`
- Menu: `src/components/layout/barra-lateral.tsx`, `acoes-barra-lateral.tsx` (`NovaComunidade`)
- Leitura: `listarComunidades`, `carregarComunidade` em `src/lib/db/consultas.ts`

## Decisões e limitações
- Com o banco vazio e `SEMEAR_DEMONSTRACAO=false`, são criadas Infra e Cloud vazias.
- Sem autenticação/permissões por comunidade (pendente).

## Histórico
- 2026-11-27 — Primeira versão.
