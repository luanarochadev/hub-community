'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { salvarConfiguracoes } from '@/acoes/sistema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import type { Configuracoes } from '@/lib/dominio/tipos';

export function ModalConfiguracoes({ configuracoes, aoFechar }: { configuracoes: Configuracoes; aoFechar: () => void }) {
  const [d, setD] = useState(configuracoes);
  const [erros, setErros] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();
  const campo = (k: keyof Configuracoes) => ({ value: d[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: +e.target.value }) });

  const salvar = () => iniciar(async () => {
    const r = await salvarConfiguracoes(d);
    if (!r.ok) return setErros(r.erros);
    toast(r.mensagem);
    aoFechar();
  });

  return (
    <Janela titulo="Regras e percentuais" descricao="Valem para todas as comunidades." aoFechar={aoFechar}
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button onClick={salvar} disabled={pendente}>Salvar</Button>
      </AcoesRodape>}>
      <GradeCampos>
        <Campo largura={6} rotulo="Presença no encontro (% mínimo da duração)" htmlFor="g-p" dica="P = presença · ½ = parcial (não conta) · · = falta">
          <Input id="g-p" type="number" min={1} max={100} data-foco-inicial {...campo('percentualPresenca')} />
        </Campo>
        <Campo largura={6} rotulo="Aprovação no evento (% mínimo de frequência)" htmlFor="g-a">
          <Input id="g-a" type="number" min={1} max={100} {...campo('percentualAprovacao')} />
        </Campo>
        <Campo largura={6} rotulo="Faltas recorrentes (faltas seguidas)" htmlFor="g-r">
          <Input id="g-r" type="number" min={2} max={20} {...campo('faltasRecorrentes')} />
        </Campo>
      </GradeCampos>
      <CaixaErros erros={erros} />
    </Janela>
  );
}
