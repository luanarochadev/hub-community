'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, Calendar, ChevronLeft, Clock, FileText, Info, Mic, Pencil, Plus, Trash2, Upload, User, Users } from 'lucide-react';
import { toast } from 'sonner';
import { excluirEvento } from '@/acoes/eventos';
import { inscreverForaDaLista } from '@/acoes/participantes';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useConfirmar } from '@/components/comum/confirmacao';
import { SeloStatusEvento } from '@/components/comum/visuais';
import { ModaisEvento, type ModalEventoAberto } from '@/components/modais/modais-evento';
import { sugestaoImportacao } from '@/components/modais/modal-importacao';
import { AbaEncontros } from './aba-encontros';
import { AbaImportacoes } from './aba-importacoes';
import { AbaParticipantes } from './aba-participantes';
import { PanoramaEncontros } from './panorama-encontros';
import { TIPOS } from '@/lib/dominio/constantes';
import { contagemResultados, ehSerie, encontrosOrdenados, estatisticasEvento, foraDaLista, idsPresentes, statusEvento, temPresenca, temTotalManual, type FiltroParticipante } from '@/lib/dominio/regras';
import type { Comunidade, Configuracoes, Evento } from '@/lib/dominio/tipos';
import { duracao, formatarData, formatarDataAno, formatarDuracao, jaPassou, plural, porcentagem } from '@/lib/dominio/utilidades';

type Aba = 'participantes' | 'encontros' | 'importacoes';
const ABAS: Aba[] = ['participantes', 'encontros', 'importacoes'];

