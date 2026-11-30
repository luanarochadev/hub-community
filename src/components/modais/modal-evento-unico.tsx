'use client';

/* Cadastro de meetup / onboarding / fórum (encontro único, sem inscrição). */
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { salvarEventoUnico } from '@/acoes/eventos';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { TIPOS } from '@/lib/dominio/constantes';
import { validarEventoUnico } from '@/lib/dominio/regras';
import type { Configuracoes, Evento, TipoEvento } from '@/lib/dominio/tipos';

export function ModalEventoUnico({
  tipo, evento, comunidadeId, configuracoes, aoFechar,
}: { tipo: TipoEvento; evento?: Evento; comunidadeId: string; configuracoes: Configuracoes; aoFechar: () => void }) {
  const T = TIPOS[tipo], ehNovo = !evento, meetup = tipo === 'meetup';
  const m = evento?.encontros[0];
  const [d, setD] = useState({
    nome: evento?.nome ?? '', tema: evento?.tema ?? '', data: m?.data ?? '', inicio: m?.inicio ?? '19:00', fim: m?.fim ?? '20:00',
    facilitador: evento?.facilitador ?? '', totalManual: evento?.totalManual == null ? '' : String(evento.totalManual), cancelado: !!evento?.cancelado,
  });
  const [erros, setErros] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();
  const campo = (k: Exclude<keyof typeof d, 'cancelado'>) => ({
    value: d[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value }),
  });

  const salvar = () => {
    const locais = validarEventoUnico(d);
    if (locais.length) return setErros(locais);
    iniciar(async () => {
      const r = await salvarEventoUnico({ ...d, id: evento?.id, comunidadeId, tipo });
      if (!r.ok) return setErros(r.erros);
      toast(r.mensagem);
      aoFechar();
    });
  };

  return (
    <Janela tamanho="m" aoFechar={aoFechar}
      titulo={ehNovo ? T.novo.replace('+ ', '') : `Editar ${T.rotulo.toLowerCase()}`}
      descricao={`Sem inscrição: os participantes vêm do relatório do Teams (regra de ${configuracoes.percentualPresenca}%) ou do total informado.`}
      rodape={<>
        <span className="text-[12.5px] text-muted-foreground">Um único encontro é criado e mantido automaticamente com esta data e horário.</span>
        <AcoesRodape>
          <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
          <Button onClick={salvar} disabled={pendente}>{ehNovo ? `Criar ${T.rotulo.toLowerCase()}` : 'Salvar'}</Button>
        </AcoesRodape>
      </>}>
      <GradeCampos>
        <Campo largura={6} rotulo={meetup ? 'Nome ou tema' : 'Nome'} obrigatorio htmlFor="s-nome">
          <Input id="s-nome" data-foco-inicial {...campo('nome')} />
        </Campo>
        <Campo largura={6} rotulo={meetup ? 'Tema / pauta' : 'Pauta resumida'} htmlFor="s-tema">
          <Textarea id="s-tema" {...campo('tema')} />
        </Campo>
        <Campo rotulo="Data" obrigatorio htmlFor="s-data"><Input id="s-data" type="date" {...campo('data')} /></Campo>
        <Campo rotulo="Início" htmlFor="s-ini"><Input id="s-ini" type="time" {...campo('inicio')} /></Campo>
        <Campo rotulo="Término" htmlFor="s-fim"><Input id="s-fim" type="time" {...campo('fim')} /></Campo>
        <Campo largura={3} rotulo={meetup ? 'Palestrante(s)' : 'Responsável(is)'} htmlFor="s-resp"><Input id="s-resp" {...campo('facilitador')} /></Campo>
        <Campo largura={3} rotulo="Total de participantes (manual)" htmlFor="s-tot" dica="Usado só enquanto não houver relatório do Teams importado.">
          <Input id="s-tot" type="number" min={0} {...campo('totalManual')} />
        </Campo>
        {!ehNovo && (
          <label className="col-span-2 flex items-center gap-2.5 compacto:col-span-6">
            <Checkbox checked={d.cancelado} onCheckedChange={(v) => setD({ ...d, cancelado: v === true })} />
            <span><b>Evento cancelado</b><br /><span className="text-xs text-muted-foreground">Sai de todos os indicadores da comunidade.</span></span>
          </label>
        )}
      </GradeCampos>
      <CaixaErros erros={erros} />
    </Janela>
  );
}
