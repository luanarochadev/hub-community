'use server';

import { bancoPronto } from '@/lib/db/banco';
import { ehTipoEvento, TIPOS } from '@/lib/dominio/constantes';
import { validarEventoSerie, validarEventoUnico } from '@/lib/dominio/regras';
import type { Encontro, Resultado, TipoEvento } from '@/lib/dominio/tipos';
import { gerarId } from '@/lib/dominio/utilidades';
import { comEvento, falha, podarPessoasOrfas, revalidarTudo } from './auxiliares';

export interface EntradaEventoSerie {
  id?: string;
  comunidadeId: string;
  tipo: TipoEvento;
  nome: string;
  facilitador: string;
  dataInicio: string;
  dataFim: string;
  inicioPadrao: string;
  fimPadrao: string;
  encontros: Encontro[];
}

/** Cria ou atualiza capacitação / jornada (eventos com vários encontros). */
export async function salvarEventoSerie(d: EntradaEventoSerie): Promise<Resultado<{ eventoId: string }>> {
  if (!ehTipoEvento(d.tipo) || !TIPOS[d.tipo].serie) return falha('Tipo de evento inválido.');
  const encontros = (d.encontros ?? []).map((e) => ({ id: String(e.id), data: String(e.data ?? ''), inicio: String(e.inicio ?? ''), fim: String(e.fim ?? '') }));
  const dados = { ...d, nome: String(d.nome ?? ''), facilitador: String(d.facilitador ?? '').trim(), encontros };
  const erros = validarEventoSerie(dados);
  if (erros.length) return falha(...erros);
  const campos = {
    nome: dados.nome.trim(), facilitador: dados.facilitador, dataInicio: d.dataInicio, dataFim: d.dataFim ?? '',
    inicioPadrao: d.inicioPadrao, fimPadrao: d.fimPadrao,
  };

  if (!d.id) {
    const db = await bancoPronto();
    const existe = await db.selectFrom('comunidades').select('id').where('id', '=', d.comunidadeId).executeTakeFirst();
    if (!existe) return falha('Comunidade não encontrada.');
    const eventoId = gerarId('e');
    await db.transaction().execute(async (trx) => {
      await trx.insertInto('eventos').values({
        id: eventoId, comunidadeId: d.comunidadeId, tipo: d.tipo, tema: '', cancelado: 0, totalManual: null, criadoEm: new Date().toISOString(), ...campos,
      }).execute();
      await trx.insertInto('encontros').values(encontros.map((e) => ({ ...e, id: gerarId('m'), eventoId }))).execute();
    });
    revalidarTudo();
    return { ok: true, eventoId, mensagem: 'Evento salvo.' };
  }

  const r = await comEvento(d.id, async ({ trx, evento }) => {
    await trx.updateTable('eventos').set(campos).where('id', '=', evento.id).execute();
    const atuais = new Set(evento.encontros.map((e) => e.id));
    const mantidos = encontros.filter((e) => atuais.has(e.id));
    const removidos = [...atuais].filter((id) => !mantidos.some((e) => e.id === id));
    if (removidos.length) await trx.deleteFrom('encontros').where('id', 'in', removidos).execute(); // presenças caem em cascata
    for (const e of mantidos) await trx.updateTable('encontros').set({ data: e.data, inicio: e.inicio, fim: e.fim }).where('id', '=', e.id).execute();
    const novos = encontros.filter((e) => !atuais.has(e.id));
    if (novos.length) await trx.insertInto('encontros').values(novos.map((e) => ({ ...e, id: gerarId('m'), eventoId: evento.id }))).execute();
    return { ok: true as const, eventoId: evento.id, mensagem: 'Alterações salvas.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

export interface EntradaEventoUnico {
  id?: string;
  comunidadeId: string;
  tipo: TipoEvento;
  nome: string;
  tema: string;
  data: string;
  inicio: string;
  fim: string;
  facilitador: string;
  totalManual: string;
  cancelado: boolean;
}

/** Cria ou atualiza meetup / onboarding / fórum (encontro único). */
export async function salvarEventoUnico(d: EntradaEventoUnico): Promise<Resultado<{ eventoId: string }>> {
  if (!ehTipoEvento(d.tipo) || TIPOS[d.tipo].serie) return falha('Tipo de evento inválido.');
  const dados = { ...d, nome: String(d.nome ?? ''), tema: String(d.tema ?? ''), facilitador: String(d.facilitador ?? ''), totalManual: String(d.totalManual ?? '') };
  const erros = validarEventoUnico(dados);
  if (erros.length) return falha(...erros);
  const campos = {
    nome: dados.nome.trim(), tema: dados.tema.trim(), facilitador: dados.facilitador.trim(), dataInicio: d.data, dataFim: d.data,
    inicioPadrao: d.inicio, fimPadrao: d.fim, totalManual: dados.totalManual === '' ? null : Math.round(+dados.totalManual), cancelado: d.cancelado ? 1 : 0,
  };

  if (!d.id) {
    const db = await bancoPronto();
    const existe = await db.selectFrom('comunidades').select('id').where('id', '=', d.comunidadeId).executeTakeFirst();
    if (!existe) return falha('Comunidade não encontrada.');
    const eventoId = gerarId('e');
    await db.transaction().execute(async (trx) => {
      await trx.insertInto('eventos').values({ id: eventoId, comunidadeId: d.comunidadeId, tipo: d.tipo, criadoEm: new Date().toISOString(), ...campos }).execute();
      await trx.insertInto('encontros').values({ id: gerarId('m'), eventoId, data: d.data, inicio: d.inicio, fim: d.fim }).execute();
    });
    revalidarTudo();
    return { ok: true, eventoId, mensagem: 'Evento salvo.' };
  }

  const r = await comEvento(d.id, async ({ trx, evento }) => {
    await trx.updateTable('eventos').set(campos).where('id', '=', evento.id).execute();
    const [primeiro, ...extras] = evento.encontros;
    if (extras.length) await trx.deleteFrom('encontros').where('id', 'in', extras.map((e) => e.id)).execute();
    if (primeiro) await trx.updateTable('encontros').set({ data: d.data, inicio: d.inicio, fim: d.fim }).where('id', '=', primeiro.id).execute();
    else await trx.insertInto('encontros').values({ id: gerarId('m'), eventoId: evento.id, data: d.data, inicio: d.inicio, fim: d.fim }).execute();
    return { ok: true as const, eventoId: evento.id, mensagem: 'Evento salvo.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

export async function excluirEvento(eventoId: string): Promise<Resultado> {
  const r = await comEvento(eventoId, async ({ trx, comunidade }) => {
    await trx.deleteFrom('eventos').where('id', '=', eventoId).execute();
    await podarPessoasOrfas(trx, comunidade.id);
    return { ok: true as const, mensagem: 'Evento excluído.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}
