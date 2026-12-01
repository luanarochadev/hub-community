'use client';

/* Importação de planilhas: a leitura (CSV/XLSX) acontece no navegador e
   só as linhas interpretadas são enviadas para a Server Action. */
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, FileText, LoaderCircle, Upload, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { importarPlanilha } from '@/acoes/importacoes';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { ORDEM_TIPOS, TIPOS } from '@/lib/dominio/constantes';
import { datasCandidatas, encontroPorData, entradasInscritos, entradasTeams, lerTabela, type Tabela } from '@/lib/dominio/planilhas';
import { ehSerie, encontrosOrdenados, temPresenca } from '@/lib/dominio/regras';
import type { Comunidade, Encontro, Evento, TipoImportacao } from '@/lib/dominio/tipos';
import { formatarDataAno, jaPassou, plural } from '@/lib/dominio/utilidades';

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
  const [arquivos, setArquivos] = useState<ArquivoImportacao[]>([]);
  const [pendente, iniciar] = useTransition();

  const serie = !!evento && ehSerie(evento);
  const tipoEfetivo: TipoImportacao = serie ? tipo : 'teams';
  const encontros = evento ? encontrosOrdenados(evento) : [];
  const elegiveis = comunidade.eventos.filter((e) => !e.cancelado || e.id === eventoId);
  const multiplos = arquivos.length > 1;

  const escolherEvento = (id: string) => {
    setEventoId(id);
    const ev = comunidade.eventos.find((e) => e.id === id);
    const s = sugestaoImportacao(ev);
    setTipo(s.tipoImportacao);
    setEncontroId(s.encontroId);
    setArquivos((atual) => distribuirEncontros(atual.map((a) => ({ ...a, encontroId: '', status: 'pendente', mensagem: undefined })), ev, s.encontroId));
  };

  const escolherArquivos = async (lista: FileList | null) => {
    setErros([]);
    const lidos = await Promise.all([...(lista ?? [])].map(async (arquivo): Promise<ArquivoImportacao> => {
      try {
        const linhas = await lerTabela(arquivo);
        return { chave: `${arquivo.name}-${arquivo.size}-${arquivo.lastModified}`, arquivo, linhas, datas: datasCandidatas(arquivo.name, linhas), encontroId: '', status: 'pendente' };
      } catch (e) {
        return { chave: arquivo.name, arquivo, datas: [], encontroId: '', status: 'erro', mensagem: e instanceof Error ? e.message : 'Não foi possível ler o arquivo.' };
      }
    }));
    // Soma à lista atual (dá para escolher arquivos de pastas diferentes), sem repetir o mesmo arquivo.
    setArquivos((atual) => distribuirEncontros([...atual, ...lidos.filter((n) => !atual.some((a) => a.chave === n.chave))], evento, encontroId));
  };

  // Trocar o encontro de um arquivo que falhou o devolve para a fila.
  const mudarEncontro = (chave: string, id: string) => setArquivos((a) => a.map((x) => (x.chave === chave
    ? { ...x, encontroId: id, ...(x.linhas && x.status === 'erro' ? { status: 'pendente' as const, mensagem: undefined } : {}) } : x)));
  const remover = (chave: string) => setArquivos((a) => a.filter((x) => x.chave !== chave));

  const importar = () => {
    const fila = arquivos.filter((a) => a.status === 'pendente');
    const teams = tipoEfetivo === 'teams';
    const repetidos = teams ? fila.filter((a, i) => a.encontroId && fila.findIndex((b) => b.encontroId === a.encontroId) !== i) : [];
    const faltando = [
      !evento && 'Escolha o evento.',
      !arquivos.length && 'Escolha ao menos um arquivo.',
      arquivos.length > 0 && !fila.length && 'Nenhum arquivo pendente para importar.',
      teams && fila.some((a) => !evento?.encontros.some((m) => m.id === a.encontroId)) && (multiplos ? 'Escolha o encontro de cada arquivo.' : 'Escolha o encontro.'),
      repetidos.length > 0 && 'Há mais de um arquivo para o mesmo encontro; a segunda importação substituiria a primeira.',
    ].filter(Boolean) as string[];
    if (faltando.length || !evento) return setErros(faltando);
    setErros([]);
    iniciar(async () => {
      let ok = 0;
      for (const a of fila) {
        try {
          const r = teams
            ? await importarPlanilha({ tipo: 'teams', eventoId: evento.id, encontroId: a.encontroId, arquivo: a.arquivo.name, ...entradasTeams(a.linhas!) })
            : await importarPlanilha({ tipo: 'inscritos', eventoId: evento.id, arquivo: a.arquivo.name, ...entradasInscritos(a.linhas!) });
          if (r.ok) ok++;
          const atualizado: Partial<ArquivoImportacao> = r.ok
            ? { status: 'ok', mensagem: `${r.importados} importados · ${r.criados} novas pessoas · ${r.ignorados} ignorados` }
            : { status: 'erro', mensagem: r.erros[0] };
          setArquivos((lista) => lista.map((x) => (x.chave === a.chave ? { ...x, ...atualizado } : x)));
        } catch (e) {
          const mensagem = e instanceof Error ? e.message : 'Não foi possível importar o arquivo.';
          setArquivos((lista) => lista.map((x) => (x.chave === a.chave ? { ...x, status: 'erro', mensagem } : x)));
        }
      }
      const falhas = fila.length - ok;
      if (!ok) return;
      if (falhas) {
        toast(`${plural(ok, 'arquivo importado', 'arquivos importados')}; ${plural(falhas, 'arquivo com erro', 'arquivos com erro')}.`);
        router.refresh();
        return;
      }
      toast(fila.length > 1 ? `${plural(ok, 'arquivo importado', 'arquivos importados')}.` : 'Importação concluída.');
      aoFechar();
      router.push(`/comunidades/${comunidade.id}/eventos/${evento.id}?aba=importacoes`);
    });
  };

  return (
    <Janela tamanho="m" aoFechar={aoFechar} titulo="Importar planilha"
      descricao="CSV, TSV ou XLSX, um ou vários arquivos. Pessoas são identificadas pelo e-mail, sem duplicar. Toda importação pode ser desfeita."
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Fechar</Button>
        <Button onClick={importar} disabled={!evento || pendente}>{pendente ? <LoaderCircle className="animate-spin" /> : <Upload />} {multiplos ? `Importar ${arquivos.filter((a) => a.status === 'pendente').length} arquivos` : 'Importar'}</Button>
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
            {tipoEfetivo === 'teams' && !multiplos ? (
              <Campo largura={6} rotulo="Encontro"
                dica="Colunas reconhecidas: nome, e-mail (ou Participant ID/UPN) e duração (“1h 12m 30s”, “00:45:10” ou minutos). Linhas repetidas da mesma pessoa são somadas.">
                <SeletorEncontro ev={evento} encontros={encontros} valor={arquivos[0]?.encontroId || encontroId}
                  aoMudar={(id) => { setEncontroId(id); if (arquivos[0]) mudarEncontro(arquivos[0].chave, id); }} />
              </Campo>
            ) : tipoEfetivo === 'teams' ? (
              <p className="col-span-2 text-xs text-muted-foreground compacto:col-span-6">
                Cada relatório vai para um encontro. Quando a data aparece no nome do arquivo ou no relatório, o encontro já vem escolhido; confira abaixo.
              </p>
            ) : (
              <p className="col-span-2 text-xs text-muted-foreground compacto:col-span-6">
                Colunas reconhecidas: nome, e-mail, área e status (Inscrito/Selecionado). E-mails já inscritos são ignorados.
              </p>
            )}
            <Campo largura={6} rotulo={tipoEfetivo === 'teams' ? 'Arquivos (um relatório por encontro)' : 'Arquivos'} htmlFor="i-arquivo">
              <div className="rounded-[14px] border-[1.5px] border-dashed border-cinza-200 bg-palido p-5 text-center">
                <input id="i-arquivo" type="file" multiple accept=".csv,.tsv,.txt,.xlsx" className="text-sm" disabled={pendente}
                  onChange={(e) => { void escolherArquivos(e.target.files); e.target.value = ''; }} />
                <div className="mt-1.5 text-xs text-muted-foreground">Você pode selecionar vários arquivos de uma vez.</div>
              </div>
            </Campo>
            {arquivos.length > 0 && (
              <ul className="col-span-2 grid gap-2 compacto:col-span-6">
                {arquivos.map((a) => (
                  <li key={a.chave} className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border px-3.5 py-2.5',
                    a.status === 'ok' ? 'border-verde-100 bg-verde-50/40' : a.status === 'erro' ? 'border-laranja-100 bg-laranja-50/40' : 'border-border')}>
                    <div className="min-w-0">
                      <b className="flex items-center gap-1.5 truncate text-[13px]">
                        {a.status === 'ok' ? <Check className="size-4 flex-none text-verde-400" /> : <FileText className="size-4 flex-none text-muted-foreground" />}
                        <span className="truncate">{a.arquivo.name}</span>
                      </b>
                      {a.mensagem && <span className={cn('block text-xs', a.status === 'erro' ? 'text-laranja-400' : 'text-muted-foreground')}>{a.mensagem}</span>}
                    </div>
                    {a.status !== 'ok' && (
                      <Button size="icon-sm" variant="ghost" aria-label={`Remover ${a.arquivo.name}`} disabled={pendente} onClick={() => remover(a.chave)}><X /></Button>
                    )}
                    {multiplos && tipoEfetivo === 'teams' && a.status !== 'ok' && a.linhas && (
                      <div className="col-span-2">
                        <SeletorEncontro ev={evento} encontros={encontros} valor={a.encontroId} aoMudar={(id) => mudarEncontro(a.chave, id)} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </GradeCampos>
      <CaixaErros erros={erros} />
    </Janela>
  );
}

interface ArquivoImportacao {
  chave: string;
  arquivo: File;
  linhas?: Tabela;
  /** Datas encontradas no nome ou no conteúdo, para sugerir o encontro. */
  datas: string[];
  encontroId: string;
  status: 'pendente' | 'ok' | 'erro';
  mensagem?: string;
}

/** Sugere um encontro para cada arquivo: primeiro pela data encontrada; depois, para um arquivo só, o encontro
    já escolhido; para vários, os próximos encontros realizados sem presença, na ordem. */
function distribuirEncontros(lista: ArquivoImportacao[], ev: Evento | undefined, escolhido: string) {
  if (!ev) return lista;
  const encontros = encontrosOrdenados(ev);
  const usados = new Set(lista.filter((a) => a.status === 'pendente' && a.encontroId).map((a) => a.encontroId));
  const comData = lista.map((a) => {
    if (a.status !== 'pendente' || a.encontroId) return a;
    const m = encontroPorData(encontros, a.datas);
    if (!m || usados.has(m.id)) return a;
    usados.add(m.id);
    return { ...a, encontroId: m.id };
  });
  if (comData.length === 1) return comData.map((a) => ({ ...a, encontroId: a.encontroId || escolhido }));
  const livres = encontros.filter((m) => jaPassou(m) && !temPresenca(ev, m) && !usados.has(m.id));
  return comData.map((a) => (a.status !== 'pendente' || a.encontroId ? a : { ...a, encontroId: livres.shift()?.id ?? '' }));
}

function SeletorEncontro({ ev, encontros, valor, aoMudar }: { ev: Evento; encontros: Encontro[]; valor: string; aoMudar: (id: string) => void }) {
  const serie = ehSerie(ev);
  return (
    <Select value={valor} onValueChange={aoMudar}>
      <SelectTrigger className="w-full"><SelectValue placeholder="Escolha o encontro…" /></SelectTrigger>
      <SelectContent position="popper">
        {encontros.map((m, i) => (
          <SelectItem key={m.id} value={m.id}>
            {serie ? `Encontro ${i + 1} · ` : ''}{formatarDataAno(m.data)} · {m.inicio}–{m.fim}{temPresenca(ev, m) ? ' · já tem presença' : ''}{jaPassou(m) ? '' : ' · futuro'}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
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
