/* Modelo de domínio do Community Hub (compartilhado entre servidor e cliente). */

export type TipoEvento = 'capacitacao' | 'jornada' | 'meetup' | 'onboarding' | 'forum';
export type StatusInscricao = 'Inscrito' | 'Selecionado';
/** Resultado final do inscrito na jornada (definido pela coordenação). */
export type ResultadoInscricao = 'aprovado' | 'reprovado' | 'desistente';
export type TipoImportacao = 'inscritos' | 'teams';

/** Situação de uma pessoa em um encontro. */
export type StatusPresenca = 'presente' | 'parcial' | 'falta' | 'futuro';

export type StatusEvento = 'cancelado' | 'rascunho' | 'concluido' | 'andamento' | 'agendado';

export interface Configuracoes {
  /** % mínimo da duração do encontro para contar presença. */
  percentualPresenca: number;
  /** % mínimo de frequência para aprovação no evento. */
  percentualAprovacao: number;
  /** Quantidade de faltas seguidas que caracteriza falta recorrente. */
  faltasRecorrentes: number;
}

export interface Pessoa {
  id: string;
  email: string;
  nome: string;
  area: string;
}

export interface Encontro {
  id: string;
  /** AAAA-MM-DD */
  data: string;
  /** HH:mm */
  inicio: string;
  /** HH:mm */
  fim: string;
}

export interface Inscricao {
  pessoaId: string;
  status: StatusInscricao;
  /** Nulo enquanto não houver decisão. */
  resultado?: ResultadoInscricao | null;
  /** ISO UTC de quando o resultado foi definido. */
  resultadoEm?: string | null;
}

/** encontroId → pessoaId → minutos presentes */
export type MapaPresencas = Record<string, Record<string, number>>;

export interface Evento {
  id: string;
  tipo: TipoEvento;
  nome: string;
  facilitador: string;
  tema: string;
  dataInicio: string;
  dataFim: string;
  inicioPadrao: string;
  fimPadrao: string;
  cancelado: boolean;
  totalManual: number | null;
  encontros: Encontro[];
  inscricoes: Inscricao[];
  presencas: MapaPresencas;
}

export interface AlteracaoPresenca {
  encontroId: string;
  pessoaId: string;
  anterior: number | null;
  novo: number;
}

export interface AlteracoesImportacao {
  pessoas: string[];
  inscricoes: string[];
  presencas: AlteracaoPresenca[];
}

export interface Importacao {
  id: string;
  eventoId: string;
  encontroId: string | null;
  tipo: TipoImportacao;
  arquivo: string;
  criadoEm: string;
  importados: number;
  criados: number;
  ignorados: number;
  alteracoes: AlteracoesImportacao;
  desfeita: boolean;
  desfeitaEm: string | null;
}

export interface Comunidade {
  id: string;
  nome: string;
  cor: string;
  pessoas: Record<string, Pessoa>;
  eventos: Evento[];
  importacoes: Importacao[];
}

export interface ResumoComunidade {
  id: string;
  nome: string;
  cor: string;
  totalEventos: number;
}

/** Banco completo (usado em backup, restauração e dados de demonstração). */
export interface BancoCompleto {
  versao: 2;
  configuracoes: Configuracoes;
  comunidades: Comunidade[];
}

/** Linha lida de um relatório de presença do Teams. */
export interface EntradaTeams {
  email: string;
  nome: string;
  area: string;
  minutos: number;
}

/** Linha lida de uma lista de inscritos. */
export interface EntradaInscrito {
  email: string;
  nome: string;
  area: string;
  status: StatusInscricao;
}

/** Retorno padrão das Server Actions. */
export type Resultado<T = object> = ({ ok: true; mensagem?: string } & T) | { ok: false; erros: string[] };
