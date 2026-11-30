/* Auxiliares das Server Actions (não são actions). */
import type { Kysely, Transaction } from 'kysely';
import { revalidatePath } from 'next/cache';
import { bancoPronto } from '@/lib/db/banco';
import { carregarComunidade, carregarConfiguracoes, comunidadeDoEvento } from '@/lib/db/consultas';
import type { EsquemaBanco } from '@/lib/db/tabelas';
import type { Pessoa } from '@/lib/dominio/tipos';
import { gerarId, normalizarEmail } from '@/lib/dominio/utilidades';

export type Trx = Transaction<EsquemaBanco>;
type Executor = Kysely<EsquemaBanco> | Trx;

/** Atualiza todas as telas após uma alteração. */
export const revalidarTudo = () => revalidatePath('/', 'layout');

export const falha = (...erros: string[]) => ({ ok: false as const, erros });

/** Executa a função em transação com o evento (e sua comunidade) já carregados. */
export async function comEvento<T>(eventoId: string, fn: (ctx: ContextoEvento) => Promise<T>): Promise<T | ReturnType<typeof falha>> {
  const db = await bancoPronto();
  return db.transaction().execute(async (trx) => {
    const comunidadeId = await comunidadeDoEvento(eventoId, trx);
    const comunidade = comunidadeId ? await carregarComunidade(comunidadeId, trx) : null;
    const evento = comunidade?.eventos.find((e) => e.id === eventoId);
    if (!comunidade || !evento) return falha('Evento não encontrado.');
    const configuracoes = await carregarConfiguracoes(trx);
    return fn({ trx, comunidade, evento, configuracoes });
  });
}
export type ContextoEvento = {
  trx: Trx;
  comunidade: NonNullable<Awaited<ReturnType<typeof carregarComunidade>>>;
  evento: NonNullable<Awaited<ReturnType<typeof carregarComunidade>>>['eventos'][number];
  configuracoes: Awaited<ReturnType<typeof carregarConfiguracoes>>;
};

/** Busca a pessoa pelo e-mail na comunidade; cria se não existir. */
export async function obterOuCriarPessoa(
  db: Executor, comunidadeId: string, dados: { email: string; nome?: string; area?: string }, criadas?: string[],
): Promise<Pessoa> {
  const email = normalizarEmail(dados.email);
  const nome = (dados.nome ?? '').trim(), area = (dados.area ?? '').trim();
  const existente = await db.selectFrom('pessoas').selectAll().where('comunidadeId', '=', comunidadeId).where('email', '=', email).executeTakeFirst();
  if (existente) {
    const mudancas: Partial<Pessoa> = {};
    if (!existente.nome && nome) mudancas.nome = nome;
    if (!existente.area && area) mudancas.area = area;
    if (Object.keys(mudancas).length) await db.updateTable('pessoas').set(mudancas).where('id', '=', existente.id).execute();
    return { id: existente.id, email, nome: mudancas.nome ?? existente.nome, area: mudancas.area ?? existente.area };
  }
  const p: Pessoa = { id: gerarId('p'), email, nome: nome || email.split('@')[0], area };
  await db.insertInto('pessoas').values({ ...p, comunidadeId }).execute();
  criadas?.push(p.id);
  return p;
}

/** Remove pessoas sem inscrição e sem presença em nenhum evento. */
export async function podarPessoasOrfas(db: Executor, comunidadeId: string, somenteIds?: string[]) {
  if (somenteIds && !somenteIds.length) return;
  let q = db.deleteFrom('pessoas')
    .where('comunidadeId', '=', comunidadeId)
    .where((eb) => eb.not(eb.exists(eb.selectFrom('inscricoes').select('inscricoes.pessoaId').whereRef('inscricoes.pessoaId', '=', 'pessoas.id'))))
    .where((eb) => eb.not(eb.exists(eb.selectFrom('presencas').select('presencas.pessoaId').whereRef('presencas.pessoaId', '=', 'pessoas.id').where('presencas.minutos', '>', 0))));
  if (somenteIds) q = q.where('id', 'in', somenteIds);
  await q.execute();
}

/** Grava (ou remove, se minutos ≤ 0) a presença de uma pessoa em um encontro. */
export async function gravarPresenca(db: Executor, encontroId: string, pessoaId: string, minutos: number) {
  if (minutos > 0) {
    await db.insertInto('presencas').values({ encontroId, pessoaId, minutos })
      .onConflict((oc) => oc.columns(['encontroId', 'pessoaId']).doUpdateSet({ minutos })).execute();
  } else {
    await db.deleteFrom('presencas').where('encontroId', '=', encontroId).where('pessoaId', '=', pessoaId).execute();
  }
}

export const minutosValidos = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 24 * 60) : 0;
};
