/* Regras de negócio: presença, frequência, status e indicadores.
   Funções puras — rodam igual no servidor e no navegador. */
import { TIPOS } from './constantes';
import type { Comunidade, Configuracoes, Encontro, Evento, Inscricao, Pessoa, ResultadoInscricao, StatusEvento, StatusInscricao, StatusPresenca } from './tipos';
import { duracao, formatarData, jaPassou, paraMinutos } from './utilidades';

export const encontrosOrdenados = <T extends Encontro>(ev: { encontros: T[] }) =>
  [...ev.encontros].sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));

export const ehSerie = (ev: Pick<Evento, 'tipo'>) => TIPOS[ev.tipo].serie;
export const temTotalManual = (ev: Pick<Evento, 'totalManual'>) => ev.totalManual != null;

/** Classifica minutos presentes em relação à duração do encontro. */
export function classificarMinutos(minutos: number, duracaoMin: number, cfg: Configuracoes): Exclude<StatusPresenca, 'futuro'> {
  if (minutos <= 0) return 'falta';
  return (minutos / (duracaoMin || 1)) * 100 >= cfg.percentualPresenca ? 'presente' : 'parcial';
}

export const minutosDe = (ev: Evento, encontroId: string, pessoaId: string) => ev.presencas[encontroId]?.[pessoaId] ?? 0;

export const statusNoEncontro = (ev: Evento, e: Encontro, pessoaId: string, cfg: Configuracoes) =>
  classificarMinutos(minutosDe(ev, e.id, pessoaId), duracao(e), cfg);

export const temPresenca = (ev: Evento, e: Encontro) => Object.values(ev.presencas[e.id] ?? {}).some((v) => v > 0);

/** Pessoas com algum minuto de presença no evento. */
export function idsPresentes(ev: Evento) {
  const ids = new Set<string>();
  for (const eid in ev.presencas) for (const pid in ev.presencas[eid]) if (ev.presencas[eid][pid] > 0) ids.add(pid);
  return [...ids];
}

export const inscricaoDe = (ev: Evento, pessoaId: string) => ev.inscricoes.find((i) => i.pessoaId === pessoaId);

/** Desistentes saem da base de cálculo de participação e frequência. */
export const ehDesistente = (i: Inscricao | undefined) => i?.resultado === 'desistente';

/** Aprovar/reprovar só vale para selecionados; desistência vale para qualquer inscrito. */
export function podeReceberResultado(ev: Pick<Evento, 'tipo'>, i: Inscricao, resultado: ResultadoInscricao | null) {
  if (ev.tipo !== 'jornada') return false;
  if (resultado === null || resultado === 'desistente') return true;
  return i.status === 'Selecionado';
}

/** Pessoas que entram na base de cálculo (inscritos sem desistência; na jornada, só selecionados). */
export function idsContabilizados(ev: Evento) {
  if (!ehSerie(ev)) return idsPresentes(ev);
  return ev.inscricoes.filter((i) => !ehDesistente(i) && (ev.tipo !== 'jornada' || i.status === 'Selecionado')).map((i) => i.pessoaId);
}

/** Contagem dos resultados definidos (aprovado/reprovado/desistente). */
export function contagemResultados(ev: Evento) {
  const c: Record<ResultadoInscricao, number> = { aprovado: 0, reprovado: 0, desistente: 0 };
  ev.inscricoes.forEach((i) => { if (i.resultado) c[i.resultado]++; });
  return c;
}

/** Pessoas com presença mas sem inscrição (só para eventos em série). */
export function foraDaLista(ev: Evento, pessoas: Record<string, Pessoa>) {
  if (!ehSerie(ev)) return [];
  const inscritos = new Set(ev.inscricoes.map((i) => i.pessoaId));
  return idsPresentes(ev).filter((pid) => !inscritos.has(pid) && pessoas[pid]);
}

export interface PassoSequencia {
  encontro: Encontro;
  status: StatusPresenca;
  minutos: number;
}

