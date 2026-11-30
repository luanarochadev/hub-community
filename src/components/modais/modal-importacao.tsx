'use client';

/* Importação de planilhas: a leitura (CSV/XLSX) acontece no navegador e
   só as linhas interpretadas são enviadas para a Server Action. */
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, LoaderCircle, Upload, Users } from 'lucide-react';
import { toast } from 'sonner';
import { importarPlanilha } from '@/acoes/importacoes';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { ORDEM_TIPOS, TIPOS } from '@/lib/dominio/constantes';
import { entradasInscritos, entradasTeams, lerTabela } from '@/lib/dominio/planilhas';
import { ehSerie, encontrosOrdenados, temPresenca } from '@/lib/dominio/regras';
import type { Comunidade, Evento, TipoImportacao } from '@/lib/dominio/tipos';
import { formatarDataAno, jaPassou } from '@/lib/dominio/utilidades';

/** Tipo padrão e encontro sugerido (o primeiro já realizado sem presença). */
export function sugestaoImportacao(ev: Evento | undefined) {
  if (!ev) return { tipoImportacao: 'teams' as TipoImportacao, encontroId: '' };
  const ms = encontrosOrdenados(ev);
  return {
    tipoImportacao: (ehSerie(ev) && !ev.inscricoes.length ? 'inscritos' : 'teams') as TipoImportacao,
    encontroId: (ms.find((m) => jaPassou(m) && !temPresenca(ev, m)) ?? ms[0])?.id ?? '',
  };
}

