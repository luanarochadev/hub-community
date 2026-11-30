/* Esqueletos de carregamento (sobre o Skeleton do shadcn).
   Cada um reproduz a forma da tela real para evitar saltos de layout. */
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

/** Variante para fundos escuros (barra lateral, hero). */
const SkeletonEscuro = ({ className }: { className?: string }) => <Skeleton className={cn('bg-white/10', className)} />;
/** Variante para dentro de cartões brancos. */
const SkeletonClaro = ({ className }: { className?: string }) => <Skeleton className={cn('bg-muted', className)} />;

/* ---------- Barra lateral ---------- */
export function EsqueletoBarraLateral() {
  return (
    <div aria-hidden className="hidden w-72 flex-none p-4 compacto:block">
      <div className="fixed top-4 bottom-4 left-4 flex w-64 flex-col gap-6 rounded-painel bg-sidebar px-3.5 py-5 shadow-forte">
        <div className="flex items-center gap-3 px-1.5">
          <SkeletonEscuro className="chanfro-p size-10 rounded-none" />
          <div className="flex flex-col gap-1.5"><SkeletonEscuro className="h-3.5 w-28" /><SkeletonEscuro className="h-3 w-36" /></div>
        </div>
        {[2, 4].map((n, g) => (
          <div key={g} className="flex flex-col gap-2 px-1">
            <SkeletonEscuro className="mb-1 h-2.5 w-24" />
            {Array.from({ length: n }, (_, i) => <SkeletonEscuro key={i} className="h-[42px] w-full rounded-xl" />)}
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-2 border-t border-sidebar-border px-1 pt-3">
          {Array.from({ length: 4 }, (_, i) => <SkeletonEscuro key={i} className="h-8 w-full rounded-xl" />)}
        </div>
      </div>
    </div>
  );
}

/* ---------- Tela de eventos ---------- */
export function EsqueletoCabecalho() {
  return (
    <div aria-hidden className="mb-5 flex flex-col gap-2">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
  );
}

export function EsqueletoKpis() {
  return (
    <div aria-hidden className="mb-7 grid gap-4 compacto:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className={cn('chanfro-g flex min-h-32 flex-col gap-3 px-[22px] py-5', i === 0 ? 'bg-azul-escuro' : 'bg-card')}>
          {i === 0
            ? <><SkeletonEscuro className="h-3.5 w-32" /><SkeletonEscuro className="h-10 w-16" /><SkeletonEscuro className="h-3 w-44" /></>
            : <><SkeletonClaro className="h-3.5 w-32" /><SkeletonClaro className="h-10 w-16" /><SkeletonClaro className="h-3 w-44" /></>}
        </div>
      ))}
    </div>
  );
}

export function EsqueletoCartaoEvento() {
  return (
    <div aria-hidden className="flex flex-col gap-3 rounded-cartao bg-card p-5 shadow-suave">
      <div className="flex justify-between"><SkeletonClaro className="h-[22px] w-24 rounded-full" /><SkeletonClaro className="h-[22px] w-24 rounded-full" /></div>
      <SkeletonClaro className="h-5 w-4/5" />
      <SkeletonClaro className="h-3.5 w-1/2" />
      <SkeletonClaro className="h-3.5 w-3/4" />
      <div className="flex gap-1">{Array.from({ length: 10 }, (_, i) => <SkeletonClaro key={i} className="size-3.5 rounded-[4px]" />)}</div>
      <SkeletonClaro className="h-3 w-2/3" />
      <div className="mt-auto flex items-center gap-[18px] border-t pt-3">
        <div className="flex flex-col gap-1.5"><SkeletonClaro className="h-5 w-8" /><SkeletonClaro className="h-3 w-14" /></div>
        <SkeletonClaro className="ml-auto size-14 rounded-full" />
      </div>
    </div>
  );
}

export function EsqueletoGradeEventos({ quantidade = 6 }: { quantidade?: number }) {
  return (
    <div className="grid gap-[18px] [grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr))]">
      {Array.from({ length: quantidade }, (_, i) => <EsqueletoCartaoEvento key={i} />)}
    </div>
  );
}