export function estatisticasPessoa(ev: Evento, pessoaId: string, cfg: Configuracoes) {
  const encontros = encontrosOrdenados(ev);
  let presentes = 0, parciais = 0, faltas = 0, sequencia = 0, maiorSequenciaFaltas = 0, totalMinutos = 0, realizados = 0, futuros = 0;
  const passos: PassoSequencia[] = encontros.map((e) => {
    const minutos = minutosDe(ev, e.id, pessoaId);
    if (!jaPassou(e)) {
      futuros++;
      return { encontro: e, status: 'futuro', minutos };
    }
    realizados++;
    totalMinutos += minutos;
    const status = statusNoEncontro(ev, e, pessoaId, cfg);
    if (status === 'presente') presentes++;
    else if (status === 'parcial') parciais++;
    else faltas++;
    if (status === 'falta') {
      sequencia++;
      maiorSequenciaFaltas = Math.max(maiorSequenciaFaltas, sequencia);
    } else sequencia = 0;
    return { encontro: e, status, minutos };
  });
  const meta = cfg.percentualAprovacao;
  const frequencia = realizados ? (presentes / realizados) * 100 : null;
  const atingiu = frequencia !== null && frequencia >= meta;
  const emAndamento = !atingiu && futuros > 0 && encontros.length > 0 && ((presentes + futuros) / encontros.length) * 100 >= meta;
  return { passos, presentes, parciais, faltas, realizados, futuros, frequencia, atingiu, emAndamento, maiorSequenciaFaltas, totalMinutos };
}
export type EstatisticasPessoa = ReturnType<typeof estatisticasPessoa>;

export function statusEvento(ev: Evento): StatusEvento {
  if (ev.cancelado) return 'cancelado';
  if (!ev.encontros.length) return 'rascunho';
  const realizados = ev.encontros.filter(jaPassou).length;
  if (realizados === ev.encontros.length) return 'concluido';
  if (realizados > 0) return 'andamento';
  return 'agendado';
}

export function estatisticasEvento(ev: Evento, cfg: Configuracoes) {
  const encontros = encontrosOrdenados(ev);
  const realizados = encontros.filter(jaPassou);
  const ids = idsContabilizados(ev);
  let presencasValidas = 0;
  realizados.forEach((e) => ids.forEach((pid) => { if (statusNoEncontro(ev, e, pid, cfg) === 'presente') presencasValidas++; }));
  const serie = ehSerie(ev);
  const participacao = serie && ids.length && realizados.length ? (presencasValidas / (ids.length * realizados.length)) * 100 : null;
  const aprovados = serie ? ids.filter((pid) => estatisticasPessoa(ev, pid, cfg).atingiu).length : 0;
  let participantes = 0;
  if (!serie) {
    const e = encontros[0];
    const reais = e ? idsPresentes(ev).filter((pid) => statusNoEncontro(ev, e, pid, cfg) === 'presente').length : 0;
    participantes = (!e || !temPresenca(ev, e)) && temTotalManual(ev) ? (ev.totalManual as number) : reais;
  }
  return {
    encontros, realizados, ids, presencasValidas, participacao, aprovados, participantes,
    cargaHoraria: encontros.reduce((a, e) => a + duracao(e), 0),
  };
}

export function indicadoresComunidade(c: Comunidade, cfg: Configuracoes) {
  const ativos = c.eventos.filter((e) => !e.cancelado);
  const realizados = ativos.filter((e) => e.encontros.some(jaPassou)).length;
  let participacoes = 0;
  const unicas = new Set<string>();
  ativos.forEach((ev) => {
    const selecionados = ev.tipo === 'jornada' ? new Set(idsContabilizados(ev)) : null;
    ev.encontros.forEach((e) => {
      const mapa = ev.presencas[e.id] ?? {};
      for (const pid in mapa) {
        if (selecionados && !selecionados.has(pid)) continue;
        if (statusNoEncontro(ev, e, pid, cfg) === 'presente') {
          participacoes++;
          const p = c.pessoas[pid];
          if (p) unicas.add(p.email);
        }
      }
      if (!ehSerie(ev) && !temPresenca(ev, e) && jaPassou(e) && temTotalManual(ev)) participacoes += ev.totalManual || 0;
    });
  });
  return {
    realizados, total: c.eventos.length, cancelados: c.eventos.length - ativos.length,
    participacoes, pessoasUnicas: unicas.size, pessoasNaBase: Object.keys(c.pessoas).length,
  };
}

/* ---------- Participantes ---------- */
export type FiltroParticipante = 'todos' | 'atingiu' | 'baixa' | 'nunca' | 'recorrentes' | 'andamento' | 'fora' | 'aprovados' | 'reprovados' | 'desistentes';

