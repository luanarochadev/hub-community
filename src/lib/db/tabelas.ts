/* Tipos das tabelas para o Kysely. As colunas ficam em snake_case no banco;
   o CamelCasePlugin converte para camelCase no código. Booleanos são inteiros 0/1
   para funcionar igual no SQLite e no Postgres. */
import type { Selectable } from 'kysely';

export interface TabelaConfiguracoes {
  id: number;
  percentualPresenca: number;
  percentualAprovacao: number;
  faltasRecorrentes: number;
}

export interface TabelaComunidades {
  id: string;
  nome: string;
  cor: string;
  ordem: number;
  criadoEm: string;
}

export interface TabelaPessoas {
  id: string;
  comunidadeId: string;
  email: string;
  nome: string;
  area: string;
}

export interface TabelaEventos {
  id: string;
  comunidadeId: string;
  tipo: string;
  nome: string;
  facilitador: string;
  tema: string;
  dataInicio: string;
  dataFim: string;
  inicioPadrao: string;
  fimPadrao: string;
  cancelado: number;
  totalManual: number | null;
  criadoEm: string;
}

export interface TabelaEncontros {
  id: string;
  eventoId: string;
  data: string;
  inicio: string;
  fim: string;
}

export interface TabelaInscricoes {
  eventoId: string;
  pessoaId: string;
  status: string;
  /** aprovado | reprovado | desistente (nulo = sem resultado) */
  resultado: string | null;
  resultadoEm: string | null;
}

export interface TabelaPresencas {
  encontroId: string;
  pessoaId: string;
  minutos: number;
}

export interface TabelaImportacoes {
  id: string;
  comunidadeId: string;
  eventoId: string;
  encontroId: string | null;
  tipo: string;
  arquivo: string;
  criadoEm: string;
  importados: number;
  criados: number;
  ignorados: number;
  /** JSON de AlteracoesImportacao */
  alteracoes: string;
  desfeita: number;
  desfeitaEm: string | null;
}

export interface EsquemaBanco {
  configuracoes: TabelaConfiguracoes;
  comunidades: TabelaComunidades;
  pessoas: TabelaPessoas;
  eventos: TabelaEventos;
  encontros: TabelaEncontros;
  inscricoes: TabelaInscricoes;
  presencas: TabelaPresencas;
  importacoes: TabelaImportacoes;
}

export type LinhaEvento = Selectable<TabelaEventos>;
export type LinhaImportacao = Selectable<TabelaImportacoes>;
