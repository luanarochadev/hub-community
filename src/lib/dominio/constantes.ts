import type { Configuracoes, ResultadoInscricao, TipoEvento } from './tipos';

export interface DefinicaoTipo {
  rotulo: string;
  plural: string;
  novo: string;
  /** Eventos em série têm vários encontros e lista de inscritos. */
  serie: boolean;
  cor: string;
  tom: string;
}

export const TIPOS: Record<TipoEvento, DefinicaoTipo> = {
  capacitacao: { rotulo: 'Capacitação', plural: 'Capacitações', novo: '+ Nova capacitação', serie: true, cor: '#004254', tom: '#dbe8eb' },
  jornada: { rotulo: 'Jornada', plural: 'Jornadas', novo: '+ Nova jornada', serie: true, cor: '#534199', tom: '#ebe6fd' },
  meetup: { rotulo: 'Meetup', plural: 'Meetups', novo: '+ Novo meetup', serie: false, cor: '#b54c04', tom: '#ffe8d8' },
  onboarding: { rotulo: 'Onboarding', plural: 'Onboardings', novo: '+ Novo onboarding', serie: false, cor: '#246b4e', tom: '#dcf3dc' },
  forum: { rotulo: 'Fórum', plural: 'Fóruns', novo: '+ Novo fórum', serie: false, cor: '#565652', tom: '#ebeae4' },
};

export const ORDEM_TIPOS: TipoEvento[] = ['capacitacao', 'jornada', 'meetup', 'onboarding', 'forum'];

export const ehTipoEvento = (v: unknown): v is TipoEvento => typeof v === 'string' && v in TIPOS;

export const RESULTADOS: Record<ResultadoInscricao, { rotulo: string; plural: string }> = {
  aprovado: { rotulo: 'Aprovado', plural: 'Aprovados' },
  reprovado: { rotulo: 'Reprovado', plural: 'Reprovados' },
  desistente: { rotulo: 'Desistente', plural: 'Desistentes' },
};
export const ehResultadoInscricao = (v: unknown): v is ResultadoInscricao => typeof v === 'string' && v in RESULTADOS;

export const CORES_COMUNIDADE = ['#65d16f', '#9c85ff', '#fc8535', '#aaaa9f', '#a9e8a7', '#c0b3f8'];

export const CONFIGURACOES_PADRAO: Configuracoes = {
  percentualPresenca: 75,
  percentualAprovacao: 75,
  faltasRecorrentes: 2,
};