export function ModalImportacao({
  comunidade, inicial, aoFechar,
}: { comunidade: Comunidade; inicial: { eventoId?: string; tipoImportacao?: TipoImportacao; encontroId?: string }; aoFechar: () => void }) {
  const router = useRouter();
  const [eventoId, setEventoId] = useState(inicial.eventoId ?? '');
  const evento = comunidade.eventos.find((e) => e.id === eventoId);
  const sugerido = sugestaoImportacao(evento);
  const [tipo, setTipo] = useState<TipoImportacao>(inicial.tipoImportacao ?? sugerido.tipoImportacao);
  const [encontroId, setEncontroId] = useState(inicial.encontroId ?? sugerido.encontroId);
  const [erros, setErros] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();
  const arquivoRef = useRef<HTMLInputElement>(null);

  const serie = !!evento && ehSerie(evento);
  const tipoEfetivo: TipoImportacao = serie ? tipo : 'teams';
  const encontros = evento ? encontrosOrdenados(evento) : [];
  const elegiveis = comunidade.eventos.filter((e) => !e.cancelado || e.id === eventoId);

  const escolherEvento = (id: string) => {
    setEventoId(id);
    const s = sugestaoImportacao(comunidade.eventos.find((e) => e.id === id));
    setTipo(s.tipoImportacao);
    setEncontroId(s.encontroId);
  };

  const importar = () => {
    const arquivo = arquivoRef.current?.files?.[0];
    const faltando = [!evento && 'Escolha o evento.', !arquivo && 'Escolha o arquivo.',
      tipoEfetivo === 'teams' && evento && !evento.encontros.some((m) => m.id === encontroId) && 'Escolha o encontro.'].filter(Boolean) as string[];
    if (faltando.length || !evento || !arquivo) return setErros(faltando);
    iniciar(async () => {
      try {
        const linhas = await lerTabela(arquivo);
        const r = tipoEfetivo === 'teams'
          ? await importarPlanilha({ tipo: 'teams', eventoId: evento.id, encontroId, arquivo: arquivo.name, ...entradasTeams(linhas) })
          : await importarPlanilha({ tipo: 'inscritos', eventoId: evento.id, arquivo: arquivo.name, ...entradasInscritos(linhas) });
        if (!r.ok) return setErros(r.erros);
        toast(r.mensagem);
        aoFechar();
        router.push(`/comunidades/${comunidade.id}/eventos/${evento.id}?aba=importacoes`);
      } catch (e) {
        setErros([e instanceof Error ? e.message : 'Não foi possível ler o arquivo.']);
      }
    });
  };

  return (
    <Janela tamanho="m" aoFechar={aoFechar} titulo="Importar planilha"
      descricao="CSV, TSV ou XLSX. Pessoas são identificadas pelo e-mail, sem duplicar. Toda importação pode ser desfeita."
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Fechar</Button>
        <Button onClick={importar} disabled={!evento || pendente}>{pendente ? <LoaderCircle className="animate-spin" /> : <Upload />} Importar</Button>
      </AcoesRodape>}>
      <GradeCampos>
        <Campo largura={6} rotulo="Evento">
          <Select value={eventoId} onValueChange={escolherEvento}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Escolha o evento…" /></SelectTrigger>
            <SelectContent position="popper">
              {ORDEM_TIPOS.map((t) => {
                const grupo = elegiveis.filter((e) => e.tipo === t);
                return grupo.length ? (
                  <SelectGroup key={t}>
                    <SelectLabel>{TIPOS[t].plural}</SelectLabel>
                    {grupo.map((e) => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
                  </SelectGroup>
                ) : null;
              })}
            </SelectContent>
          </Select>
        </Campo>

        {evento && (
          <>
            <div className="col-span-2 flex flex-col gap-[5px] compacto:col-span-6">
              <span className="text-[12.5px] font-bold">O que você está importando?</span>
              <RadioGroup value={tipoEfetivo} onValueChange={(v) => setTipo(v as TipoImportacao)} className="flex flex-wrap gap-1.5">
                {serie && <OpcaoTipo valor="inscritos" ativo={tipoEfetivo === 'inscritos'} icone={<Users className="size-4" />}>Lista de inscritos</OpcaoTipo>}
                <OpcaoTipo valor="teams" ativo={tipoEfetivo === 'teams'} icone={<FileText className="size-4" />}>Relatório de presença do Teams</OpcaoTipo>
              </RadioGroup>
            </div>
            {tipoEfetivo === 'teams' ? (
              <Campo largura={6} rotulo="Encontro"
                dica="Colunas reconhecidas: nome, e-mail (ou Participant ID/UPN) e duração (“1h 12m 30s”, “00:45:10” ou minutos). Linhas repetidas da mesma pessoa são somadas.">
                <Select value={encontroId} onValueChange={setEncontroId}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Escolha o encontro…" /></SelectTrigger>
                  <SelectContent position="popper">
                    {encontros.map((m, i) => (
                      <SelectItem key={m.id} value={m.id}>
                        {serie ? `Encontro ${i + 1} · ` : ''}{formatarDataAno(m.data)} · {m.inicio}–{m.fim}{temPresenca(evento, m) ? ' · já tem presença' : ''}{jaPassou(m) ? '' : ' · futuro'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Campo>
            ) : (
              <p className="col-span-2 text-xs text-muted-foreground compacto:col-span-6">
                Colunas reconhecidas: nome, e-mail, área e status (Inscrito/Selecionado). E-mails já inscritos são ignorados.
              </p>
            )}
            <Campo largura={6} rotulo="Arquivo" htmlFor="i-arquivo">
              <div className="rounded-[14px] border-[1.5px] border-dashed border-cinza-200 bg-palido p-5 text-center">
                <input id="i-arquivo" ref={arquivoRef} type="file" accept=".csv,.tsv,.txt,.xlsx" className="text-sm" />
              </div>
            </Campo>
          </>
        )}
      </GradeCampos>
      <CaixaErros erros={erros} />
    </Janela>
  );
}

function OpcaoTipo({ valor, ativo, icone, children }: { valor: TipoImportacao; ativo: boolean; icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className={cn('flex flex-[1_1_200px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] font-semibold',
      ativo ? 'border-azul bg-azul-claro' : 'border-cinza-200')}>
      <RadioGroupItem value={valor} /> {icone} {children}
    </label>
  );
}
