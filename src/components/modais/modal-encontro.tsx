'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { salvarEncontro } from '@/acoes/encontros';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { encontrosOrdenados } from '@/lib/dominio/regras';
import type { Evento } from '@/lib/dominio/tipos';
import { somarDias } from '@/lib/dominio/utilidades';

export function ModalEncontro({ evento, encontroId, aoFechar }: { evento: Evento; encontroId?: string; aoFechar: () => void }) {
  const [d, setD] = useState(() => {
    const atual = evento.encontros.find((e) => e.id === encontroId);
    if (atual) return { data: atual.data, inicio: atual.inicio, fim: atual.fim };
    const ms = encontrosOrdenados(evento);
    const data = ms.length ? somarDias(ms[ms.length - 1].data, 7) : evento.dataInicio;
    return { data: evento.dataFim && data > evento.dataFim ? evento.dataFim : data, inicio: evento.inicioPadrao, fim: evento.fimPadrao };
  });
  const [erros, setErros] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();

  const salvar = () => iniciar(async () => {
    const r = await salvarEncontro(evento.id, encontroId ?? null, d);
    if (!r.ok) return setErros(r.erros);
    toast(r.mensagem);
    aoFechar();
  });

  return (
    <Janela titulo={encontroId ? 'Editar encontro' : 'Novo encontro'} descricao="O encontro precisa estar dentro do período do evento." aoFechar={aoFechar}
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button onClick={salvar} disabled={pendente}>Salvar</Button>
      </AcoesRodape>}>
      <GradeCampos>
        <Campo rotulo="Data" htmlFor="e-d"><Input id="e-d" type="date" data-foco-inicial value={d.data} onChange={(e) => setD({ ...d, data: e.target.value })} /></Campo>
        <Campo rotulo="Início" htmlFor="e-s"><Input id="e-s" type="time" value={d.inicio} onChange={(e) => setD({ ...d, inicio: e.target.value })} /></Campo>
        <Campo rotulo="Término" htmlFor="e-e"><Input id="e-e" type="time" value={d.fim} onChange={(e) => setD({ ...d, fim: e.target.value })} /></Campo>
      </GradeCampos>
      <CaixaErros erros={erros} />
    </Janela>
  );
}
