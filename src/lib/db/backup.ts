/* Conversão de backups JSON. Aceita:
   - o formato deste projeto (versao: 2, comunidades: [...])
   - o backup exportado pelo protótipo HTML (version: 2, communities: {...}, order: [...]) */
import { CONFIGURACOES_PADRAO, CORES_COMUNIDADE, ehTipoEvento } from '@/lib/dominio/constantes';
import type { AlteracoesImportacao, BancoCompleto, Comunidade, Evento, Importacao, Pessoa } from '@/lib/dominio/tipos';
import { normalizarEmail } from '@/lib/dominio/utilidades';
import { sanearComunidade } from './gravacao';

/* eslint-disable @typescript-eslint/no-explicit-any */
const texto = (v: any) => (v == null ? '' : String(v));
const numero = (v: any, padrao: number) => (Number.isFinite(+v) && v !== '' && v != null ? +v : padrao);

export function converterBackup(bruto: any): BancoCompleto {
  if (!bruto || typeof bruto !== 'object') throw new Error('Arquivo de backup inválido.');
  if (bruto.versao === 2 && Array.isArray(bruto.comunidades)) return converterFormatoProjeto(bruto);
  if (bruto.version === 2 && bruto.communities) return converterFormatoHtml(bruto);
  throw new Error('Formato de backup não reconhecido.');
}

function converterFormatoProjeto(b: any): BancoCompleto {
  return {
    versao: 2,
    configuracoes: { ...CONFIGURACOES_PADRAO, ...(b.configuracoes ?? {}) },
    comunidades: (b.comunidades as Comunidade[]).map((c, i) => sanearComunidade({
      id: texto(c.id), nome: texto(c.nome), cor: c.cor || CORES_COMUNIDADE[i % CORES_COMUNIDADE.length],
      pessoas: c.pessoas ?? {}, eventos: (c.eventos ?? []).map((e) => ({ ...e, encontros: e.encontros ?? [], inscricoes: e.inscricoes ?? [], presencas: e.presencas ?? {} })),
      importacoes: c.importacoes ?? [],
    })),
  };
}

function converterFormatoHtml(b: any): BancoCompleto {
  const s = b.settings ?? {};
  const ordem: string[] = (b.order ?? Object.keys(b.communities)).filter((id: string) => b.communities[id]);
  const comunidades = ordem.map((id, i): Comunidade => {
    const c = b.communities[id];
    const pessoas: Record<string, Pessoa> = {};
    Object.values<any>(c.people ?? {}).forEach((p) => {
      pessoas[p.id] = { id: texto(p.id), email: normalizarEmail(p.email), nome: texto(p.name), area: texto(p.area) };
    });
    const eventos: Evento[] = (c.events ?? []).map((e: any) => {
      const presencas: Evento['presencas'] = {};
      Object.entries<any>(e.attendance ?? {}).forEach(([eid, mapa]) => {
        presencas[eid] = Object.fromEntries(Object.entries<any>(mapa ?? {}).map(([pid, v]) => [pid, +v || 0]));
      });
      return {
        id: texto(e.id), tipo: ehTipoEvento(e.type) ? e.type : 'capacitacao', nome: texto(e.name), facilitador: texto(e.facilitator),
        tema: texto(e.theme), dataInicio: texto(e.startDate), dataFim: texto(e.endDate),
        inicioPadrao: texto(e.defStart) || '19:00', fimPadrao: texto(e.defEnd) || '20:00', cancelado: !!e.cancelled,
        totalManual: e.manualTotal == null || e.manualTotal === '' ? null : +e.manualTotal,
        encontros: (e.meetings ?? []).map((m: any) => ({ id: texto(m.id), data: texto(m.date), inicio: texto(m.start), fim: texto(m.end) })),
        inscricoes: (e.enrollments ?? []).map((i: any) => ({ pessoaId: texto(i.personId), status: i.status === 'Selecionado' ? 'Selecionado' : 'Inscrito' })),
        presencas,
      };
    });
    const importacoes: Importacao[] = (c.imports ?? []).map((i: any) => {
      const alt = i.changes ?? {};
      const alteracoes: AlteracoesImportacao = {
        pessoas: alt.persons ?? [], inscricoes: alt.enroll ?? [],
        presencas: (alt.att ?? []).map((a: any) => ({ encontroId: a.mid, pessoaId: a.pid, anterior: a.prev ?? null, novo: +a.next || 0 })),
      };
      return {
        id: texto(i.id), eventoId: texto(i.eventId), encontroId: i.meetingId ?? null, tipo: i.kind === 'enroll' ? 'inscritos' : 'teams',
        arquivo: texto(i.file), criadoEm: texto(i.at) || new Date().toISOString(), importados: numero(i.imported, 0),
        criados: numero(i.created, 0), ignorados: numero(i.ignored, 0), alteracoes, desfeita: !!i.undone, desfeitaEm: i.undoneAt ?? null,
      };
    });
    return sanearComunidade({ id: texto(c.id), nome: texto(c.name), cor: c.color || CORES_COMUNIDADE[i % CORES_COMUNIDADE.length], pessoas, eventos, importacoes });
  });
  return {
    versao: 2,
    configuracoes: {
      percentualPresenca: numero(s.presencePct, CONFIGURACOES_PADRAO.percentualPresenca),
      percentualAprovacao: numero(s.approvalPct, CONFIGURACOES_PADRAO.percentualAprovacao),
      faltasRecorrentes: numero(s.recurrentAbsences, CONFIGURACOES_PADRAO.faltasRecorrentes),
    },
    comunidades,
  };
}
