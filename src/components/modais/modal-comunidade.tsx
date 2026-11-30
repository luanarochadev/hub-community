'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CaixaErros, Campo } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import type { Resultado } from '@/lib/dominio/tipos';

export function ModalComunidade({ aoFechar, aoSalvar }: { aoFechar: () => void; aoSalvar: (nome: string) => Promise<Resultado> }) {
  const [nome, setNome] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();
  const salvar = () => iniciar(async () => { const r = await aoSalvar(nome); if (!r.ok) setErros(r.erros); });

  return (
    <Janela titulo="Nova comunidade" aoFechar={aoFechar}
      descricao="Cada comunidade tem seus próprios eventos, pessoas, presenças, importações e indicadores."
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button onClick={salvar} disabled={pendente}>Criar</Button>
      </AcoesRodape>}>
      <form onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        <Campo rotulo="Nome da comunidade" htmlFor="c-nome">
          <Input id="c-nome" data-foco-inicial value={nome} onChange={(e) => setNome(e.target.value)} />
        </Campo>
      </form>
      <CaixaErros erros={erros} />
    </Janela>
  );
}
