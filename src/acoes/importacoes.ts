'use server';

import { bancoPronto } from '@/lib/db/banco';
import { inscricaoDe } from '@/lib/dominio/regras';
import type { AlteracoesImportacao, EntradaInscrito, EntradaTeams, Resultado } from '@/lib/dominio/tipos';
import { emailValido, gerarId, normalizarEmail } from '@/lib/dominio/utilidades';
import { comEvento, falha, gravarPresenca, obterOuCriarPessoa, podarPessoasOrfas, revalidarTudo } from './auxiliares';

const LIMITE_LINHAS = 5000;

export type EntradaImportacao =
  | { tipo: 'teams'; eventoId: string; encontroId: string; arquivo: string; entradas: EntradaTeams[]; ignorados: number }
  | { tipo: 'inscritos'; eventoId: string; arquivo: string; entradas: EntradaInscrito[]; ignorados: number };

type Contagem = { importados: number; criados: number; ignorados: number };

/** Aplica as linhas lidas da planilha e registra tudo o que mudou (para poder desfazer). */
export async function importarPlanilha(d: EntradaImportacao): Promise<Resultado<Contagem>> {
  if (!Array.isArray(d.entradas) || d.entradas.length > LIMITE_LINHAS) return falha(`A planilha precisa ter até ${LIMITE_LINHAS} linhas.`);
  const r = await comEvento(d.eventoId, async ({ trx, evento, comunidade }) => {
    const alteracoes: AlteracoesImportacao = { pessoas: [], inscricoes: [], presencas: [] };
    let importados = 0, ignorados = Math.max(0, Math.round(+d.ignorados || 0));
    const valida = (e: { email: string }) => emailValido(normalizarEmail(e.email));
    ignorados += (d.entradas as { email: string }[]).filter((e) => !valida(e)).length;

    if (d.tipo === 'teams') {
      if (!evento.encontros.some((e) => e.id === d.encontroId)) return falha('Escolha o encontro.');
      const atuais = evento.presencas[d.encontroId] ?? {};
      for (const e of d.entradas.filter(valida)) {
        const p = await obterOuCriarPessoa(trx, comunidade.id, e, alteracoes.pessoas);
        const novo = Math.round(Math.max(0, +e.minutos || 0) * 10) / 10;
        const anterior = atuais[p.id];
        if (anterior === novo) { ignorados++; continue; }
        alteracoes.presencas.push({ encontroId: d.encontroId, pessoaId: p.id, anterior: anterior ?? null, novo });
        await gravarPresenca(trx, d.encontroId, p.id, novo);
        atuais[p.id] = novo;
        importados++;
      }
    } else {
      for (const e of d.entradas.filter(valida)) {
        const p = await obterOuCriarPessoa(trx, comunidade.id, e, alteracoes.pessoas);
        if (inscricaoDe(evento, p.id) || alteracoes.inscricoes.includes(p.id)) { ignorados++; continue; }
        await trx.insertInto('inscricoes').values({
          eventoId: evento.id, pessoaId: p.id, status: evento.tipo === 'jornada' && e.status === 'Selecionado' ? 'Selecionado' : 'Inscrito',
        }).execute();
        alteracoes.inscricoes.push(p.id);
        importados++;
      }
    }
    const contagem = { importados, criados: alteracoes.pessoas.length, ignorados };
    await trx.insertInto('importacoes').values({
      id: gerarId('i'), comunidadeId: comunidade.id, eventoId: evento.id, encontroId: d.tipo === 'teams' ? d.encontroId : null,
      tipo: d.tipo, arquivo: String(d.arquivo || 'planilha').slice(0, 255), criadoEm: new Date().toISOString(),
      alteracoes: JSON.stringify(alteracoes), desfeita: 0, desfeitaEm: null, ...contagem,
    }).execute();
    return {
      ok: true as const, ...contagem,
      mensagem: `Importação concluída: ${importados} importados, ${contagem.criados} novas pessoas, ${ignorados} ignorados.`,
    };
  });
  if (r.ok) revalidarTudo();
  return r;
}

/** Reverte só o que a importação alterou; mudanças posteriores nos mesmos registros são preservadas. */
export async function desfazerImportacao(importacaoId: string): Promise<Resultado> {
  const db = await bancoPronto();
  const imp = await db.selectFrom('importacoes').selectAll().where('id', '=', importacaoId).executeTakeFirst();
  if (!imp) return falha('Importação não encontrada.');
  if (imp.desfeita) return falha('Esta importação já foi desfeita.');
  const r = await comEvento(imp.eventoId, async ({ trx, evento, comunidade }) => {
    const alteracoes: AlteracoesImportacao = JSON.parse(imp.alteracoes);
    let revertidas = 0, preservadas = 0;
    for (const c of alteracoes.presencas) {
      if (!evento.encontros.some((e) => e.id === c.encontroId)) { preservadas++; continue; }
      const atual = evento.presencas[c.encontroId]?.[c.pessoaId] ?? null;
      const esperado = c.novo > 0 ? c.novo : null;
      if (atual !== esperado) { preservadas++; continue; } // alterado depois: preserva
      await gravarPresenca(trx, c.encontroId, c.pessoaId, c.anterior ?? 0);
      revertidas++;
    }
    for (const pid of alteracoes.inscricoes) {
      if (!inscricaoDe(evento, pid)) continue;
      await trx.deleteFrom('inscricoes').where('eventoId', '=', evento.id).where('pessoaId', '=', pid).execute();
      revertidas++;
    }
    await podarPessoasOrfas(trx, comunidade.id, alteracoes.pessoas);
    await trx.updateTable('importacoes').set({ desfeita: 1, desfeitaEm: new Date().toISOString() }).where('id', '=', importacaoId).execute();
    return {
      ok: true as const,
      mensagem: `Importação desfeita: ${revertidas} alterações revertidas${preservadas ? `, ${preservadas} preservadas por terem sido editadas depois` : ''}.`,
    };
  });
  if (r.ok) revalidarTudo();
  return r;
}
