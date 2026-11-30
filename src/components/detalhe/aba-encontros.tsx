'use client';

import { AlertTriangle, Check, Clock, LayoutGrid, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { excluirEncontro } from '@/acoes/encontros';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useConfirmar } from '@/components/comum/confirmacao';
import { Vazio } from '@/components/comum/visuais';
import type { ModalEventoAberto } from '@/components/modais/modais-evento';
import { ehSerie, encontrosOrdenados, estatisticasEncontro } from '@/lib/dominio/regras';
import type { Configuracoes, Evento } from '@/lib/dominio/tipos';
import {
  DIAS_SEMANA, doisDigitos, duracao, formatarData, formatarDataAno, formatarDuracao, jaPassou, lerISO, MESES, plural, porcentagem,
} from '@/lib/dominio/utilidades';

export function AbaEncontros({
  ev, configuracoes: cfg, abrirModal, abrirImportacao,
}: { ev: Evento; configuracoes: Configuracoes; abrirModal: (m: ModalEventoAberto) => void; abrirImportacao: (t: 'teams', encontroId: string) => void }) {
  const confirmar = useConfirmar();
  const serie = ehSerie(ev), encontros = encontrosOrdenados(ev);
  const base = ev.tipo === 'jornada' ? 'selecionados' : 'inscritos';

  const excluir = async (encontroId: string) => {
    const m = ev.encontros.find((e) => e.id === encontroId)!;
    const n = Object.values(ev.presencas[m.id] ?? {}).filter((v) => v > 0).length;
    if (ev.encontros.length === 1) return toast.error('O evento precisa ter ao menos um encontro.');
    if (!(await confirmar({
      mensagem: n
        ? <>O encontro de <b>{formatarDataAno(m.data)}</b> tem <b>{plural(n, 'presença registrada', 'presenças registradas')}</b>, que serão apagadas. Excluir mesmo assim?</>
        : <>Excluir o encontro de <b>{formatarDataAno(m.data)}</b>?</>,
      rotulo: 'Excluir encontro',
    }))) return;
    const r = await excluirEncontro(ev.id, encontroId);
    if (r.ok) toast(r.mensagem); else toast.error(r.erros[0]);
  };

  return (
    <>
      {serie && (
        <Card className="mb-4 gap-0 rounded-cartao px-[22px] py-5 shadow-suave ring-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base">Frequência por encontro</h3>
              <div className="text-[12.5px] text-muted-foreground">% de {base} com presença válida em cada encontro realizado</div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-[3px] bg-azul" />% de presença</span>
              <span className="flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-[3px] bg-laranja-300" />meta de aprovação</span>
            </div>
          </div>
          <GraficoFrequencia ev={ev} cfg={cfg} />
        </Card>
      )}

      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base">{plural(encontros.length, 'encontro', 'encontros')} · {formatarDuracao(encontros.reduce((a, e) => a + duracao(e), 0))} no total</h3>
        {serie && <Button onClick={() => abrirModal({ tipo: 'encontro', eventoId: ev.id })}><Plus /> Encontro</Button>}
      </div>

      <div className="grid gap-2.5">
        {encontros.length ? encontros.map((m, i) => {
          const d = lerISO(m.data), s = estatisticasEncontro(ev, m, cfg), passou = jaPassou(m);
          const tot = Math.max(1, s.base);
          return (
            <article key={m.id} className={cn('grid grid-cols-[64px_minmax(0,1fr)] items-center gap-[18px] rounded-cartao px-4 py-3.5 compacto:grid-cols-[72px_minmax(160px,1fr)_minmax(220px,1.4fr)_80px_auto]',
              passou ? 'bg-card shadow-suave' : 'border border-dashed border-cinza-200 bg-palido')}>
              <div className={cn('flex size-16 flex-col items-center justify-center rounded-[14px] leading-[1.05]', passou ? 'bg-azul-escuro text-white' : 'bg-ceramica text-azul-escuro')}>
                <b className="text-[22px] font-extrabold">{doisDigitos(d.getDate())}</b>
                <span className="text-[11px] font-bold tracking-[0.06em] uppercase">{MESES[d.getMonth()]}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <b className="text-[14.5px]">{serie ? `Encontro ${i + 1}` : 'Encontro único'} · {DIAS_SEMANA[d.getDay()]}</b>
                <span className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted-foreground"><Clock className="size-4" /> {m.inicio}–{m.fim} · {formatarDuracao(duracao(m))} {!passou && <Badge variant="info">Futuro</Badge>}</span>
                <span className="text-[12.5px] text-muted-foreground">
                  {passou ? (s.registrado
                    ? <span className="inline-flex items-center gap-[5px] text-xs font-bold text-verde-400"><Check className="size-4" /> Presença registrada</span>
                    : <span className="inline-flex items-center gap-[5px] text-xs font-bold text-laranja-400"><AlertTriangle className="size-4" /> Sem presença registrada</span>)
                    : 'Aguardando realização'}
                </span>
              </div>
              <div className="col-span-full compacto:col-span-1">
                <div className="flex h-2.5 overflow-hidden rounded-full bg-ceramica" aria-hidden>
                  {passou && s.registrado && <>
                    <i className="block h-full bg-verde-400" style={{ width: `${(s.presentes / tot) * 100}%` }} />
                    <i className="block h-full bg-laranja-200" style={{ width: `${(s.parciais / tot) * 100}%` }} />
                    <i className="block h-full bg-cinza-200" style={{ width: `${(s.ausentes / tot) * 100}%` }} />
                  </>}
                </div>
                <div className="mt-[7px] flex flex-wrap gap-3 text-xs text-muted-foreground [&_b]:text-foreground">
                  {passou && s.registrado ? <>
                    <span><b>{s.presentes}</b> presentes</span><span><b>{s.parciais}</b> parciais</span>
                    <span><b>{serie ? s.ausentes : 0}</b> ausentes</span>{serie && <span>base: {s.base} {base}</span>}
                  </> : passou ? 'Importe o relatório do Teams ou registre manualmente.' : 'Sem dados até a data do encontro.'}
                </div>
              </div>
              <div className="col-span-full text-[22px] font-extrabold compacto:col-span-1 compacto:text-right">
                {serie ? porcentagem(passou && s.registrado ? s.pct : null) : passou && s.registrado ? s.presentes : '—'}
                <div className="text-[11px] font-semibold text-muted-foreground">{serie ? 'presença' : 'presentes'}</div>
              </div>
              <div className="col-span-full flex flex-wrap gap-1 compacto:col-span-1 compacto:justify-end">
                <Button size="xs" variant="outline" onClick={() => abrirImportacao('teams', m.id)}><Upload /> Importar Teams</Button>
                <Button size="xs" variant="outline" onClick={() => abrirModal({ tipo: 'presencasEncontro', eventoId: ev.id, encontroId: m.id })}><LayoutGrid /> Presenças</Button>
                <Button size="icon-sm" variant="outline" aria-label="Editar encontro" onClick={() => abrirModal({ tipo: 'encontro', eventoId: ev.id, encontroId: m.id })}><Pencil /></Button>
                {serie && <Button size="icon-sm" variant="outline" aria-label="Excluir encontro" onClick={() => excluir(m.id)}><Trash2 /></Button>}
              </div>
            </article>
          );
        }) : <Vazio titulo="Nenhum encontro" />}
      </div>
    </>
  );
}

