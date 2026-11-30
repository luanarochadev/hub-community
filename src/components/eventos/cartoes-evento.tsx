import Link from 'next/link';
import { Calendar, Clock, Mic, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Anel, SeloStatusEvento } from '@/components/comum/visuais';
import { TIPOS } from '@/lib/dominio/constantes';
import { ehSerie, estatisticasEvento, statusEvento, temPresenca, temTotalManual } from '@/lib/dominio/regras';
import type { Configuracoes, Evento } from '@/lib/dominio/tipos';
import { datasCompactas, duracao, formatarData, formatarDataAno, formatarDuracao, jaPassou, plural } from '@/lib/dominio/utilidades';

const classeCartao =
  'relative flex flex-col gap-3 rounded-cartao border border-transparent bg-card p-5 text-left shadow-suave transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-media';

export const Meta = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn('flex flex-wrap items-center gap-[7px] text-[13px] text-muted-foreground [&_svg]:size-4', className)}>{children}</span>
);
export const Separador = () => <span className="size-[3px] rounded-full bg-cinza-200" />;

function Topo({ ev }: { ev: Evento }) {
  const T = TIPOS[ev.tipo];
  return (
    <span className="flex flex-wrap items-center justify-between gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-xs font-bold" style={{ background: T.tom, color: T.cor }}>
        <span className="size-1.5 rounded-[2px]" style={{ background: T.cor }} />{T.rotulo}
      </span>
      <SeloStatusEvento status={statusEvento(ev)} />
    </span>
  );
}

export function CartaoEvento({ ev, href, configuracoes }: { ev: Evento; href: string; configuracoes: Configuracoes }) {
  return (
    <Link href={href} className={cn(classeCartao, ev.cancelado && 'bg-[#f8f8f5] opacity-[.72]')}>
      {ehSerie(ev) ? <CorpoSerie ev={ev} cfg={configuracoes} /> : <CorpoUnico ev={ev} cfg={configuracoes} />}
    </Link>
  );
}

function CorpoSerie({ ev, cfg }: { ev: Evento; cfg: Configuracoes }) {
  const T = TIPOS[ev.tipo], st = estatisticasEvento(ev, cfg);
  const selecionados = ev.inscricoes.filter((i) => i.status === 'Selecionado').length;
  return (
    <>
      <Topo ev={ev} />
      <span className="text-lg leading-snug font-extrabold tracking-[-0.005em]">{ev.nome}</span>
      <Meta><User /> {ev.facilitador || 'Sem facilitador definido'}</Meta>
      <Meta><Calendar /> {formatarData(ev.dataInicio)} – {formatarDataAno(ev.dataFim || ev.dataInicio)}<Separador /><Clock /> {ev.inicioPadrao}–{ev.fimPadrao}</Meta>
      <span className="flex flex-col gap-1.5">
        <span className="flex flex-wrap gap-1" aria-hidden>
          {st.encontros.length ? st.encontros.map((m) => {
            const passou = jaPassou(m), registrado = temPresenca(ev, m);
            return (
              <i key={m.id} title={`${formatarDataAno(m.data)} ${m.inicio}–${m.fim}${passou && !registrado ? ' · sem presença registrada' : ''}`}
                className={cn('size-3.5 rounded-[4px]', !passou ? 'tracejado-futuro' : registrado ? '' : 'listrado-alerta')}
                style={passou && registrado ? { background: T.cor } : undefined} />
            );
          }) : <span className="text-xs text-muted-foreground">Nenhum encontro</span>}
        </span>
        <Meta className="text-xs">{st.realizados.length} de {plural(st.encontros.length, 'encontro realizado', 'encontros realizados')}</Meta>
        {st.encontros.length > 0 && <span className="font-mono text-xs text-muted-foreground">{datasCompactas(st.encontros)}</span>}
      </span>
      <span className="mt-auto flex items-center gap-[18px] border-t pt-3">
        <Estatistica valor={ev.inscricoes.length} rotulo="inscritos" />
        {ev.tipo === 'jornada' && <Estatistica valor={selecionados} rotulo="selecionados" />}
        <span className="ml-auto flex items-center gap-2.5">
          <small className="text-right text-xs leading-tight text-muted-foreground">participação{ev.tipo === 'jornada' && <><br />dos selecionados</>}</small>
          <Anel valor={st.participacao} cor={T.cor} />
        </span>
      </span>
    </>
  );
}

function CorpoUnico({ ev, cfg }: { ev: Evento; cfg: Configuracoes }) {
  const st = estatisticasEvento(ev, cfg), m = st.encontros[0];
  const manual = !!m && !temPresenca(ev, m) && temTotalManual(ev);
  return (
    <>
      <Topo ev={ev} />
      <span className="text-lg leading-snug font-extrabold tracking-[-0.005em]">{ev.nome}</span>
      {ev.tema && <span className="line-clamp-2 text-[13.5px]">{ev.tema}</span>}
      <Meta><Calendar /> {m ? formatarDataAno(m.data) : '—'}<Separador /><Clock /> {m ? `${m.inicio}–${m.fim} · ${formatarDuracao(duracao(m))}` : '—'}</Meta>
      <Meta><Mic /> {ev.facilitador || 'Sem responsável definido'}</Meta>
      <span className="mt-auto flex items-center gap-[18px] border-t pt-3">
        <span className="flex items-baseline gap-2">
          <b className="text-[30px] leading-none font-extrabold">{(m && jaPassou(m)) || manual ? st.participantes : '—'}</b>
          <span className="text-muted-foreground">participantes</span>
        </span>
        {(manual || (m && temPresenca(ev, m))) && (
          <span className="rounded-full border border-cinza-200 px-[7px] py-px text-[11px] font-bold text-muted-foreground">
            {manual ? 'informado manualmente' : 'via Teams'}
          </span>
        )}
      </span>
    </>
  );
}

const Estatistica = ({ valor, rotulo }: { valor: number; rotulo: string }) => (
  <span><b className="block text-xl leading-tight font-extrabold">{valor}</b><span className="text-xs text-muted-foreground">{rotulo}</span></span>
);
