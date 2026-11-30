/* Leitura e gravação do banco completo (backup, restauração e demonstração). */
import type { Kysely, Transaction } from 'kysely';
import type { BancoCompleto, Comunidade } from '@/lib/dominio/tipos';
import type { EsquemaBanco } from './tabelas';

type Executor = Kysely<EsquemaBanco> | Transaction<EsquemaBanco>;

async function inserirEmLotes<T extends keyof EsquemaBanco>(db: Executor, tabela: T, linhas: EsquemaBanco[T][], lote = 300) {
  for (let i = 0; i < linhas.length; i += lote) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.insertInto(tabela).values(linhas.slice(i, i + lote) as any).execute();
  }
}

/** Substitui todo o conteúdo do banco pelo informado. */
export async function gravarBancoCompleto(db: Kysely<EsquemaBanco>, banco: BancoCompleto) {
  const agora = new Date().toISOString();
  await db.transaction().execute(async (trx) => {
    for (const t of ['presencas', 'inscricoes', 'importacoes', 'encontros', 'eventos', 'pessoas', 'comunidades', 'configuracoes'] as const)
      await trx.deleteFrom(t).execute();

    await trx.insertInto('configuracoes').values({ id: 1, ...banco.configuracoes }).execute();
    await inserirEmLotes(trx, 'comunidades', banco.comunidades.map((c, ordem) => ({ id: c.id, nome: c.nome, cor: c.cor, ordem, criadoEm: agora })));
    await inserirEmLotes(trx, 'pessoas', banco.comunidades.flatMap((c) =>
      Object.values(c.pessoas).map((p) => ({ id: p.id, comunidadeId: c.id, email: p.email, nome: p.nome, area: p.area || '' }))));
    await inserirEmLotes(trx, 'eventos', banco.comunidades.flatMap((c) => c.eventos.map((e) => ({
      id: e.id, comunidadeId: c.id, tipo: e.tipo, nome: e.nome, facilitador: e.facilitador, tema: e.tema,
      dataInicio: e.dataInicio, dataFim: e.dataFim, inicioPadrao: e.inicioPadrao, fimPadrao: e.fimPadrao,
      cancelado: e.cancelado ? 1 : 0, totalManual: e.totalManual, criadoEm: agora,
    }))));
    const eventos = banco.comunidades.flatMap((c) => c.eventos);
    await inserirEmLotes(trx, 'encontros', eventos.flatMap((e) => e.encontros.map((m) => ({ ...m, eventoId: e.id }))));
    await inserirEmLotes(trx, 'inscricoes', eventos.flatMap((e) => e.inscricoes.map((i) => ({
      eventoId: e.id, pessoaId: i.pessoaId, status: i.status, resultado: i.resultado ?? null, resultadoEm: i.resultadoEm ?? null,
    }))));
    await inserirEmLotes(trx, 'presencas', eventos.flatMap((e) => {
      const validos = new Set(e.encontros.map((m) => m.id));
      return Object.entries(e.presencas).filter(([eid]) => validos.has(eid)).flatMap(([encontroId, mapa]) =>
        Object.entries(mapa).filter(([, min]) => min > 0).map(([pessoaId, minutos]) => ({ encontroId, pessoaId, minutos })));
    }));
    await inserirEmLotes(trx, 'importacoes', banco.comunidades.flatMap((c) => c.importacoes.map((i) => ({
      id: i.id, comunidadeId: c.id, eventoId: i.eventoId, encontroId: i.encontroId, tipo: i.tipo, arquivo: i.arquivo,
      criadoEm: i.criadoEm, importados: i.importados, criados: i.criados, ignorados: i.ignorados,
      alteracoes: JSON.stringify(i.alteracoes), desfeita: i.desfeita ? 1 : 0, desfeitaEm: i.desfeitaEm,
    }))));
  });
}

/** Garante a integridade referencial antes de gravar (ex.: backup editado à mão). */
export function sanearComunidade(c: Comunidade): Comunidade {
  const eventos = c.eventos.map((e) => ({
    ...e,
    inscricoes: e.inscricoes.filter((i, k, arr) => c.pessoas[i.pessoaId] && arr.findIndex((x) => x.pessoaId === i.pessoaId) === k),
    presencas: Object.fromEntries(Object.entries(e.presencas).map(([eid, mapa]) =>
      [eid, Object.fromEntries(Object.entries(mapa).filter(([pid]) => c.pessoas[pid]))])),
  }));
  const ids = new Set(eventos.map((e) => e.id));
  return { ...c, eventos, importacoes: c.importacoes.filter((i) => ids.has(i.eventoId)) };
}
