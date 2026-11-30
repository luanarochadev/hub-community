'use server';

import { RESULTADOS } from '@/lib/dominio/constantes';
import { ehSerie, foraDaLista, inscricaoDe, podeReceberResultado } from '@/lib/dominio/regras';
import type { Resultado, ResultadoInscricao, StatusInscricao } from '@/lib/dominio/tipos';
import { emailValido, normalizarEmail, plural } from '@/lib/dominio/utilidades';
import { comEvento, falha, obterOuCriarPessoa, podarPessoasOrfas, revalidarTudo } from './auxiliares';

const statusValido = (s: unknown): StatusInscricao => (s === 'Selecionado' ? 'Selecionado' : 'Inscrito');

export interface EntradaInscrito {
  email: string;
  nome: string;
  area: string;
  status: StatusInscricao;
}

export async function adicionarInscrito(eventoId: string, d: EntradaInscrito): Promise<Resultado> {
  const email = normalizarEmail(d.email);
  if (!emailValido(email)) return falha('Informe um e-mail válido.');
  const r = await comEvento(eventoId, async ({ trx, evento, comunidade }) => {
    if (!ehSerie(evento)) return falha('Este tipo de evento não tem inscrições.');
    const existente = Object.values(comunidade.pessoas).find((p) => p.email === email);
    if (existente && inscricaoDe(evento, existente.id)) return falha('Esta pessoa já está inscrita.');
    if (!existente && !String(d.nome ?? '').trim()) return falha('Informe o nome da nova pessoa.');
    const p = existente ?? (await obterOuCriarPessoa(trx, comunidade.id, { email, nome: d.nome, area: d.area }));
    await trx.insertInto('inscricoes').values({ eventoId, pessoaId: p.id, status: evento.tipo === 'jornada' ? statusValido(d.status) : 'Inscrito' }).execute();
    return { ok: true as const, mensagem: existente ? 'Pessoa existente reaproveitada e inscrita.' : 'Nova pessoa cadastrada e inscrita.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

/** Inscreve pessoas que tiveram presença mas estavam fora da lista. Sem ids: todas. */
export async function inscreverForaDaLista(eventoId: string, pessoaIds?: string[]): Promise<Resultado> {
  const r = await comEvento(eventoId, async ({ trx, evento, comunidade }) => {
    const fora = foraDaLista(evento, comunidade.pessoas).filter((pid) => !pessoaIds || pessoaIds.includes(pid));
    if (fora.length) await trx.insertInto('inscricoes').values(fora.map((pessoaId) => ({ eventoId, pessoaId, status: 'Inscrito' }))).execute();
    return { ok: true as const, mensagem: fora.length === 1 && pessoaIds ? 'Adicionado aos inscritos.' : `${plural(fora.length, 'pessoa adicionada', 'pessoas adicionadas')} aos inscritos.` };
  });
  if (r.ok) revalidarTudo();
  return r;
}

export async function alterarStatusInscricoes(eventoId: string, pessoaIds: string[], status: StatusInscricao): Promise<Resultado> {
  const st = statusValido(status);
  const r = await comEvento(eventoId, async ({ trx, evento }) => {
    const alvo = evento.inscricoes.filter((i) => pessoaIds.includes(i.pessoaId) && i.status !== st).map((i) => i.pessoaId);
    if (alvo.length) await trx.updateTable('inscricoes').set({ status: st }).where('eventoId', '=', eventoId).where('pessoaId', 'in', alvo).execute();
    // Quem deixa de ser selecionado perde aprovação/reprovação (desistência é mantida).
    if (alvo.length && st === 'Inscrito')
      await trx.updateTable('inscricoes').set({ resultado: null, resultadoEm: null })
        .where('eventoId', '=', eventoId).where('pessoaId', 'in', alvo).where('resultado', 'in', ['aprovado', 'reprovado']).execute();
    return { ok: true as const, mensagem: `${plural(alvo.length, 'inscrito atualizado', 'inscritos atualizados')} para “${st}”.` };
  });
  if (r.ok) revalidarTudo();
  return r;
}

/** Remove inscrição e presenças da pessoa neste evento. */
export async function removerParticipante(eventoId: string, pessoaId: string): Promise<Resultado> {
  const r = await comEvento(eventoId, async ({ trx, evento, comunidade }) => {
    await trx.deleteFrom('inscricoes').where('eventoId', '=', eventoId).where('pessoaId', '=', pessoaId).execute();
    const encontros = evento.encontros.map((e) => e.id);
    if (encontros.length) await trx.deleteFrom('presencas').where('pessoaId', '=', pessoaId).where('encontroId', 'in', encontros).execute();
    await podarPessoasOrfas(trx, comunidade.id, [pessoaId]);
    return { ok: true as const, mensagem: 'Participante removido.' };
  });
  if (r.ok) revalidarTudo();
  return r;
}

/** Define (ou limpa, com null) o resultado da jornada para vários inscritos de uma vez. */
export async function definirResultadoInscricoes(eventoId: string, pessoaIds: string[], resultado: ResultadoInscricao | null): Promise<Resultado> {
  if (resultado !== null && !(resultado in RESULTADOS)) return falha('Resultado inválido.');
  if (!Array.isArray(pessoaIds) || !pessoaIds.length) return falha('Marque ao menos um inscrito.');
  const r = await comEvento(eventoId, async ({ trx, evento }) => {
    if (evento.tipo !== 'jornada') return falha('Resultado só existe para jornadas.');
    const marcadas = evento.inscricoes.filter((i) => pessoaIds.includes(i.pessoaId));
    const aplicaveis = marcadas.filter((i) => podeReceberResultado(evento, i, resultado) && (i.resultado ?? null) !== resultado);
    const ignoradasPorStatus = marcadas.filter((i) => !podeReceberResultado(evento, i, resultado)).length;
    if (aplicaveis.length)
      await trx.updateTable('inscricoes')
        .set({ resultado, resultadoEm: resultado ? new Date().toISOString() : null })
        .where('eventoId', '=', eventoId).where('pessoaId', 'in', aplicaveis.map((i) => i.pessoaId)).execute();
    const rotulo = resultado ? `“${RESULTADOS[resultado].rotulo}”` : 'sem resultado';
    const aviso = ignoradasPorStatus ? ` ${plural(ignoradasPorStatus, 'inscrito não selecionado foi ignorado', 'inscritos não selecionados foram ignorados')} (só selecionados podem ser aprovados ou reprovados).` : '';
    return { ok: true as const, mensagem: `${plural(aplicaveis.length, 'inscrito atualizado', 'inscritos atualizados')} para ${rotulo}.${aviso}` };
  });
  if (r.ok) revalidarTudo();
  return r;
}
