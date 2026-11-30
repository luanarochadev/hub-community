'use client';

/* Cadastro de capacitação / jornada: dados, período e editor de encontros com calendário. */
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Clock, Plus, Repeat, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { salvarEventoSerie } from '@/acoes/eventos';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { useConfirmar } from '@/components/comum/confirmacao';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { TIPOS } from '@/lib/dominio/constantes';
import { encontrosOrdenados, validarEncontros, validarEventoSerie } from '@/lib/dominio/regras';
import type { Comunidade, Encontro, Evento, ResumoComunidade, TipoEvento } from '@/lib/dominio/tipos';
import {
  DIAS_SEMANA, doisDigitos, duracao, formatarDuracao, gerarId, hojeISO, lerISO, MESES_LONGOS, plural, somarDias,
} from '@/lib/dominio/utilidades';

interface Rascunho {
  nome: string;
  facilitador: string;
  dataInicio: string;
  dataFim: string;
  inicioPadrao: string;
  fimPadrao: string;
  encontros: Encontro[];
}

export function ModalEventoSerie({
  tipo, evento, comunidade, comunidades, aoFechar,
}: { tipo: TipoEvento; evento?: Evento; comunidade: Comunidade; comunidades?: ResumoComunidade[]; aoFechar: () => void }) {
  const T = TIPOS[tipo], ehNovo = !evento;
  const router = useRouter();
  const confirmar = useConfirmar();
  const [pendente, iniciar] = useTransition();
  const [d, setD] = useState<Rascunho>(() => evento
    ? { nome: evento.nome, facilitador: evento.facilitador, dataInicio: evento.dataInicio, dataFim: evento.dataFim, inicioPadrao: evento.inicioPadrao, fimPadrao: evento.fimPadrao, encontros: evento.encontros.map((e) => ({ ...e })) }
    : { nome: '', facilitador: '', dataInicio: '', dataFim: '', inicioPadrao: '19:00', fimPadrao: '21:00', encontros: [] });
  const [comunidadeId, setComunidadeId] = useState(comunidade.id);
  const [mes, setMes] = useState(() => (d.dataInicio || d.encontros[0]?.data || hojeISO()).slice(0, 7));
  const [repeticao, setRepeticao] = useState({ aberta: false, de: d.dataInicio || hojeISO(), ate: d.dataFim, dias: [] as number[] });
  const [erros, setErros] = useState<string[]>([]);

  const atualizar = (parcial: Partial<Rascunho>) => setD((x) => ({ ...x, ...parcial }));
  const encontros = encontrosOrdenados(d);
  const invalidos = new Set(validarEncontros(d).idsInvalidos);
  const total = encontros.reduce((a, e) => a + duracao(e), 0);

  /* ----- Calendário ----- */
  const [ano, mesNum] = mes.split('-').map(Number);
  const primeiroDia = new Date(ano, mesNum - 1, 1).getDay(), diasNoMes = new Date(ano, mesNum, 0).getDate();
  const hoje = hojeISO();
  const moverMes = (n: number) => { const x = new Date(ano, mesNum - 1 + n, 1); setMes(`${x.getFullYear()}-${doisDigitos(x.getMonth() + 1)}`); };

  const presencasExistentes = (ids: string[]) => ids.reduce((a, id) => a + Object.values(evento?.presencas[id] ?? {}).filter((v) => v > 0).length, 0);
  const removerEncontros = async (ids: string[]) => {
    const n = presencasExistentes(ids);
    if (n && !(await confirmar({ mensagem: <>Este encontro já tem <b>{plural(n, 'presença registrada', 'presenças registradas')}</b>. Ao salvar, essas presenças serão apagadas. Deseja remover?</>, rotulo: 'Remover encontro' }))) return;
    setD((x) => ({ ...x, encontros: x.encontros.filter((e) => !ids.includes(e.id)) }));
  };
  const clicarDia = (iso: string) => {
    const mesmos = d.encontros.filter((e) => e.data === iso);
    if (mesmos.length) return removerEncontros(mesmos.map((e) => e.id));
    atualizar({ encontros: [...d.encontros, { id: gerarId('m'), data: iso, inicio: d.inicioPadrao, fim: d.fimPadrao }], dataInicio: d.dataInicio || iso });
    setErros([]);
  };
  const adicionarEncontro = () => {
    let data = encontros.length ? somarDias(encontros[encontros.length - 1].data, 7) : d.dataInicio || hojeISO();
    if (d.dataFim && data > d.dataFim) data = d.dataFim;
    atualizar({ encontros: [...d.encontros, { id: gerarId('m'), data, inicio: d.inicioPadrao, fim: d.fimPadrao }] });
    setMes(data.slice(0, 7));
  };
  const editarEncontro = (id: string, campo: 'data' | 'inicio' | 'fim', valor: string) => {
    atualizar({ encontros: d.encontros.map((e) => (e.id === id ? { ...e, [campo]: valor } : e)) });
    if (campo === 'data' && valor) setMes(valor.slice(0, 7));
  };
  const aplicarPadrao = () => {
    atualizar({ encontros: d.encontros.map((e) => ({ ...e, inicio: d.inicioPadrao, fim: d.fimPadrao })) });
    toast('Horário padrão aplicado a todos os encontros.');
  };
  const gerarRepeticao = () => {
    const r = repeticao;
    if (!r.de || !r.ate || r.ate < r.de) return toast.error('Informe um período válido para repetir.');
    if (!r.dias.length) return toast.error('Escolha ao menos um dia da semana.');
    const novos: Encontro[] = [];
    for (let x = r.de; x <= r.ate; x = somarDias(x, 1)) {
      if (!r.dias.includes(lerISO(x).getDay())) continue;
      if (d.encontros.some((e) => e.data === x && e.inicio === d.inicioPadrao)) continue;
      novos.push({ id: gerarId('m'), data: x, inicio: d.inicioPadrao, fim: d.fimPadrao });
    }
    atualizar({ encontros: [...d.encontros, ...novos], dataInicio: d.dataInicio || r.de, dataFim: d.dataFim || r.ate });
    setRepeticao({ ...r, aberta: false });
    setMes(r.de.slice(0, 7));
    toast(`${plural(novos.length, 'encontro gerado', 'encontros gerados')}.`);
  };

  const salvar = () => {
    const errosLocais = validarEventoSerie(d);
    if (errosLocais.length) return setErros(errosLocais);
    iniciar(async () => {
      const r = await salvarEventoSerie({ ...d, id: evento?.id, comunidadeId, tipo });
      if (!r.ok) return setErros(r.erros);
      toast(r.mensagem);
      aoFechar();
      if (ehNovo) router.push(`/comunidades/${comunidadeId}/eventos/${r.eventoId}`);
    });
  };

  const opcoesComunidade = comunidades?.length ? comunidades : [{ id: comunidade.id, nome: comunidade.nome }];

  return (
    <Janela tamanho="g" aoFechar={aoFechar}
      titulo={ehNovo ? T.novo.replace('+ ', '') : `Editar ${T.rotulo.toLowerCase()}`}
      descricao="Defina os dados, o período e os encontros. Clique nos dias do calendário para incluir ou remover encontros."
      rodape={<>
        <div className="flex flex-wrap items-center gap-[22px]">
          <Total valor={encontros.length} rotulo="encontros" />
          <Total valor={formatarDuracao(total)} rotulo="carga horária total" />
        </div>
        <AcoesRodape>
          <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
          <Button onClick={salvar} disabled={pendente}>{ehNovo ? `Criar ${T.rotulo.toLowerCase()}` : 'Salvar alterações'}</Button>
        </AcoesRodape>
      </>}>
      <GradeCampos>
        <Campo largura={3} rotulo="Nome" obrigatorio htmlFor="f-nome">
          <Input id="f-nome" data-foco-inicial value={d.nome} onChange={(e) => atualizar({ nome: e.target.value })} />
        </Campo>
        <Campo rotulo={tipo === 'jornada' ? 'Instrutor' : 'Facilitador / instrutor'} htmlFor="f-fac">
          <Input id="f-fac" value={d.facilitador} onChange={(e) => atualizar({ facilitador: e.target.value })} />
        </Campo>
        <Campo largura={1} rotulo="Comunidade">
          <Select value={comunidadeId} onValueChange={setComunidadeId} disabled={!ehNovo}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{opcoesComunidade.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
          </Select>
        </Campo>
        <Campo largura={1} rotulo="Início" obrigatorio htmlFor="f-ini">
          <Input id="f-ini" type="date" value={d.dataInicio} onChange={(e) => { atualizar({ dataInicio: e.target.value }); if (e.target.value) setMes(e.target.value.slice(0, 7)); }} />
        </Campo>
        <Campo largura={1} rotulo="Término" htmlFor="f-fim">
          <Input id="f-fim" type="date" value={d.dataFim} onChange={(e) => atualizar({ dataFim: e.target.value })} />
        </Campo>
        <Campo largura={1} rotulo="Horário padrão início" obrigatorio htmlFor="f-hi">
          <Input id="f-hi" type="time" value={d.inicioPadrao} onChange={(e) => atualizar({ inicioPadrao: e.target.value })} />
        </Campo>
        <Campo largura={1} rotulo="Horário padrão término" obrigatorio htmlFor="f-hf">
          <Input id="f-hf" type="time" value={d.fimPadrao} onChange={(e) => atualizar({ fimPadrao: e.target.value })} />
        </Campo>
      </GradeCampos>

      <div className="grid items-start gap-[18px] amplo:grid-cols-[340px_minmax(0,1fr)]">
        {/* Calendário */}
        <div className="rounded-cartao border p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <Button variant="outline" size="icon" onClick={() => moverMes(-1)} aria-label="Mês anterior"><ChevronLeft /></Button>
            <div className="text-center">
              <b className="text-[15px]">{MESES_LONGOS[mesNum - 1]} {ano}</b>
              <small className="block text-xs font-semibold text-muted-foreground">{plural(encontros.filter((e) => e.data.startsWith(mes)).length, 'encontro', 'encontros')} no mês</small>
            </div>
            <Button variant="outline" size="icon" onClick={() => moverMes(1)} aria-label="Próximo mês"><ChevronRight /></Button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DIAS_SEMANA.map((w) => <span key={w} className="py-1 text-center text-[11px] font-bold text-muted-foreground uppercase">{w.slice(0, 3)}</span>)}
            {Array.from({ length: primeiroDia }, (_, i) => <span key={`v${i}`} />)}
            {Array.from({ length: diasNoMes }, (_, i) => {
              const dia = i + 1, iso = `${mes}-${doisDigitos(dia)}`;
              const n = encontros.filter((e) => e.data === iso).length;
              const noPeriodo = d.dataInicio && iso >= d.dataInicio && iso <= (d.dataFim || d.dataInicio);
              return (
                <button key={iso} type="button" onClick={() => clicarDia(iso)} aria-pressed={!!n}
                  aria-label={`${dia} de ${MESES_LONGOS[mesNum - 1]}${n ? `, ${n} encontro(s)` : ''}`}
                  className={cn('relative h-10 rounded-[10px] text-[13px] font-semibold hover:bg-background',
                    n ? 'bg-azul text-white hover:bg-azul' : noPeriodo && 'bg-azul-claro',
                    iso === hoje && 'after:absolute after:bottom-[5px] after:left-1/2 after:-ml-0.5 after:size-1 after:rounded-full after:bg-current')}>
                  {dia}
                  {n > 1 && <span className="absolute top-0.5 right-1 text-[9px] font-extrabold">{n}</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-3 text-[11.5px] text-muted-foreground">
            <span><i className="mr-1.5 inline-block size-2.5 rounded-[3px] bg-azul align-[-1px]" />encontro</span>
            <span><i className="mr-1.5 inline-block size-2.5 rounded-[3px] bg-azul-claro align-[-1px]" />período do evento</span>
          </div>
        </div>

        {/* Lista de encontros */}
        <div>
          <div className="mb-2.5 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={adicionarEncontro}><Plus /> Adicionar encontro</Button>
            <Button variant="outline" size="sm" onClick={aplicarPadrao}><Clock /> Aplicar horário padrão a todos</Button>
            <Button variant={repeticao.aberta ? 'default' : 'outline'} size="sm"
              onClick={() => setRepeticao((r) => ({ ...r, aberta: !r.aberta, de: r.de || d.dataInicio || hojeISO(), ate: r.ate || d.dataFim }))}>
              <Repeat /> Repetir semanalmente
            </Button>
          </div>
          {repeticao.aberta && (
            <div className="mb-2.5 flex flex-wrap items-end gap-3 rounded-[14px] border bg-palido p-3.5">
              <Campo rotulo="De" htmlFor="r-de" className="min-w-[140px]">
                <Input id="r-de" type="date" value={repeticao.de} onChange={(e) => setRepeticao({ ...repeticao, de: e.target.value })} />
              </Campo>
              <Campo rotulo="Até" htmlFor="r-ate" className="min-w-[140px]">
                <Input id="r-ate" type="date" value={repeticao.ate} onChange={(e) => setRepeticao({ ...repeticao, ate: e.target.value })} />
              </Campo>
              <div className="flex flex-col gap-[5px]">
                <span className="text-[12.5px] font-bold">Dias da semana</span>
                <div role="group" aria-label="Dias da semana" className="flex gap-1">
                  {DIAS_SEMANA.map((w, i) => {
                    const marcado = repeticao.dias.includes(i);
                    return (
                      <button key={w} type="button" aria-pressed={marcado}
                        onClick={() => setRepeticao({ ...repeticao, dias: marcado ? repeticao.dias.filter((x) => x !== i) : [...repeticao.dias, i] })}
                        className={cn('grid h-9 w-[38px] place-items-center rounded-[9px] border text-xs font-bold', marcado ? 'border-azul bg-azul text-white' : 'border-cinza-200 bg-white')}>
                        {w.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Button size="sm" onClick={gerarRepeticao}>Gerar encontros</Button>
            </div>
          )}
          <div className="flex max-h-[420px] flex-col gap-1.5 overflow-y-auto pr-1">
            <div className="grid grid-cols-[28px_minmax(140px,1.2fr)_108px_108px_70px_36px] gap-2 px-2 text-[11px] font-bold tracking-[0.05em] text-muted-foreground uppercase">
              <span>#</span><span>Data</span><span>Início</span><span>Término</span><span>Duração</span><span />
            </div>
            {encontros.length ? encontros.map((e, i) => (
              <div key={e.id} className={cn('grid grid-cols-[28px_minmax(140px,1.2fr)_108px_108px_70px_36px] items-center gap-2 rounded-[10px] bg-background px-2 py-1.5',
                invalidos.has(e.id) && 'outline-[1.5px] outline-laranja-300 outline-solid')}>
                <span className="text-center text-xs font-extrabold text-muted-foreground">{i + 1}</span>
                <Input className="h-9 px-2" type="date" aria-label={`Data do encontro ${i + 1}`} value={e.data} onChange={(x) => editarEncontro(e.id, 'data', x.target.value)} />
                <Input className="h-9 px-2" type="time" aria-label={`Início do encontro ${i + 1}`} value={e.inicio} onChange={(x) => editarEncontro(e.id, 'inicio', x.target.value)} />
                <Input className="h-9 px-2" type="time" aria-label={`Término do encontro ${i + 1}`} value={e.fim} onChange={(x) => editarEncontro(e.id, 'fim', x.target.value)} />
                <span className="text-[13px] font-bold">{duracao(e) ? formatarDuracao(duracao(e)) : '—'}</span>
                <Button variant="outline" size="icon-sm" onClick={() => removerEncontros([e.id])} aria-label={`Remover encontro ${i + 1}`}><Trash2 /></Button>
              </div>
            )) : <p className="p-2.5 text-muted-foreground">Nenhum encontro ainda. Clique nos dias do calendário, use “Repetir semanalmente” ou “+ Adicionar encontro”.</p>}
          </div>
        </div>
      </div>
      <CaixaErros erros={erros} />
    </Janela>
  );
}

const Total = ({ valor, rotulo }: { valor: React.ReactNode; rotulo: string }) => (
  <div><b className="block text-xl leading-tight font-extrabold">{valor}</b><span className="text-xs text-muted-foreground">{rotulo}</span></div>
);
