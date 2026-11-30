'use server';

import { ehSerie, validarEncontros } from '@/lib/dominio/regras';
import type { Resultado } from '@/lib/dominio/tipos';
import { gerarId, plural } from '@/lib/dominio/utilidades';
import { comEvento, falha, gravarPresenca, minutosValidos, revalidarTudo } from './auxiliares';

export interface EntradaEncontro {
  data: string;
  inicio: string;
  fim: string;
}

/** Cria (encontroId nulo) ou edita um encontro. */
export async function salvarEncontro(eventoId: string, encontroId: string | null, d: EntradaEncontro): Promise<Resultado> {
  const dados = { data: String(d.data ?? ''), inicio: String(d.inicio ?? ''), fim: String(d.fim ?? '') };
  const r = await comEvento(eventoId, async ({ trx, evento }) => {
    if (encontroId && !evento.encontros.some((e) => e.id === encontroId)) return falha('Encontro não encontrado.');
    const teste = {
      ...evento,
      encontros: encontroId ? evento.encontros.map((e) => (e.id === encontroId ? { ...e, ...dados } : e)) : [...evento.encontros, { id: '__novo', ...dados }],
    };
    const erros = [...(dados.data ? [] : ['Informe a data.']), ...validarEncontros(teste).erros];
    if (erros.length) return falha(...erros);
    if (encontroId) await trx.updateTable('encontros').set(dados).where('id', '=', encontroId).execute();
    else await trx.insertInto('encontros').values({ id: gerarId('m'), eventoId, ...dados }).execute();
    if (!ehSerie(evento))
      await trx.updateTable('eventos').set({ dataInicio: dados.data, dataFim: dados.data, inicioPadrao: dados.inicio, fimPadrao: dados.fim }).where('id', '=', eventoId).execute();
    return { ok: true as const, mensagem: 'Encontro salvo.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

export async function excluirEncontro(eventoId: string, encontroId: string): Promise<Resultado> {
  const r = await comEvento(eventoId, async ({ trx, evento }) => {
    if (!evento.encontros.some((e) => e.id === encontroId)) return falha('Encontro não encontrado.');
    if (evento.encontros.length === 1) return falha('O evento precisa ter ao menos um encontro.');
    await trx.deleteFrom('encontros').where('id', '=', encontroId).execute();
    return { ok: true as const, mensagem: 'Encontro excluído.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

/** Minutos de uma pessoa em cada encontro do evento. */
export async function salvarPresencasPessoa(eventoId: string, pessoaId: string, valores: Record<string, number>): Promise<Resultado> {
  const r = await comEvento(eventoId, async ({ trx, evento, comunidade }) => {
    if (!comunidade.pessoas[pessoaId]) return falha('Pessoa não encontrada.');
    for (const e of evento.encontros) if (e.id in valores) await gravarPresenca(trx, e.id, pessoaId, minutosValidos(valores[e.id]));
    return { ok: true as const, mensagem: 'Presença atualizada.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

/** Substitui todas as presenças de um encontro. */
export async function salvarPresencasEncontro(eventoId: string, encontroId: string, valores: Record<string, number>): Promise<Resultado> {
  const r = await comEvento(eventoId, async ({ trx, evento, comunidade }) => {
    if (!evento.encontros.some((e) => e.id === encontroId)) return falha('Encontro não encontrado.');
    await trx.deleteFrom('presencas').where('encontroId', '=', encontroId).execute();
    const linhas = Object.entries(valores)
      .filter(([pid]) => comunidade.pessoas[pid])
      .map(([pessoaId, v]) => ({ encontroId, pessoaId, minutos: minutosValidos(v) }))
      .filter((l) => l.minutos > 0);
    if (linhas.length) await trx.insertInto('presencas').values(linhas).execute();
    return { ok: true as const, mensagem: `Presenças salvas (${plural(linhas.length, 'pessoa', 'pessoas')}).` };
  });
  if (r.ok) revalidarTudo();
  return r;
}