export interface LinhaParticipante {
  pessoaId: string;
  pessoa: Pessoa;
  status: StatusInscricao | null;
  resultado: ResultadoInscricao | null;
  fora: boolean;
  estat: EstatisticasPessoa;
  contabilizado: boolean;
  filtros: Record<FiltroParticipante, boolean>;
}

export function linhasParticipantes(ev: Evento, pessoas: Record<string, Pessoa>, cfg: Configuracoes): LinhaParticipante[] {
  const serie = ehSerie(ev);
  type Base = { pessoaId: string; status: StatusInscricao | null; resultado: ResultadoInscricao | null; fora: boolean };
  const base: Base[] = serie
    ? [
        ...ev.inscricoes.filter((i) => pessoas[i.pessoaId]).map((i): Base => ({ pessoaId: i.pessoaId, status: i.status, resultado: i.resultado ?? null, fora: false })),
        ...foraDaLista(ev, pessoas).map((pessoaId): Base => ({ pessoaId, status: null, resultado: null, fora: true })),
      ]
    : idsPresentes(ev).filter((pid) => pessoas[pid]).map((pessoaId): Base => ({ pessoaId, status: null, resultado: null, fora: false }));
  const n = cfg.faltasRecorrentes;
  return base
    .map((l) => {
      const estat = estatisticasPessoa(ev, l.pessoaId, cfg);
      const contabilizado = serie ? !l.fora && l.resultado !== 'desistente' && (ev.tipo !== 'jornada' || l.status === 'Selecionado') : true;
      const filtros: Record<FiltroParticipante, boolean> = {
        todos: true,
        atingiu: contabilizado && estat.atingiu,
        baixa: contabilizado && !estat.atingiu && estat.presentes > 0 && estat.realizados > 0,
        nunca: contabilizado && estat.realizados > 0 && estat.presentes === 0 && estat.parciais === 0,
        recorrentes: contabilizado && estat.maiorSequenciaFaltas >= n,
        andamento: contabilizado && estat.emAndamento,
        fora: l.fora,
        aprovados: l.resultado === 'aprovado',
        reprovados: l.resultado === 'reprovado',
        desistentes: l.resultado === 'desistente',
      };
      return { ...l, pessoa: pessoas[l.pessoaId], estat, contabilizado, filtros };
    })
    .sort((a, b) => a.pessoa.nome.localeCompare(b.pessoa.nome, 'pt-BR'));
}

/* ---------- Encontros ---------- */
export function estatisticasEncontro(ev: Evento, e: Encontro, cfg: Configuracoes) {
  const ids = idsContabilizados(ev);
  let presentes = 0, parciais = 0;
  ids.forEach((pid) => {
    const s = statusNoEncontro(ev, e, pid, cfg);
    if (s === 'presente') presentes++;
    else if (s === 'parcial') parciais++;
  });
  return {
    base: ids.length, presentes, parciais, ausentes: ids.length - presentes - parciais,
    pct: ids.length && jaPassou(e) ? (presentes / ids.length) * 100 : null,
    registrado: temPresenca(ev, e),
  };
}

export interface DadosValidacaoEncontros {
  encontros: Encontro[];
  dataInicio: string;
  dataFim: string;
}

export function validarEncontros(d: DadosValidacaoEncontros) {
  const erros: string[] = [], idsInvalidos: string[] = [];
  const vistos = new Set<string>();
  encontrosOrdenados(d).forEach((e) => {
    const chave = `${e.data}|${e.inicio}`;
    if (!e.data || paraMinutos(e.inicio) == null || paraMinutos(e.fim) == null) {
      erros.push(`Encontro ${e.data ? formatarData(e.data) : 'sem data'}: data e horários são obrigatórios.`);
      idsInvalidos.push(e.id);
    } else if ((paraMinutos(e.fim) as number) <= (paraMinutos(e.inicio) as number)) {
      erros.push(`Encontro de ${formatarData(e.data)}: o término precisa ser depois do início.`);
      idsInvalidos.push(e.id);
    }
    if (vistos.has(chave)) {
      erros.push(`Encontro duplicado em ${formatarData(e.data)} às ${e.inicio}.`);
      idsInvalidos.push(e.id);
    }
    vistos.add(chave);
    if (d.dataInicio && e.data && (e.data < d.dataInicio || (d.dataFim && e.data > d.dataFim))) {
      erros.push(`Encontro de ${formatarData(e.data)} está fora do período do evento.`);
      idsInvalidos.push(e.id);
    }
  });
  return { erros: [...new Set(erros)], idsInvalidos };
}

