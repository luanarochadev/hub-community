'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Calendar, Check, Layers, Upload, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Busca, Kpi, PilulaFiltro, Vazio } from '@/components/comum/visuais';
import { ModaisEvento, type ModalEventoAberto } from '@/components/modais/modais-evento';
import { CartaoEvento } from './cartoes-evento';
import { ehTipoEvento, ORDEM_TIPOS, TIPOS } from '@/lib/dominio/constantes';
import { indicadoresComunidade, statusEvento } from '@/lib/dominio/regras';
import type { Comunidade, Configuracoes, ResumoComunidade, StatusEvento, TipoEvento } from '@/lib/dominio/tipos';
import { MESES_LONGOS, normalizarTexto, plural } from '@/lib/dominio/utilidades';

const TODOS = 'todos';
/** Ano e mês (AAAA, MM) da data de início do evento. */
const inicioDe = (e: { dataInicio: string }) => ({ ano: (e.dataInicio || '').slice(0, 4), mes: (e.dataInicio || '').slice(5, 7) });

const ORDEM_STATUS: Record<StatusEvento, number> = { andamento: 0, agendado: 1, rascunho: 2, concluido: 3, cancelado: 4 };

export function VisaoEventos({ comunidade, configuracoes, comunidades }: { comunidade: Comunidade; configuracoes: Configuracoes; comunidades: ResumoComunidade[] }) {
  const parametros = useSearchParams();
  const inicial = parametros.get('categoria');
  const [categoria, setCategoria] = useState<TipoEvento>(ehTipoEvento(inicial) ? inicial : 'capacitacao');
  const [busca, setBusca] = useState('');
  const [ano, setAno] = useState(TODOS);
  const [mes, setMes] = useState(TODOS);
  const [modal, setModal] = useState<ModalEventoAberto | null>(null);

  const k = indicadoresComunidade(comunidade, configuracoes);
  const T = TIPOS[categoria];

  const escolherCategoria = (t: TipoEvento) => {
    setCategoria(t);
    window.history.replaceState(null, '', `?categoria=${t}`);
  };

  // Período pela data de início do evento: anos que existem na comunidade; meses que existem no ano escolhido.
  const anos = useMemo(() => [...new Set(comunidade.eventos.map((e) => inicioDe(e).ano).filter(Boolean))].sort().reverse(), [comunidade.eventos]);
  const meses = useMemo(() => [...new Set(comunidade.eventos
    .filter((e) => ano === TODOS || inicioDe(e).ano === ano).map((e) => inicioDe(e).mes).filter(Boolean))].sort(), [comunidade.eventos, ano]);
  const noPeriodo = (e: { dataInicio: string }) => {
    const i = inicioDe(e);
    return (ano === TODOS || i.ano === ano) && (mes === TODOS || i.mes === mes);
  };
  const periodoAtivo = ano !== TODOS || mes !== TODOS;
  const escolherAno = (a: string) => {
    setAno(a);
    if (a !== TODOS && mes !== TODOS && !comunidade.eventos.some((e) => inicioDe(e).ano === a && inicioDe(e).mes === mes)) setMes(TODOS);
  };

  const lista = useMemo(() => {
    const q = normalizarTexto(busca);
    return comunidade.eventos
      .filter((e) => e.tipo === categoria && noPeriodo(e) && (!q || normalizarTexto(`${e.nome} ${e.facilitador} ${e.tema}`).includes(q)))
      .sort((a, b) => ORDEM_STATUS[statusEvento(a)] - ORDEM_STATUS[statusEvento(b)] || String(b.dataInicio).localeCompare(String(a.dataInicio)));
  }, [comunidade.eventos, categoria, busca, ano, mes]);
  const filtrando = !!busca || periodoAtivo;

  const novoEvento = () => setModal(T.serie ? { tipo: 'serie', tipoEvento: categoria } : { tipo: 'unico', tipoEvento: categoria });

  return (
    <>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-[0.08em] text-azul uppercase">Comunidade</div>
          <h1 className="text-[34px] font-extrabold tracking-[-0.01em]">{comunidade.nome}</h1>
          <p className="text-muted-foreground">Eventos, inscritos, presenças e indicadores exclusivos desta comunidade.</p>
        </div>
      </header>

      <section aria-label="Indicadores da comunidade" className="mb-7 grid gap-4 compacto:grid-cols-3">
        <Kpi escuro icone={Calendar} rotulo="Eventos realizados" valor={k.realizados}
          detalhe={`${plural(k.total, 'evento cadastrado', 'eventos cadastrados')}${k.cancelados ? ` · ${plural(k.cancelados, 'cancelado', 'cancelados')} fora da conta` : ''}`} />
        <Kpi icone={Check} rotulo="Participações" valor={k.participacoes} detalhe={`Presenças válidas (≥ ${configuracoes.percentualPresenca}% do encontro)`} />
        <Kpi icone={Users} rotulo="Pessoas únicas" valor={k.pessoasUnicas} detalhe={`E-mails distintos com presença · ${k.pessoasNaBase} pessoas na base`} />
      </section>

      <div className="mb-[18px] flex gap-1 overflow-x-auto border-b">
        <span className="-mb-px flex min-h-11 items-center gap-2 border-b-2 border-azul px-3.5 py-2.5 font-semibold whitespace-nowrap">
          <Layers className="size-4" /> Eventos da comunidade
          <span className="rounded-full bg-ceramica px-[7px] py-px text-[11px]">{comunidade.eventos.length}</span>
        </span>
      </div>

      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Categorias" className="flex flex-wrap gap-2">
          {ORDEM_TIPOS.map((t) => (
            <PilulaFiltro key={t} ativa={categoria === t} cor={TIPOS[t].cor} onClick={() => escolherCategoria(t)}
              contagem={comunidade.eventos.filter((e) => e.tipo === t && noPeriodo(e)).length}>{TIPOS[t].plural}</PilulaFiltro>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Busca rotulo="Buscar evento" placeholder="Buscar por nome" valor={busca} aoMudar={setBusca} />
          <div role="group" aria-label="Período de início" className="flex items-center gap-2">
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger aria-label="Mês de início" className="w-[140px] bg-card"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={TODOS}>Todos os meses</SelectItem>
                {meses.map((m) => <SelectItem key={m} value={m}>{MESES_LONGOS[+m - 1]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={ano} onValueChange={escolherAno}>
              <SelectTrigger aria-label="Ano de início" className="w-[140px] bg-card"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={TODOS}>Todos os anos</SelectItem>
                {anos.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
            {periodoAtivo && <Button variant="ghost" size="icon-sm" aria-label="Limpar período" onClick={() => { setAno(TODOS); setMes(TODOS); }}><X /></Button>}
          </div>
          <Button variant="outline" onClick={() => setModal({ tipo: 'importacao' })}><Upload /> Importar planilha</Button>
          <Button onClick={novoEvento}>{T.novo}</Button>
        </div>
      </div>

      <div className="grid gap-[18px] [grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr))]">
        {lista.length ? lista.map((ev) => (
          <CartaoEvento key={ev.id} ev={ev} configuracoes={configuracoes} href={`/comunidades/${comunidade.id}/eventos/${ev.id}`} />
        )) : (
          <Vazio titulo={filtrando ? 'Nenhum evento encontrado' : `Nenhum(a) ${T.rotulo.toLowerCase()} por aqui ainda`}>
            <p>{filtrando ? (periodoAtivo ? 'Nenhum evento começa no período escolhido. Tente outro período ou termo de busca.' : 'Tente outro termo de busca.') : 'Cadastre o primeiro ou importe uma planilha.'}</p>
            {!filtrando && <Button onClick={novoEvento}>{T.novo}</Button>}
          </Vazio>
        )}
      </div>

      <ModaisEvento modal={modal} fechar={() => setModal(null)} comunidade={comunidade} configuracoes={configuracoes} comunidades={comunidades} />
    </>
  );
}
