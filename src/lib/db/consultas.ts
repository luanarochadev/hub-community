/* Consultas de leitura usadas pelos Server Components e pelas Server Actions. */
import type { Kysely, Transaction } from 'kysely';
import { CONFIGURACOES_PADRAO, ehResultadoInscricao, ehTipoEvento } from '@/lib/dominio/constantes';
import type { BancoCompleto, Comunidade, Configuracoes, Evento, Importacao, ResumoComunidade } from '@/lib/dominio/tipos';
import { bancoPronto } from './banco';
import type { EsquemaBanco, LinhaEvento, LinhaImportacao } from './tabelas';

type Executor = Kysely<EsquemaBanco> | Transaction<EsquemaBanco>;

export async function listarComunidades(): Promise<ResumoComunidade[]> {
  const db = await bancoPronto();
  const [comunidades, eventos] = await Promise.all([
    db.selectFrom('comunidades').select(['id', 'nome', 'cor']).orderBy('ordem').orderBy('criadoEm').execute(),
    db.selectFrom('eventos').select('comunidadeId').execute(),
  ]);
  return comunidades.map((c) => ({ ...c, totalEventos: eventos.filter((e) => e.comunidadeId === c.id).length }));
}

export async function carregarConfiguracoes(db?: Executor): Promise<Configuracoes> {
  db ??= await bancoPronto();
  const linha = await db.selectFrom('configuracoes').selectAll().where('id', '=', 1).executeTakeFirst();
  if (!linha) return { ...CONFIGURACOES_PADRAO };
  return { percentualPresenca: linha.percentualPresenca, percentualAprovacao: linha.percentualAprovacao, faltasRecorrentes: linha.faltasRecorrentes };
}

const paraEvento = (e: LinhaEvento): Evento => ({
  id: e.id, tipo: ehTipoEvento(e.tipo) ? e.tipo : 'capacitacao', nome: e.nome, facilitador: e.facilitador, tema: e.tema,
  dataInicio: e.dataInicio, dataFim: e.dataFim, inicioPadrao: e.inicioPadrao, fimPadrao: e.fimPadrao,
  cancelado: !!e.cancelado, totalManual: e.totalManual == null ? null : Number(e.totalManual),
  encontros: [], inscricoes: [], presencas: {},
});

export const paraImportacao = (i: LinhaImportacao): Importacao => ({
  id: i.id, eventoId: i.eventoId, encontroId: i.encontroId, tipo: i.tipo === 'inscritos' ? 'inscritos' : 'teams', arquivo: i.arquivo,
  criadoEm: i.criadoEm, importados: Number(i.importados), criados: Number(i.criados), ignorados: Number(i.ignorados),
  alteracoes: JSON.parse(i.alteracoes), desfeita: !!i.desfeita, desfeitaEm: i.desfeitaEm,
});

/** Carrega a comunidade inteira (pessoas, eventos com encontros/inscrições/presenças e importações). */
export async function carregarComunidade(id: string, db?: Executor): Promise<Comunidade | null> {
  db ??= await bancoPronto();
  const c = await db.selectFrom('comunidades').select(['id', 'nome', 'cor']).where('id', '=', id).executeTakeFirst();
  if (!c) return null;
  const [pessoas, eventos, encontros, inscricoes, presencas, importacoes] = await Promise.all([
    db.selectFrom('pessoas').selectAll().where('comunidadeId', '=', id).execute(),
    db.selectFrom('eventos').selectAll().where('comunidadeId', '=', id).orderBy('criadoEm').execute(),
    db.selectFrom('encontros').innerJoin('eventos', 'eventos.id', 'encontros.eventoId')
      .selectAll('encontros').where('eventos.comunidadeId', '=', id).execute(),
    db.selectFrom('inscricoes').innerJoin('eventos', 'eventos.id', 'inscricoes.eventoId')
      .selectAll('inscricoes').where('eventos.comunidadeId', '=', id).execute(),
    db.selectFrom('presencas').innerJoin('encontros', 'encontros.id', 'presencas.encontroId').innerJoin('eventos', 'eventos.id', 'encontros.eventoId')
      .select(['presencas.encontroId', 'presencas.pessoaId', 'presencas.minutos', 'encontros.eventoId']).where('eventos.comunidadeId', '=', id).execute(),
    db.selectFrom('importacoes').selectAll().where('comunidadeId', '=', id).execute(),
  ]);
  const porId = new Map(eventos.map((e) => [e.id, paraEvento(e)]));
  encontros.forEach((m) => porId.get(m.eventoId)?.encontros.push({ id: m.id, data: m.data, inicio: m.inicio, fim: m.fim }));
  inscricoes.forEach((i) => porId.get(i.eventoId)?.inscricoes.push({
    pessoaId: i.pessoaId, status: i.status === 'Selecionado' ? 'Selecionado' : 'Inscrito',
    resultado: ehResultadoInscricao(i.resultado) ? i.resultado : null, resultadoEm: i.resultadoEm,
  }));
  presencas.forEach((p) => {
    const ev = porId.get(p.eventoId);
    if (ev) (ev.presencas[p.encontroId] ??= {})[p.pessoaId] = Number(p.minutos);
  });
  return {
    ...c,
    pessoas: Object.fromEntries(pessoas.map((p) => [p.id, { id: p.id, email: p.email, nome: p.nome, area: p.area }])),
    eventos: [...porId.values()],
    importacoes: importacoes.map(paraImportacao),
  };
}

/** Comunidade dona do evento. */
export async function comunidadeDoEvento(eventoId: string, db?: Executor) {
  db ??= await bancoPronto();
  const e = await db.selectFrom('eventos').select('comunidadeId').where('id', '=', eventoId).executeTakeFirst();
  return e?.comunidadeId ?? null;
}

export async function carregarBancoCompleto(): Promise<BancoCompleto> {
  const db = await bancoPronto();
  const ids = await db.selectFrom('comunidades').select('id').orderBy('ordem').orderBy('criadoEm').execute();
  const comunidades = await Promise.all(ids.map((c) => carregarComunidade(c.id, db)));
  return { versao: 2, configuracoes: await carregarConfiguracoes(db), comunidades: comunidades.filter((c): c is Comunidade => !!c) };
}