export function VisaoDetalhe({ comunidade, configuracoes, eventoId }: { comunidade: Comunidade; configuracoes: Configuracoes; eventoId: string }) {
  const ev = comunidade.eventos.find((e) => e.id === eventoId) as Evento;
  const parametros = useSearchParams();
  const router = useRouter();
  const confirmar = useConfirmar();
  const [, iniciar] = useTransition();
  const abaDaUrl = parametros.get('aba') as Aba;
  const [aba, setAba] = useState<Aba>(ABAS.includes(abaDaUrl) ? abaDaUrl : 'participantes');
  // Navegações para a mesma rota (ex.: após importar → ?aba=importacoes) não remontam o componente.
  const [abaUrlAnterior, setAbaUrlAnterior] = useState(abaDaUrl);
  if (abaDaUrl !== abaUrlAnterior) {
    setAbaUrlAnterior(abaDaUrl);
    if (ABAS.includes(abaDaUrl)) setAba(abaDaUrl);
  }
  const [filtro, setFiltro] = useState<FiltroParticipante>('todos');
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<ModalEventoAberto | null>(null);

  const T = TIPOS[ev.tipo], st = estatisticasEvento(ev, configuracoes), serie = ehSerie(ev);
  const qtdSelecionados = ev.inscricoes.filter((i) => i.status === 'Selecionado').length;
  const resultados = contagemResultados(ev);
  const importacoes = comunidade.importacoes.filter((i) => i.eventoId === ev.id);
  const m0 = st.encontros[0];

  const trocarAba = (a: Aba) => { setAba(a); window.history.replaceState(null, '', `?aba=${a}`); };
  const verFiltro = (f: FiltroParticipante) => { setFiltro(f); trocarAba('participantes'); };
  const abrirImportacao = (tipoImportacao?: 'inscritos' | 'teams', encontroId?: string) => {
    const s = sugestaoImportacao(ev);
    setModal({ tipo: 'importacao', eventoId: ev.id, tipoImportacao: tipoImportacao ?? s.tipoImportacao, encontroId: encontroId ?? s.encontroId });
  };

  const excluir = async () => {
    if (!(await confirmar({ mensagem: <>Excluir <b>{ev.nome}</b>, com seus encontros, inscrições, presenças e histórico de importações?</>, rotulo: 'Excluir evento' }))) return;
    iniciar(async () => {
      const r = await excluirEvento(ev.id);
      if (!r.ok) { toast.error(r.erros[0]); return; }
      toast(r.mensagem);
      router.push(`/comunidades/${comunidade.id}?categoria=${ev.tipo}`);
    });
  };

  const indicadores: [React.ReactNode, string][] = serie ? [
    [ev.inscricoes.length, 'inscritos'],
    ...(ev.tipo === 'jornada' ? [[qtdSelecionados, 'selecionados'] as [number, string]] : []),
    [porcentagem(st.participacao), 'participação'],
    [st.aprovados, `atingiram ${configuracoes.percentualAprovacao}%`],
    ...(ev.tipo === 'jornada'
      ? [[resultados.aprovado, 'aprovados'] as [number, string]]
      : [[formatarDuracao(st.cargaHoraria), 'carga horária'] as [string, string]]),
  ] : [
    [m0 && (jaPassou(m0) || temTotalManual(ev)) ? st.participantes : '—', 'participantes'],
    [idsPresentes(ev).length, 'no relatório'],
    [m0 ? formatarDuracao(duracao(m0)) : '—', 'duração'],
    [importacoes.filter((i) => !i.desfeita).length, 'importações'],
  ];

  const contagens: Record<Aba, number> = {
    participantes: serie ? ev.inscricoes.length + foraDaLista(ev, comunidade.pessoas).length : idsPresentes(ev).length,
    encontros: ev.encontros.length,
    importacoes: importacoes.length,
  };

  return (
    <>
      <Button variant="ghost" className="mb-3.5" asChild>
        <Link href={`/comunidades/${comunidade.id}?categoria=${ev.tipo}`}><ChevronLeft /> Eventos de {comunidade.nome}</Link>
      </Button>

      <section className="mb-[18px] grid gap-6 rounded-painel bg-azul-escuro px-7 py-[26px] text-white shadow-media amplo:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold tracking-[0.08em] text-aco uppercase">
            {T.rotulo} · {comunidade.nome} <SeloStatusEvento status={statusEvento(ev)} />
          </div>
          <h1 className="mt-1.5 mb-2.5 text-[30px] font-extrabold tracking-[-0.01em]">{ev.nome}</h1>
          {ev.tema && <p className="mb-3 max-w-[720px] text-[#e4e4de]">{ev.tema}</p>}
          <div className="flex flex-wrap gap-4 text-[13.5px] text-[#e4e4de] [&>span]:flex [&>span]:items-center [&>span]:gap-[7px] [&_svg]:size-4">
            <span>{serie ? <User /> : <Mic />} {ev.facilitador || '—'}</span>
            <span><Calendar /> {serie ? `${formatarDataAno(ev.dataInicio)} – ${formatarDataAno(ev.dataFim || ev.dataInicio)}` : formatarDataAno(m0?.data)}</span>
            <span><Clock /> {serie ? `${ev.inicioPadrao}–${ev.fimPadrao} · ${plural(st.encontros.length, 'encontro', 'encontros')}` : m0 ? `${m0.inicio}–${m0.fim}` : '—'}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="hero" size="sm" onClick={() => setModal({ tipo: serie ? 'serie' : 'unico', tipoEvento: ev.tipo, evento: ev })}><Pencil /> Editar</Button>
            <Button variant="hero" size="sm" onClick={() => abrirImportacao()}><Upload /> Importar planilha</Button>
            <Button variant="hero" size="sm" onClick={excluir}><Trash2 /> Excluir</Button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 self-end amplo:auto-cols-[minmax(96px,auto)] amplo:grid-flow-col amplo:grid-cols-none">
          {indicadores.map(([v, rotulo]) => (
            <div key={rotulo} className="rounded-[14px] border border-white/10 bg-white/6 px-3.5 py-3">
              <b className="block text-2xl leading-tight font-extrabold">{v}</b>
              <span className="text-xs text-aco">{rotulo}</span>
            </div>
          ))}
        </div>
      </section>

      <Alertas ev={ev} comunidade={comunidade} verFiltro={verFiltro} trocarAba={trocarAba} abrirImportacao={abrirImportacao}
        abrirInscrito={() => setModal({ tipo: 'inscrito', eventoId: ev.id })}
        selecionarTodos={() => { setSelecionados(new Set(ev.inscricoes.map((i) => i.pessoaId))); verFiltro('todos'); }} />

      {serie && <PanoramaEncontros ev={ev} configuracoes={configuracoes} />}

      <Tabs value={aba} onValueChange={(v) => trocarAba(v as Aba)} className="gap-[18px]">
        <TabsList variant="line" className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b p-0">
          {([['participantes', 'Participantes', Users], ['encontros', 'Encontros e frequência', Calendar], ['importacoes', 'Importações', FileText]] as const).map(([k, rotulo, I]) => (
            <TabsTrigger key={k} value={k}
              className="-mb-px h-auto min-h-11 flex-none rounded-none border-0 border-b-2 border-transparent px-3.5 py-2.5 font-semibold text-muted-foreground after:hidden data-active:border-azul data-active:text-foreground">
              <I /> {rotulo} <span className="rounded-full bg-ceramica px-[7px] py-px text-[11px] text-foreground">{contagens[k]}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="participantes">
          <AbaParticipantes ev={ev} comunidade={comunidade} configuracoes={configuracoes} filtro={filtro} setFiltro={setFiltro}
            selecionados={selecionados} setSelecionados={setSelecionados} abrirModal={setModal} />
        </TabsContent>
        <TabsContent value="encontros">
          <AbaEncontros ev={ev} configuracoes={configuracoes} abrirModal={setModal} abrirImportacao={abrirImportacao} />
        </TabsContent>
        <TabsContent value="importacoes">
          <AbaImportacoes ev={ev} importacoes={importacoes} abrirImportacao={() => abrirImportacao()} />
        </TabsContent>
      </Tabs>

      <ModaisEvento modal={modal} fechar={() => setModal(null)} comunidade={comunidade} configuracoes={configuracoes} />
    </>
  );
}

/* ---------- Alertas ---------- */
type TipoAlerta = 'alerta' | 'info' | 'neutro';
const ESTILO_ALERTA: Record<TipoAlerta, string> = {
  alerta: 'bg-laranja-50 text-laranja-400', info: 'bg-violeta-50 text-violeta-400', neutro: 'bg-ceramica text-cinza-500',
};

function Alerta({ tipo, icone, titulo, children, acoes }: { tipo: TipoAlerta; icone: React.ReactNode; titulo: string; children: React.ReactNode; acoes?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-[14px] bg-card py-3 pr-3.5 pl-4 shadow-suave">
      <span className={cn('grid size-[34px] flex-none place-items-center rounded-[10px] [&_svg]:size-4', ESTILO_ALERTA[tipo])}>{icone}</span>
      <div className="min-w-0 flex-[1_1_280px]"><b className="block">{titulo}</b><span className="text-[13px] text-muted-foreground">{children}</span></div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  );
}

function Alertas({
  ev, comunidade, verFiltro, trocarAba, abrirImportacao, abrirInscrito, selecionarTodos,
}: {
  ev: Evento; comunidade: Comunidade; verFiltro: (f: FiltroParticipante) => void; trocarAba: (a: Aba) => void;
  abrirImportacao: (t?: 'inscritos' | 'teams', encontroId?: string) => void; abrirInscrito: () => void; selecionarTodos: () => void;
}) {
  const [pendente, iniciar] = useTransition();
  const serie = ehSerie(ev);
  const semPresenca = encontrosOrdenados(ev).filter((m) => jaPassou(m) && !temPresenca(ev, m));
  const fora = foraDaLista(ev, comunidade.pessoas);
  const itens: React.ReactNode[] = [];

  if (ev.cancelado) itens.push(<Alerta key="c" tipo="neutro" icone={<Info />} titulo="Evento cancelado">Este evento não entra em nenhum indicador da comunidade.</Alerta>);
  if (semPresenca.length && !(temTotalManual(ev) && !serie))
    itens.push(
      <Alerta key="s" tipo="alerta" icone={<AlertTriangle />} titulo={plural(semPresenca.length, 'encontro já realizado sem presença registrada', 'encontros já realizados sem presença registrada')}
        acoes={<>
          <Button variant="outline" size="sm" onClick={() => abrirImportacao('teams', semPresenca[0].id)}><Upload /> Importar Teams</Button>
          <Button variant="ghost" size="sm" onClick={() => trocarAba('encontros')}>Ver encontros</Button>
        </>}>
        {semPresenca.map((m) => formatarData(m.data)).join(', ')}
      </Alerta>);
  if (serie) {
    if (fora.length)
      itens.push(
        <Alerta key="f" tipo="info" icone={<Users />} titulo={plural(fora.length, 'pessoa com presença não está inscrita', 'pessoas com presença não estão inscritas')}
          acoes={<>
            <Button size="sm" disabled={pendente} onClick={() => iniciar(async () => { const r = await inscreverForaDaLista(ev.id); if (r.ok) toast(r.mensagem); })}><Plus /> Adicionar aos inscritos</Button>
            <Button variant="ghost" size="sm" onClick={() => verFiltro('fora')}>Ver</Button>
          </>}>
          {fora.slice(0, 4).map((pid) => comunidade.pessoas[pid].nome).join(', ')}{fora.length > 4 && ` e mais ${fora.length - 4}`}
        </Alerta>);
    if (!ev.inscricoes.length)
      itens.push(
        <Alerta key="i" tipo="alerta" icone={<AlertTriangle />} titulo={`${TIPOS[ev.tipo].rotulo} sem lista de inscritos`}
          acoes={<>
            <Button variant="outline" size="sm" onClick={() => abrirImportacao('inscritos')}><Upload /> Importar inscritos</Button>
            <Button variant="ghost" size="sm" onClick={abrirInscrito}><Plus /> Adicionar inscrito</Button>
          </>}>
          Importe a lista ou adicione inscritos para calcular frequência e participação.
        </Alerta>);
    if (ev.tipo === 'jornada' && ev.inscricoes.length && !ev.inscricoes.some((i) => i.status === 'Selecionado'))
      itens.push(
        <Alerta key="j" tipo="alerta" icone={<AlertTriangle />} titulo="Há inscritos, mas nenhum selecionado"
          acoes={<Button variant="outline" size="sm" onClick={selecionarTodos}>Selecionar inscritos</Button>}>
          Só os selecionados entram nos cálculos de participação e frequência da jornada.
        </Alerta>);
  }
  if (!itens.length) return null;
  return <div aria-label="Alertas" className="mb-[18px] grid gap-2.5">{itens}</div>;
}
