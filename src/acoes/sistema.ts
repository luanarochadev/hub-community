'use server';

import { bancoPronto } from '@/lib/db/banco';
import { converterBackup } from '@/lib/db/backup';
import { gerarDemonstracao } from '@/lib/db/demonstracao';
import { gravarBancoCompleto } from '@/lib/db/gravacao';
import { CORES_COMUNIDADE } from '@/lib/dominio/constantes';
import { validarConfiguracoes } from '@/lib/dominio/regras';
import type { Configuracoes, Resultado } from '@/lib/dominio/tipos';
import { gerarId, normalizarTexto } from '@/lib/dominio/utilidades';
import { falha, revalidarTudo } from './auxiliares';

export async function salvarConfiguracoes(dados: Configuracoes): Promise<Resultado> {
  const cfg: Configuracoes = {
    percentualPresenca: Math.round(+dados.percentualPresenca),
    percentualAprovacao: Math.round(+dados.percentualAprovacao),
    faltasRecorrentes: Math.round(+dados.faltasRecorrentes),
  };
  const erros = validarConfiguracoes(cfg);
  if (erros.length) return falha(...erros);
  const db = await bancoPronto();
  await db.insertInto('configuracoes').values({ id: 1, ...cfg })
    .onConflict((oc) => oc.column('id').doUpdateSet(cfg)).execute();
  revalidarTudo();
  return { ok: true, mensagem: 'Regras atualizadas. Indicadores recalculados.' };
}

export async function criarComunidade(nome: string): Promise<Resultado<{ id: string }>> {
  const n = String(nome ?? '').trim();
  if (!n) return falha('Informe o nome.');
  const db = await bancoPronto();
  const existentes = await db.selectFrom('comunidades').select(['nome']).execute();
  if (existentes.some((c) => normalizarTexto(c.nome) === normalizarTexto(n))) return falha('Já existe uma comunidade com esse nome.');
  const id = gerarId('c');
  await db.insertInto('comunidades').values({
    id, nome: n, cor: CORES_COMUNIDADE[existentes.length % CORES_COMUNIDADE.length], ordem: existentes.length, criadoEm: new Date().toISOString(),
  }).execute();
  revalidarTudo();
  return { ok: true, id };
}

export async function restaurarBackup(conteudo: string): Promise<Resultado> {
  let banco;
  try {
    banco = converterBackup(JSON.parse(conteudo));
  } catch (e) {
    return falha(e instanceof Error && e.message !== 'Unexpected end of JSON input' ? e.message : 'Arquivo de backup inválido.');
  }
  if (!banco.comunidades.length) return falha('O backup não tem nenhuma comunidade.');
  await gravarBancoCompleto(await bancoPronto(), banco);
  revalidarTudo();
  return { ok: true, mensagem: 'Backup restaurado.' };
}

export async function recarregarDemonstracao(): Promise<Resultado> {
  await gravarBancoCompleto(await bancoPronto(), gerarDemonstracao());
  revalidarTudo();
  return { ok: true, mensagem: 'Dados de demonstração carregados.' };
}
