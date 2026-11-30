'use client';

import { useTransition } from 'react';
import { FileText, Undo2, Upload, Users } from 'lucide-react';
import { toast } from 'sonner';
import { desfazerImportacao } from '@/acoes/importacoes';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirmar } from '@/components/comum/confirmacao';
import { Vazio } from '@/components/comum/visuais';
import type { Evento, Importacao } from '@/lib/dominio/tipos';
import { formatarData, formatarDataHora } from '@/lib/dominio/utilidades';

export function AbaImportacoes({ ev, importacoes, abrirImportacao }: { ev: Evento; importacoes: Importacao[]; abrirImportacao: () => void }) {
  const confirmar = useConfirmar();
  const [pendente, iniciar] = useTransition();
  const lista = [...importacoes].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

  if (!lista.length)
    return (
      <Vazio titulo="Nenhuma importação ainda">
        <p>As listas de inscritos e os relatórios do Teams importados aparecem aqui, com opção de desfazer.</p>
        <Button onClick={abrirImportacao}><Upload /> Importar planilha</Button>
      </Vazio>
    );

  const desfazer = async (i: Importacao) => {
    if (!(await confirmar({
      mensagem: <>Desfazer a importação <b>{i.arquivo}</b>? Somente o que ela alterou será revertido; mudanças feitas depois nos mesmos registros são preservadas.</>,
      rotulo: 'Desfazer', perigo: false,
    }))) return;
    iniciar(async () => {
      const r = await desfazerImportacao(i.id);
      if (r.ok) toast(r.mensagem); else toast.error(r.erros[0]);
    });
  };

  return (
    <div className="grid gap-2.5">
      {lista.map((i) => {
        const m = ev.encontros.find((e) => e.id === i.encontroId);
        return (
          <article key={i.id} className={cn('grid grid-cols-[44px_minmax(0,1fr)] items-center gap-4 rounded-cartao bg-card px-4 py-3.5 shadow-suave compacto:grid-cols-[44px_minmax(200px,1fr)_repeat(3,90px)_auto]', i.desfeita && 'opacity-60')}>
            <span className="grid size-11 place-items-center rounded-xl bg-ceramica text-azul [&_svg]:size-4">{i.tipo === 'inscritos' ? <Users /> : <FileText />}</span>
            <div className="min-w-0">
              <b className="block truncate">{i.arquivo}</b>
              <span className="text-[12.5px] text-muted-foreground">
                {formatarDataHora(i.criadoEm)} · {i.tipo === 'inscritos' ? 'Lista de inscritos' : 'Presença Teams'}
                {m ? ` · encontro de ${formatarData(m.data)}` : i.encontroId ? ' · encontro removido' : ''}
              </span>
            </div>
            <Numero valor={i.importados} rotulo="importados" />
            <Numero valor={i.criados} rotulo="novas pessoas" />
            <Numero valor={i.ignorados} rotulo="ignorados" />
            <div>
              {i.desfeita && i.desfeitaEm
                ? <Badge variant="neutro">Desfeita em {formatarDataHora(i.desfeitaEm)}</Badge>
                : <Button size="sm" variant="outline" disabled={pendente} onClick={() => desfazer(i)}><Undo2 /> Desfazer</Button>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

const Numero = ({ valor, rotulo }: { valor: number; rotulo: string }) => (
  <div><b className="block text-xl leading-tight font-extrabold">{valor}</b><span className="text-xs text-muted-foreground">{rotulo}</span></div>
);
