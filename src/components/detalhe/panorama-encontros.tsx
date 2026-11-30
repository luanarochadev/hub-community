/* Panorama por dia: um cartão por encontro com o % de tempo assistido sobre a carga prevista. */
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { panoramaEncontros, type NivelPanorama } from '@/lib/dominio/regras';
import type { Configuracoes, Evento } from '@/lib/dominio/tipos';
import { doisDigitos, formatarDuracao, lerISO } from '@/lib/dominio/utilidades';

const ESTILO_NIVEL: Record<NivelPanorama, string> = {
  alto: 'border-t-verde-300',
  medio: 'border-t-azul',
  baixo: 'border-t-laranja-300',
  nulo: 'border-t-[#c0392b]',
  futuro: 'border-t-ceramica',
  semRegistro: 'border-t-cinza-200',
};

const dataCurta = (s: string) => { const d = lerISO(s); return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`; };
const pct = (v: number) => `${v.toFixed(1)}%`;

export function PanoramaEncontros({ ev, configuracoes: cfg }: { ev: Evento; configuracoes: Configuracoes }) {
  const dias = panoramaEncontros(ev, cfg);
  if (!dias.length) return null;
  const duracoes = [...new Set(dias.map((d) => d.duracao))];
  const curtos = dias.filter((d) => d.duracaoRegistrada != null);

  return (
    <Card className="mb-[18px] gap-0 rounded-cartao px-[22px] py-5 shadow-suave ring-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg">Panorama dos encontros</h3>
          <div className="text-[12.5px] text-muted-foreground">
            Percentuais calculados sobre {duracoes.length === 1 ? `${formatarDuracao(duracoes[0])} por encontro` : 'a carga prevista de cada encontro'}.
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-verde-50 px-3 py-1 text-verde-400">Presente ≥ {cfg.percentualPresenca}%</span>
          <span className="rounded-full bg-laranja-50 px-3 py-1 text-laranja-400">Parcial 0,1%–{cfg.percentualPresenca}%</span>
          <span className="rounded-full bg-[#fbe3e1] px-3 py-1 text-[#8a1f15]">Ausente 0%</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-2.5">
        {dias.map((d) => {
          const realizado = d.nivel !== 'futuro' && d.nivel !== 'semRegistro';
          return (
            <div key={d.encontro.id}
              title={realizado ? `${d.presentes} com presença válida · ${d.parciais} parciais` : undefined}
              className={cn('flex flex-col gap-1 rounded-[14px] border border-t-[5px] border-border px-3.5 pt-3 pb-3.5', realizado ? 'bg-card' : 'bg-palido', ESTILO_NIVEL[d.nivel])}>
              <b className={cn('text-[15px]', !realizado && 'text-cinza-400')}>{dataCurta(d.encontro.data)}</b>
              <span className={cn('text-[26px] leading-tight font-extrabold tracking-[-0.01em]', !realizado && 'text-cinza-400')}>
                {realizado ? pct(d.pct) : '—'}
              </span>
              <span className="text-[12.5px] leading-snug text-muted-foreground">
                {realizado
                  ? <>{d.participaram} de {d.base}<br />participaram</>
                  : d.nivel === 'futuro' ? 'Aguardando encontro' : 'Sem presença registrada'}
              </span>
            </div>
          );
        })}
      </div>

      {curtos.map((d) => (
        <div key={d.encontro.id} className="mt-3.5 rounded-[12px] border-l-4 border-laranja-300 bg-laranja-50/50 px-4 py-3 text-[13.5px]">
          <b>Atenção em {dataCurta(d.encontro.data)}:</b> o relatório registra no máximo {formatarDuracao(d.duracaoRegistrada!)} de permanência.
          Mantive a carga prevista de {formatarDuracao(d.duracao)} como denominador.
        </div>
      ))}
    </Card>
  );
}
