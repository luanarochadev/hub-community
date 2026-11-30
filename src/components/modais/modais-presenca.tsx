'use client';

/* Edição manual de presença: por pessoa (todos os encontros) e por encontro (todas as pessoas). */
import { useState, useTransition } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { salvarPresencasEncontro, salvarPresencasPessoa } from '@/acoes/encontros';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { Avatar, ChipPresenca } from '@/components/comum/visuais';
import { classificarMinutos, ehSerie, encontrosOrdenados, idsContabilizados, inscricaoDe } from '@/lib/dominio/regras';
import type { Configuracoes, Evento, Pessoa } from '@/lib/dominio/tipos';
import { duracao, formatarData, formatarDataAno, iniciais, jaPassou, plural } from '@/lib/dominio/utilidades';

const classeLinha = 'grid grid-cols-[minmax(0,1fr)_110px_40px_auto] items-center gap-2.5 rounded-xl bg-background px-2.5 py-2 max-compacto:grid-cols-[minmax(0,1fr)_90px_30px]';

function LinhaMinutos({
  rotulo, conteudo, minutos, duracaoMin, cfg, aoMudar,
}: { rotulo: string; conteudo: React.ReactNode; minutos: number; duracaoMin: number; cfg: Configuracoes; aoMudar: (v: number) => void }) {
  return (
    <div className={classeLinha}>
      {conteudo}
      <Input type="number" min={0} className="h-9 px-2" aria-label={rotulo} value={Math.round(minutos)} onChange={(e) => aoMudar(+e.target.value || 0)} />
      <ChipPresenca status={classificarMinutos(minutos, duracaoMin, cfg)} />
      <div className="flex gap-1 max-compacto:col-span-3">
        <Button variant="outline" size="xs" onClick={() => aoMudar(duracaoMin)}>Integral</Button>
        <Button variant="outline" size="xs" onClick={() => aoMudar(0)}>Falta</Button>
      </div>
    </div>
  );
}

export function ModalPresencaPessoa({ evento, pessoa, configuracoes, aoFechar }: { evento: Evento; pessoa: Pessoa; configuracoes: Configuracoes; aoFechar: () => void }) {
  const encontros = encontrosOrdenados(evento);
  const [valores, setValores] = useState<Record<string, number>>(() =>
    Object.fromEntries(encontros.map((e) => [e.id, evento.presencas[e.id]?.[pessoa.id] ?? 0])));
  const [pendente, iniciar] = useTransition();

  const salvar = () => iniciar(async () => {
    const r = await salvarPresencasPessoa(evento.id, pessoa.id, valores);
    if (!r.ok) { toast.error(r.erros[0]); return; }
    toast(r.mensagem);
    aoFechar();
  });

  return (
    <Janela tamanho="m" aoFechar={aoFechar} titulo={`Presença de ${pessoa.nome}`}
      descricao={`${pessoa.email} · minutos em cada encontro (presença com ≥ ${configuracoes.percentualPresenca}% da duração)`}
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button onClick={salvar} disabled={pendente}>Salvar presença</Button>
      </AcoesRodape>}>
      <div className="flex max-h-[460px] flex-col gap-1.5 overflow-y-auto">
        {encontros.map((e) => (
          <LinhaMinutos key={e.id} rotulo={`Minutos em ${formatarData(e.data)}`} minutos={valores[e.id] ?? 0} duracaoMin={duracao(e)} cfg={configuracoes}
            aoMudar={(v) => setValores({ ...valores, [e.id]: v })}
            conteudo={<div><b>{formatarDataAno(e.data)}</b> <span className="text-[12.5px] text-muted-foreground">· {e.inicio}–{e.fim} · {duracao(e)} min</span> {!jaPassou(e) && <Badge variant="info">Futuro</Badge>}</div>} />
        ))}
      </div>
    </Janela>
  );
}

export function ModalPresencasEncontro({
  evento, encontroId, pessoas, configuracoes, aoFechar,
}: { evento: Evento; encontroId: string; pessoas: Record<string, Pessoa>; configuracoes: Configuracoes; aoFechar: () => void }) {
  const encontro = evento.encontros.find((e) => e.id === encontroId)!;
  const dur = duracao(encontro);
  const [valores, setValores] = useState<Record<string, number>>(() => ({ ...(evento.presencas[encontroId] ?? {}) }));
  const [pendente, iniciar] = useTransition();
  const ids = [...new Set([...(ehSerie(evento) ? evento.inscricoes.map((i) => i.pessoaId) : []), ...Object.keys(valores)])]
    .filter((pid) => pessoas[pid])
    .sort((a, b) => pessoas[a].nome.localeCompare(pessoas[b].nome, 'pt-BR'));

  const marcarTodos = () => {
    const alvo = new Set([...(ehSerie(evento) ? idsContabilizados(evento) : []), ...Object.keys(valores)]);
    setValores({ ...valores, ...Object.fromEntries([...alvo].map((pid) => [pid, dur])) });
  };
  const salvar = () => iniciar(async () => {
    const r = await salvarPresencasEncontro(evento.id, encontroId, valores);
    if (!r.ok) { toast.error(r.erros[0]); return; }
    toast(r.mensagem);
    aoFechar();
  });

  return (
    <Janela tamanho="m" aoFechar={aoFechar} titulo={`Presenças · ${formatarDataAno(encontro.data)}`}
      descricao={`${encontro.inicio}–${encontro.fim} · ${dur} min · presença com ≥ ${Math.ceil((dur * configuracoes.percentualPresenca) / 100)} min`}
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button onClick={salvar} disabled={pendente}>Salvar presenças</Button>
      </AcoesRodape>}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-muted-foreground">
          {plural(ids.length, 'pessoa', 'pessoas')}{evento.tipo === 'jornada' && ' (inscritos e não selecionados aparecem, mas só selecionados contam)'}
        </span>
        <Button size="sm" onClick={marcarTodos}><Check /> Marcar todos com presença integral</Button>
      </div>
      <div className="flex max-h-[460px] flex-col gap-1.5 overflow-y-auto">
        {ids.length ? ids.map((pid) => {
          const p = pessoas[pid];
          return (
            <LinhaMinutos key={pid} rotulo={`Minutos de ${p.nome}`} minutos={valores[pid] ?? 0} duracaoMin={dur} cfg={configuracoes}
              aoMudar={(v) => setValores({ ...valores, [pid]: v })}
              conteudo={<div className="flex min-w-0 items-center gap-[11px]">
                <Avatar texto={iniciais(p.nome)} />
                <div className="min-w-0">
                  <b className="block truncate">{p.nome}</b>
                  <span className="block truncate text-xs text-muted-foreground">{p.email}{ehSerie(evento) && !inscricaoDe(evento, pid) && ' · fora da lista'}</span>
                </div>
              </div>} />
          );
        }) : <p className="text-muted-foreground">Ninguém para registrar. Importe o relatório do Teams.</p>}
      </div>
    </Janela>
  );
}