function GraficoFrequencia({ ev, cfg }: { ev: Evento; cfg: Configuracoes }) {
  const pontos = encontrosOrdenados(ev).filter(jaPassou).map((m) => ({ m, s: estatisticasEncontro(ev, m, cfg) })).filter((x) => x.s.registrado && x.s.pct != null);
  if (!pontos.length) return <p className="mt-4 mb-1 text-muted-foreground">O gráfico aparece quando houver encontros realizados com presença registrada.</p>;
  const W = 820, H = 220, L = 40, R = 16, Tp = 16, B = 34, w = W - L - R, h = H - Tp - B;
  const x = (i: number) => L + (pontos.length === 1 ? w / 2 : (i * w) / (pontos.length - 1));
  const y = (v: number) => Tp + h - (v / 100) * h;
  const linha = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.s.pct!).toFixed(1)}`).join(' ');
  const area = `${linha} L${x(pontos.length - 1).toFixed(1)},${Tp + h} L${x(0).toFixed(1)},${Tp + h} Z`;
  const meta = cfg.percentualAprovacao;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Frequência por encontro" className="mt-2 block h-auto w-full">
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3e2da" />
          <text x={L - 8} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize={11} fill="#646459">{v}%</text>
        </g>
      ))}
      <line x1={L} x2={W - R} y1={y(meta)} y2={y(meta)} stroke="#e56813" strokeDasharray="5 4" strokeWidth={1.5} />
      <text x={W - R} y={y(meta) - 8} textAnchor="end" fontSize={11} fontWeight={700} fill="#b54c04">meta {meta}%</text>
      <path d={area} fill="#004254" opacity={0.08} />
      <path d={linha} fill="none" stroke="#004254" strokeWidth={2.5} strokeLinejoin="round" />
      {pontos.map((p, i) => (
        <g key={p.m.id}>
          <circle cx={x(i)} cy={y(p.s.pct!)} r={5} fill="#fff" stroke="#004254" strokeWidth={2.5}>
            <title>{`${formatarDataAno(p.m.data)}: ${porcentagem(p.s.pct)} (${p.s.presentes} de ${p.s.base})`}</title>
          </circle>
          <text x={x(i)} y={y(p.s.pct!) - 12} textAnchor="middle" fontSize={11} fontWeight={800} fill="#002532">{Math.round(p.s.pct!)}%</text>
          <text x={x(i)} y={H - 12} textAnchor="middle" fontSize={11} fill="#646459">{formatarData(p.m.data)}</text>
        </g>
      ))}
    </svg>
  );
}
