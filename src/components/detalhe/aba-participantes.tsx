'use client';

import { useState, useTransition } from 'react';
import { BadgeCheck, Check, Download, Eraser, LayoutGrid, Plus, Trash2, UserMinus, X } from 'lucide-react';
import { toast } from 'sonner';
import { alterarStatusInscricoes, definirResultadoInscricoes, inscreverForaDaLista, removerParticipante } from '@/acoes/participantes';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useConfirmar } from '@/components/comum/confirmacao';
import { Avatar, BarraFrequencia, Busca, ChipPresenca, LegendaPresenca, PilulaFiltro, Vazio } from '@/components/comum/visuais';
import type { ModalEventoAberto } from '@/components/modais/modais-evento';
import { ehSerie, encontrosOrdenados, linhasParticipantes, type FiltroParticipante, type LinhaParticipante } from '@/lib/dominio/regras';
import type { Comunidade, Configuracoes, Encontro, Evento, ResultadoInscricao, StatusInscricao } from '@/lib/dominio/tipos';
import { duracao, formatarData, formatarDataAno, formatarDuracao, hojeISO, iniciais, normalizarTexto, plural, semAcentos } from '@/lib/dominio/utilidades';

/* A coluna de presença tem a largura exata dos chips (--presenca); o espaço que sobra vai para participante e área. */
const COLUNAS = 'grid grid-cols-[24px_minmax(200px,2fr)_minmax(110px,1fr)_56px_minmax(120px,1fr)_var(--presenca)_52px_124px_188px] items-center gap-3';
/** Soma das larguras mínimas das demais colunas + 8 espaços de 12px + padding e borda da linha. */
const LARGURA_MINIMA = 24 + 200 + 110 + 56 + 120 + 52 + 124 + 188 + 8 * 12 + 2 * 14 + 2;

type VarianteSelo = 'info' | 'ok' | 'destructive' | 'neutro' | 'tracejado' | 'alerta';

/** Status da linha (o mesmo texto vai para a tela e para a exportação). */
function statusLinha(ev: Evento, l: LinhaParticipante): { texto: string; variante: VarianteSelo; icone?: React.ReactNode } {
  if (l.fora) return { texto: 'Fora da lista', variante: 'info' };
  // Resultado definido pela coordenação tem prioridade sobre o status calculado.
  if (l.resultado === 'aprovado') return { texto: 'Aprovado', variante: 'ok', icone: <BadgeCheck /> };
  if (l.resultado === 'reprovado') return { texto: 'Reprovado', variante: 'destructive', icone: <X /> };
  if (l.resultado === 'desistente') return { texto: 'Desistente', variante: 'neutro', icone: <UserMinus /> };
  if (ev.tipo === 'jornada' && l.status !== 'Selecionado') return { texto: 'Não selecionado', variante: 'tracejado' };
  if (!ehSerie(ev)) return l.estat.presentes ? { texto: 'Presença válida', variante: 'ok' } : { texto: 'Parcial', variante: 'alerta' };
  if (l.estat.realizados === 0) return { texto: 'Aguardando início', variante: 'tracejado' };
  if (l.estat.atingiu) return { texto: 'Atingiu', variante: 'ok' };
  if (l.estat.emAndamento) return { texto: 'Em andamento', variante: 'info' };
  if (l.estat.presentes > 0) return { texto: 'Baixa frequência', variante: 'alerta' };
  return { texto: 'Nunca compareceu', variante: 'neutro' };
}

function SeloLinha({ ev, l }: { ev: Evento; l: LinhaParticipante }) {
  const s = statusLinha(ev, l);
  return <Badge variant={s.variante}>{s.icone} {s.texto}</Badge>;
}

const TEXTO_PRESENCA = { presente: 'Presente', parcial: 'Parcial', falta: 'Falta', futuro: '' } as const;