export function EsqueletoEventos() {
  return (
    <div role="status" aria-label="Carregando eventos" aria-busy>
      <EsqueletoCabecalho />
      <EsqueletoKpis />
      <div aria-hidden className="mb-[18px] border-b pb-3"><Skeleton className="h-6 w-52" /></div>
      <div aria-hidden className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">{[120, 92, 96, 118, 84].map((w) => <Skeleton key={w} className="h-10 rounded-full" style={{ width: w }} />)}</div>
        <div className="flex flex-wrap gap-2"><Skeleton className="h-10 w-[220px]" /><Skeleton className="h-10 w-40" /><Skeleton className="h-10 w-44" /></div>
      </div>
      <EsqueletoGradeEventos />
    </div>
  );
}

/* ---------- Detalhe do evento ---------- */
export function EsqueletoLinhasParticipantes({ quantidade = 8 }: { quantidade?: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-2">
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-[14px] bg-card px-3.5 py-3 shadow-suave">
          <SkeletonClaro className="size-9 flex-none rounded-[11px]" />
          <div className="flex w-48 flex-col gap-1.5"><SkeletonClaro className="h-3.5 w-36" /><SkeletonClaro className="h-3 w-44" /></div>
          <SkeletonClaro className="hidden h-3 w-20 compacto:block" />
          <SkeletonClaro className="hidden h-2 w-28 rounded-full compacto:block" />
          <div className="ml-auto hidden gap-[3px] amplo:flex">{Array.from({ length: 8 }, (_, j) => <SkeletonClaro key={j} className="size-[22px] rounded-[7px]" />)}</div>
          <SkeletonClaro className="h-[22px] w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function EsqueletoDetalhe() {
  return (
    <div role="status" aria-label="Carregando evento" aria-busy>
      <Skeleton aria-hidden className="mb-3.5 h-8 w-40" />
      <section aria-hidden className="mb-[18px] grid gap-6 rounded-painel bg-azul-escuro px-7 py-[26px] shadow-media amplo:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-3">
          <SkeletonEscuro className="h-3 w-56" />
          <SkeletonEscuro className="h-8 w-3/4" />
          <div className="flex flex-wrap gap-4"><SkeletonEscuro className="h-4 w-28" /><SkeletonEscuro className="h-4 w-44" /><SkeletonEscuro className="h-4 w-40" /></div>
          <div className="mt-1 flex gap-2"><SkeletonEscuro className="h-[34px] w-20" /><SkeletonEscuro className="h-[34px] w-36" /><SkeletonEscuro className="h-[34px] w-20" /></div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 self-end amplo:grid-cols-[repeat(4,96px)]">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-[14px] border border-white/10 bg-white/6 px-3.5 py-3">
              <SkeletonEscuro className="h-6 w-12" /><SkeletonEscuro className="h-3 w-16" />
            </div>
          ))}
        </div>
      </section>
      <div aria-hidden className="mb-[18px] flex gap-4 border-b pb-3"><Skeleton className="h-6 w-36" /><Skeleton className="h-6 w-48" /><Skeleton className="h-6 w-32" /></div>
      <div aria-hidden className="mb-[18px] flex flex-wrap gap-1.5">{[70, 80, 130, 150, 160, 120, 110].map((w, i) => <Skeleton key={i} className="h-9 rounded-full" style={{ width: w }} />)}</div>
      <EsqueletoLinhasParticipantes />
    </div>
  );
}

/* ---------- Aplicação inteira (primeira carga) ---------- */
export function EsqueletoAplicacao({ children = <EsqueletoEventos /> }: { children?: React.ReactNode }) {
  return (
    <div className="flex min-h-svh w-full">
      <EsqueletoBarraLateral />
      <div className="min-w-0 flex-1">
        <div aria-hidden className="flex h-14 items-center gap-2 px-4 compacto:px-8">
          <Skeleton className="size-9 rounded-[9px]" />
          <Skeleton className="h-4 w-32 compacto:hidden" />
        </div>
        <div className="max-w-[1480px] px-4 pb-16 compacto:px-8">{children}</div>
      </div>
    </div>
  );
}