export interface DadosEventoSerie {
  nome: string;
  dataInicio: string;
  dataFim: string;
  inicioPadrao: string;
  fimPadrao: string;
  encontros: Encontro[];
}

export function validarEventoSerie(d: DadosEventoSerie) {
  const erros: string[] = [];
  if (!d.nome.trim()) erros.push('Informe o nome.');
  if (!d.dataInicio) erros.push('Informe a data de início.');
  if (d.dataFim && d.dataInicio && d.dataFim < d.dataInicio) erros.push('A data de término precisa ser igual ou posterior ao início.');
  const ini = paraMinutos(d.inicioPadrao), fim = paraMinutos(d.fimPadrao);
  if (ini == null || fim == null) erros.push('Os horários padrão de início e término são obrigatórios.');
  else if (fim <= ini) erros.push('O horário padrão de término precisa ser depois do início.');
  if (!d.encontros.length) erros.push('Inclua ao menos um encontro.');
  erros.push(...validarEncontros(d).erros);
  return erros;
}

export interface DadosEventoUnico {
  nome: string;
  data: string;
  inicio: string;
  fim: string;
  totalManual: string;
}

export function validarEventoUnico(d: DadosEventoUnico) {
  const erros: string[] = [];
  if (!d.nome.trim()) erros.push('Informe o nome ou tema.');
  if (!d.data) erros.push('Informe a data.');
  const ini = paraMinutos(d.inicio), fim = paraMinutos(d.fim);
  if (ini == null || fim == null) erros.push('Informe os horários de início e término (necessários para a regra de presença).');
  else if (fim <= ini) erros.push('O término precisa ser depois do início.');
  if (d.totalManual !== '' && (isNaN(+d.totalManual) || +d.totalManual < 0)) erros.push('O total manual precisa ser um número positivo.');
  return erros;
}

export function validarConfiguracoes(c: Configuracoes) {
  const erros: string[] = [];
  if (![c.percentualPresenca, c.percentualAprovacao].every((v) => v >= 1 && v <= 100)) erros.push('Percentuais devem estar entre 1 e 100.');
  if (!(c.faltasRecorrentes >= 2)) erros.push('Faltas recorrentes: mínimo 2.');
  return erros;
}

/* ---------- Panorama por dia ---------- */
export type NivelPanorama = 'alto' | 'medio' | 'baixo' | 'nulo' | 'futuro' | 'semRegistro';

/** Para cada encontro: % do tempo previsto assistido pela base (minutos limitados à duração),
    quantos participaram (> 0 min) e se o relatório parece mais curto que a carga prevista. */
export function panoramaEncontros(ev: Evento, cfg: Configuracoes) {
  const ids = idsContabilizados(ev);
  return encontrosOrdenados(ev).map((e) => {
    const dur = duracao(e), mapa = ev.presencas[e.id] ?? {};
    let soma = 0, participaram = 0, presentes = 0, parciais = 0;
    ids.forEach((pid) => {
      const min = mapa[pid] ?? 0;
      if (min > 0) participaram++;
      soma += Math.min(min, dur);
      const s = classificarMinutos(min, dur, cfg);
      if (s === 'presente') presentes++;
      else if (s === 'parcial') parciais++;
    });
    const pct = ids.length && dur ? (soma / (ids.length * dur)) * 100 : 0;
    const maior = Math.max(0, ...Object.values(mapa));
    const registrado = temPresenca(ev, e);
    const nivel: NivelPanorama = !jaPassou(e) ? 'futuro' : !registrado ? 'semRegistro'
      : pct === 0 ? 'nulo' : pct >= cfg.percentualPresenca ? 'alto' : pct >= 10 ? 'medio' : 'baixo';
    return {
      encontro: e, duracao: dur, base: ids.length, participaram, presentes, parciais, pct, nivel,
      /** Maior permanência registrada, quando bem abaixo da carga prevista (relatório curto). */
      duracaoRegistrada: registrado && dur && maior < dur * 0.5 ? maior : null,
    };
  });
}