/** Baixa um CSV (separado por ";" e com BOM, para o Excel em português abrir certo) com as linhas visíveis. */
function exportarCsv(ev: Evento, linhas: LinhaParticipante[], encontros: Encontro[], durUnico: number) {
  const serie = ehSerie(ev);
  const cabecalho = [
    'Nome', 'E-mail', 'Área', ...(serie ? ['Inscrição'] : []), 'Tempo total (min)', 'Tempo total', 'Frequência (%)',
    ...encontros.flatMap((m) => [`${formatarDataAno(m.data)} – situação`, `${formatarDataAno(m.data)} – minutos`]),
    'Faltas', 'Status',
  ];
  const dados = linhas.map((l) => {
    const s = l.estat;
    const freq = serie ? s.frequencia : (s.totalMinutos / durUnico) * 100;
    return [
      l.pessoa.nome, l.pessoa.email, l.pessoa.area, ...(serie ? [l.fora ? 'Fora da lista' : l.status ?? ''] : []),
      Math.round(s.totalMinutos), formatarDuracao(s.totalMinutos), freq == null ? '' : Math.round(freq),
      ...s.passos.flatMap((p) => [TEXTO_PRESENCA[p.status], p.status === 'futuro' ? '' : Math.round(p.minutos)]),
      s.faltas, statusLinha(ev, l).texto,
    ];
  });
  const celula = (v: string | number) => {
    const t = String(v ?? '');
    return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const csv = '\ufeff' + [cabecalho, ...dados].map((r) => r.map(celula).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `presenca-${nomeArquivo(ev.nome)}-${hojeISO()}.csv` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
const nomeArquivo = (s: string) => semAcentos(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'evento';

export function AbaParticipantes({
  ev, comunidade, configuracoes: cfg, filtro, setFiltro, selecionados, setSelecionados, abrirModal,
}: {
  ev: Evento; comunidade: Comunidade; configuracoes: Configuracoes;
  filtro: FiltroParticipante; setFiltro: (f: FiltroParticipante) => void;
  selecionados: Set<string>; setSelecionados: React.Dispatch<React.SetStateAction<Set<string>>>;
  abrirModal: (m: ModalEventoAberto) => void;
}) {
  const [busca, setBusca] = useState('');
  const [pendente, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const serie = ehSerie(ev), jornada = ev.tipo === 'jornada';
  const linhas = linhasParticipantes(ev, comunidade.pessoas, cfg);
  const encontros = encontrosOrdenados(ev);
  const durUnico = duracao(encontros[0] ?? { inicio: '', fim: '' }) || 1;
  const larguraPresenca = Math.max(150, encontros.length * 22 + Math.max(0, encontros.length - 1) * 3);

  const filtros: [FiltroParticipante, string][] = serie
    ? [['todos', 'Todos'], ['atingiu', 'Atingiu'], ['baixa', 'Baixa frequência'], ['nunca', 'Nunca compareceram'],
       ['recorrentes', `Faltas recorrentes (${cfg.faltasRecorrentes}+)`], ['andamento', 'Em andamento'], ['fora', 'Fora da lista'],
       ...(jornada ? [['aprovados', 'Aprovados'], ['reprovados', 'Reprovados'], ['desistentes', 'Desistentes']] as [FiltroParticipante, string][] : [])]
    : [['todos', 'Todos'], ['atingiu', 'Presença válida'], ['baixa', 'Parcial']];
  const filtroAtivo = filtros.some(([k]) => k === filtro) ? filtro : 'todos';
  const q = normalizarTexto(busca);
  const visiveis = linhas.filter((l) => l.filtros[filtroAtivo] && (!q || normalizarTexto(`${l.pessoa.nome} ${l.pessoa.email} ${l.pessoa.area}`).includes(q)));
  const marcaveis = visiveis.filter((l) => !l.fora);
  const qtdMarcados = [...selecionados].filter((pid) => ev.inscricoes.some((i) => i.pessoaId === pid)).length;

  const alternar = (pid: string, marcado: boolean) => setSelecionados((atual) => {
    const s = new Set(atual);
    if (marcado) s.add(pid); else s.delete(pid);
    return s;
  });
  const alternarTodos = (marcado: boolean) => setSelecionados((atual) => {
    const s = new Set(atual);
    marcaveis.forEach((l) => (marcado ? s.add(l.pessoaId) : s.delete(l.pessoaId)));
    return s;
  });
  const executar = (acao: () => Promise<{ ok: boolean; mensagem?: string; erros?: string[] }>, depois?: () => void) => iniciar(async () => {
    const r = await acao();
    if (r.ok) { if (r.mensagem) toast(r.mensagem); depois?.(); } else toast.error(r.erros?.[0]);
  });
  const statusEmMassa = (st: StatusInscricao) =>
    executar(() => alterarStatusInscricoes(ev.id, [...selecionados], st), () => setSelecionados(new Set()));
  const resultadoEmMassa = async (resultado: ResultadoInscricao | null) => {
    if (resultado && resultado !== 'aprovado' && !(await confirmar({
      titulo: resultado === 'reprovado' ? 'Reprovar inscritos' : 'Registrar desistência',
      mensagem: resultado === 'reprovado'
        ? <>Reprovar <b>{plural(qtdMarcados, 'inscrito marcado', 'inscritos marcados')}</b>? Só selecionados podem ser reprovados; os demais são ignorados.</>
        : <>Registrar desistência de <b>{plural(qtdMarcados, 'inscrito marcado', 'inscritos marcados')}</b>? Desistentes saem da base de participação e frequência.</>,
      rotulo: resultado === 'reprovado' ? 'Reprovar' : 'Registrar desistência',
    }))) return;
    executar(() => definirResultadoInscricoes(ev.id, [...selecionados], resultado), () => setSelecionados(new Set()));
  };
  const remover = async (l: LinhaParticipante) => {
    if (!(await confirmar({ mensagem: <>Remover <b>{l.pessoa.nome}</b> deste evento? A inscrição e as presenças dela neste evento serão apagadas. O cadastro da pessoa continua na comunidade se ela participar de outros eventos.</>, rotulo: 'Remover' }))) return;
    executar(() => removerParticipante(ev.id, l.pessoaId), () => alternar(l.pessoaId, false));
  };

  return (
    <>
      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filtros" className="flex flex-wrap gap-1.5">
          {filtros.map(([k, rotulo]) => (
            <PilulaFiltro key={k} pequena ativa={filtroAtivo === k} onClick={() => setFiltro(k)} contagem={linhas.filter((l) => l.filtros[k]).length}>{rotulo}</PilulaFiltro>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Busca rotulo="Buscar participante" placeholder="Nome, e-mail ou área" valor={busca} aoMudar={setBusca} />
          <Button variant="outline" disabled={!visiveis.length} title="Baixa um CSV com as linhas exibidas (respeita filtro e busca)"
            onClick={() => { exportarCsv(ev, visiveis, encontros, durUnico); toast(`${plural(visiveis.length, 'linha exportada', 'linhas exportadas')}.`); }}>
            <Download /> Exportar
          </Button>
          {serie
            ? <Button onClick={() => abrirModal({ tipo: 'inscrito', eventoId: ev.id })}><Plus /> Adicionar inscrito</Button>
            : <Button variant="outline" disabled={!encontros[0]} onClick={() => abrirModal({ tipo: 'presencasEncontro', eventoId: ev.id, encontroId: encontros[0].id })}><LayoutGrid /> Editar presenças</Button>}
        </div>
      </div>

      {jornada && (
        <div className="mb-2.5 flex flex-col gap-2.5 rounded-[14px] bg-violeta-50 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <b className="text-[13.5px]">{qtdMarcados ? plural(qtdMarcados, 'inscrito marcado', 'inscritos marcados') : 'Marque inscritos para alterar em massa'}</b>
            {qtdMarcados > 0 && <Button size="sm" variant="ghost" onClick={() => setSelecionados(new Set())}>Limpar marcação</Button>}
            <span className="ml-auto text-[12.5px] text-muted-foreground">Só selecionados contam na participação e frequência; desistentes saem da conta.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-[74px] text-xs font-bold tracking-[0.06em] text-violeta-500 uppercase">Seleção</span>
            <Button size="sm" disabled={!qtdMarcados || pendente} onClick={() => statusEmMassa('Selecionado')}><Check /> Marcar como Selecionado</Button>
            <Button size="sm" variant="outline" disabled={!qtdMarcados || pendente} onClick={() => statusEmMassa('Inscrito')}>Desmarcar seleção</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-[74px] text-xs font-bold tracking-[0.06em] text-violeta-500 uppercase">Resultado</span>
            <Button size="sm" className="bg-verde-400 hover:bg-verde-500" disabled={!qtdMarcados || pendente} onClick={() => resultadoEmMassa('aprovado')}><BadgeCheck /> Aprovar</Button>
            <Button size="sm" variant="destructive" disabled={!qtdMarcados || pendente} onClick={() => resultadoEmMassa('reprovado')}><X /> Reprovar</Button>
            <Button size="sm" variant="outline" disabled={!qtdMarcados || pendente} onClick={() => resultadoEmMassa('desistente')}><UserMinus /> Desistência</Button>
            <Button size="sm" variant="ghost" disabled={!qtdMarcados || pendente} onClick={() => resultadoEmMassa(null)}><Eraser /> Limpar resultado</Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto pb-1.5">
        <div className="flex flex-col gap-2" style={{ '--presenca': `${larguraPresenca}px`, minWidth: LARGURA_MINIMA + larguraPresenca } as React.CSSProperties}>
          <div className={cn(COLUNAS, 'px-3.5 py-0.5 text-[11px] font-bold tracking-[0.06em] text-muted-foreground uppercase')}>
            <span>{jornada && <Checkbox aria-label="Marcar todos visíveis" checked={marcaveis.length > 0 && marcaveis.every((l) => selecionados.has(l.pessoaId))} onCheckedChange={(v) => alternarTodos(v === true)} />}</span>
            <span>Participante</span><span>Área</span><span>Tempo</span><span>Frequência</span><span>Presença por encontro</span><span className="text-center">Faltas</span><span>Status</span><span />
          </div>
          {visiveis.length ? visiveis.map((l) => {
            const s = l.estat;
            return (
              <div key={l.pessoaId} className={cn(COLUNAS, 'rounded-[14px] border border-transparent bg-card px-3.5 py-3 shadow-suave',
                !l.contabilizado && !l.fora && 'opacity-[.62]', selecionados.has(l.pessoaId) && 'border-violeta-300')}>
                <span>{jornada && !l.fora && <Checkbox aria-label={`Marcar ${l.pessoa.nome}`} checked={selecionados.has(l.pessoaId)} onCheckedChange={(v) => alternar(l.pessoaId, v === true)} />}</span>
                <div className="flex min-w-0 items-center gap-[11px]">
                  <Avatar texto={iniciais(l.pessoa.nome)} />
                  <div className="min-w-0"><b className="block truncate">{l.pessoa.nome}</b><span className="block truncate text-xs text-muted-foreground">{l.pessoa.email}</span></div>
                </div>
                <span className="text-[13px] text-muted-foreground">{l.pessoa.area || '—'}</span>
                <span className="font-bold">{formatarDuracao(s.totalMinutos)}</span>
                {serie
                  ? <BarraFrequencia valor={s.frequencia} meta={cfg.percentualAprovacao} baixa={s.frequencia != null && s.frequencia < cfg.percentualAprovacao} />
                  : <BarraFrequencia valor={(s.totalMinutos / durUnico) * 100} meta={cfg.percentualPresenca} />}
                <div className="flex gap-[3px]">
                  {s.passos.map((p) => (
                    <ChipPresenca key={p.encontro.id} status={p.status}
                      titulo={`${formatarData(p.encontro.data)} · ${p.status === 'futuro' ? 'futuro' : `${Math.round(p.minutos)} de ${duracao(p.encontro)} min`}`} />
                  ))}
                </div>
                <span className="text-center font-bold">{s.faltas}</span>
                <span><SeloLinha ev={ev} l={l} /></span>
                <div className="flex justify-end gap-1">
                  {l.fora && <Button size="xs" disabled={pendente} onClick={() => executar(() => inscreverForaDaLista(ev.id, [l.pessoaId]))}>+ Inscrever</Button>}
                  <Button size="xs" variant="outline" onClick={() => abrirModal({ tipo: 'presencaPessoa', eventoId: ev.id, pessoaId: l.pessoaId })}>Presença</Button>
                  <Button size="icon-sm" variant="outline" aria-label={`Remover ${l.pessoa.nome}`} onClick={() => remover(l)}><Trash2 /></Button>
                </div>
              </div>
            );
          }) : (
            <Vazio titulo="Ninguém neste filtro" className="mt-1">
              <p>{linhas.length ? 'Escolha outro filtro.' : serie ? 'Adicione inscritos ou importe a lista.' : 'Importe o relatório de presença do Teams.'}</p>
            </Vazio>
          )}
        </div>
      </div>
      <LegendaPresenca percentual={cfg.percentualPresenca} />
    </>
  );
}
