/* Peças visuais reutilizáveis do design (sem estado). */
import type { ComponentType, ReactNode } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { StatusEvento, StatusPresenca } from '@/lib/dominio/tipos';
import { porcentagem } from '@/lib/dominio/utilidades';

type Icone = ComponentType<{ className?: string }>;

/** Anel de participação (%). */
export function Anel({ valor, cor, tamanho = 56 }: { valor: number | null; cor: string; tamanho?: number }) {
  const r = tamanho / 2 - 5, c = 2 * Math.PI * r, p = valor == null ? 0 : Math.max(0, Math.min(100, valor));
  return (
    <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} role="img" aria-label={`Participação ${porcentagem(valor)}`}>
      <circle cx={tamanho / 2} cy={tamanho / 2} r={r} fill="none" stroke="#e3e2da" strokeWidth={6} />
      <circle cx={tamanho / 2} cy={tamanho / 2} r={r} fill="none" stroke={cor} strokeWidth={6} strokeLinecap="round"
        strokeDasharray={`${(c * p) / 100} ${c}`} transform={`rotate(-90 ${tamanho / 2} ${tamanho / 2})`} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fontSize={tamanho > 50 ? 13 : 11} fontWeight={800} fill="#002532">
        {porcentagem(valor)}
      </text>
    </svg>
  );
}

/** Cartão de indicador com canto chanfrado. */
export function Kpi({ rotulo, valor, detalhe, icone: I, escuro }: { rotulo: string; valor: ReactNode; detalhe: ReactNode; icone: Icone; escuro?: boolean }) {
  return (
    <div className="drop-shadow-[0_4px_10px_rgba(0,37,50,0.08)]">
      <div className={cn('chanfro-g flex h-full min-h-32 flex-col gap-1.5 px-[22px] py-5', escuro ? 'bg-azul-escuro text-white' : 'bg-card')}>
        <span className={cn('flex items-center gap-2 text-[13px] font-semibold', escuro ? 'text-aco' : 'text-muted-foreground')}>
          <I className="size-4" /> {rotulo}
        </span>
        <span className="text-[40px] leading-[1.05] font-extrabold tracking-[-0.02em]">{valor}</span>
        <span className={cn('text-[12.5px]', escuro ? 'text-[#d6d6cf]' : 'text-muted-foreground')}>{detalhe}</span>
      </div>
    </div>
  );
}

const ESTILO_PRESENCA: Record<StatusPresenca, string> = {
  presente: 'bg-verde-100 text-verde-500',
  parcial: 'bg-laranja-50 text-laranja-500 outline outline-1 -outline-offset-1 outline-laranja-100',
  falta: 'bg-ceramica text-cinza-500',
  futuro: 'tracejado-futuro text-cinza-400 font-semibold',
};
const SIMBOLO_PRESENCA: Record<StatusPresenca, string> = { presente: 'P', parcial: '½', falta: '·', futuro: '' };

export const ChipPresenca = ({ status, titulo }: { status: StatusPresenca; titulo?: string }) => (
  <span title={titulo} className={cn('grid size-[22px] place-items-center rounded-[7px] text-xs leading-none font-extrabold', ESTILO_PRESENCA[status])}>
    {SIMBOLO_PRESENCA[status]}
  </span>
);

export function LegendaPresenca({ percentual }: { percentual: number }) {
  return (
    <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5"><ChipPresenca status="presente" /> presença (≥ {percentual}%)</span>
      <span className="flex items-center gap-1.5"><ChipPresenca status="parcial" /> parcial (não conta)</span>
      <span className="flex items-center gap-1.5"><ChipPresenca status="falta" /> falta</span>
      <span className="flex items-center gap-1.5"><ChipPresenca status="futuro" /> encontro futuro</span>
    </div>
  );
}

export function SeloStatusEvento({ status }: { status: StatusEvento }) {
  switch (status) {
    case 'cancelado': return <Badge variant="neutro">Cancelado</Badge>;
    case 'concluido': return <Badge variant="escuro">Concluído</Badge>;
    case 'andamento': return <Badge variant="ok">Em andamento</Badge>;
    case 'agendado': return <Badge variant="info">Agendado</Badge>;
    default: return <Badge variant="tracejado">Sem encontros</Badge>;
  }
}

/** Barra de frequência com marcador da meta. */
export function BarraFrequencia({ valor, meta, baixa }: { valor: number | null; meta: number; baixa?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-ceramica">
        <i className={cn('absolute inset-y-0 left-0 rounded-full', baixa ? 'bg-laranja-300' : 'bg-azul')} style={{ width: `${Math.min(100, valor ?? 0)}%` }} />
        <em className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-azul-escuro opacity-50" style={{ left: `${meta}%` }} />
      </div>
      <b className="min-w-[38px] text-right text-[13px]">{porcentagem(valor)}</b>
    </div>
  );
}

export function Vazio({ titulo, children, className }: { titulo: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('col-span-full rounded-cartao border border-dashed border-cinza-200 bg-card px-6 py-12 text-center', className)}>
      <h3 className="mb-1.5 text-lg">{titulo}</h3>
      <div className="flex flex-col items-center gap-3 text-muted-foreground">{children}</div>
    </div>
  );
}

export function Busca({ rotulo, valor, aoMudar, placeholder }: { rotulo: string; valor: string; aoMudar: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative flex w-full items-center compacto:w-auto">
      <span className="sr-only">{rotulo}</span>
      <Search className="absolute left-3 size-4 text-muted-foreground" />
      <Input value={valor} onChange={(e) => aoMudar(e.target.value)} placeholder={placeholder} className="w-full border-border bg-card pl-9 compacto:w-[220px]" />
    </label>
  );
}

/** Avatar com iniciais. */
export const Avatar = ({ texto }: { texto: string }) => (
  <span aria-hidden className="grid size-9 flex-none place-items-center rounded-[11px] bg-ceramica text-[13px] font-extrabold text-azul-escuro">{texto}</span>
);

/** Pílula de filtro com contador (ex.: categorias, filtros de participantes). */
export function PilulaFiltro({
  ativa, cor, contagem, onClick, children, pequena,
}: { ativa: boolean; cor?: string; contagem: number; onClick: () => void; children: ReactNode; pequena?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={ativa}
      style={cor ? ({ '--cor': cor } as React.CSSProperties) : undefined}
      className={cn(
        'flex items-center gap-2 rounded-full border font-semibold transition-all duration-200',
        pequena ? 'min-h-9 py-[5px] pr-[7px] pl-3 text-[13px]' : 'min-h-10 py-1.5 pr-2 pl-3.5',
        ativa
          ? cor ? 'border-(--cor) bg-(--cor) text-white' : 'border-azul-escuro bg-azul-escuro text-white'
          : 'border-border bg-card hover:border-cinza-200',
      )}>
      {children}
      <span className={cn('min-w-[22px] rounded-full px-2 py-0.5 text-center text-xs font-extrabold', ativa ? 'bg-white/20 text-white' : 'bg-background')}>{contagem}</span>
    </button>
  );
}
