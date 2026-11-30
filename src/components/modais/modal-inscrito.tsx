'use client';

import { useState, useTransition } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { adicionarInscrito } from '@/acoes/participantes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CaixaErros, Campo, GradeCampos } from '@/components/comum/campo';
import { AcoesRodape, Janela } from '@/components/comum/janela';
import { inscricaoDe } from '@/lib/dominio/regras';
import type { Evento, Pessoa, StatusInscricao } from '@/lib/dominio/tipos';
import { emailValido, normalizarEmail } from '@/lib/dominio/utilidades';

export function ModalInscrito({ evento, pessoas, aoFechar }: { evento: Evento; pessoas: Record<string, Pessoa>; aoFechar: () => void }) {
  const [d, setD] = useState({ email: '', nome: '', area: '', status: 'Inscrito' as StatusInscricao });
  const [erros, setErros] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();
  const email = normalizarEmail(d.email);
  const encontrada = emailValido(email) ? Object.values(pessoas).find((p) => p.email === email) : undefined;
  const jaInscrita = !!encontrada && !!inscricaoDe(evento, encontrada.id);

  const salvar = () => iniciar(async () => {
    const r = await adicionarInscrito(evento.id, d);
    if (!r.ok) return setErros(r.erros);
    toast(r.mensagem);
    aoFechar();
  });

  return (
    <Janela titulo="Adicionar inscrito" descricao="Busque pelo e-mail. Se a pessoa já existir na comunidade, o cadastro é reaproveitado." aoFechar={aoFechar}
      rodape={<AcoesRodape>
        <Button variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button onClick={salvar} disabled={pendente || jaInscrita}>Adicionar</Button>
      </AcoesRodape>}>
      <GradeCampos>
        <Campo largura={6} rotulo="E-mail" obrigatorio htmlFor="n-email">
          <Input id="n-email" type="email" autoComplete="off" data-foco-inicial value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} />
        </Campo>
        {encontrada ? (
          <div className="col-span-2 flex flex-col gap-2 compacto:col-span-6">
            <div className="flex items-center gap-3 rounded-xl bg-[#e3f6e1] p-3">
              <Check className="size-4" />
              <div>
                <b>{encontrada.nome}</b>
                <div className="text-[12.5px] text-muted-foreground">{encontrada.email} · {encontrada.area || 'sem área'} — cadastro existente será reaproveitado</div>
              </div>
            </div>
            {jaInscrita && <div className="rounded-xl bg-laranja-50 px-3.5 py-2.5 text-[13px] text-laranja-500">Esta pessoa já está inscrita neste evento.</div>}
          </div>
        ) : (
          <>
            <Campo largura={3} rotulo="Nome" htmlFor="n-nome"><Input id="n-nome" value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} /></Campo>
            <Campo largura={3} rotulo="Área" htmlFor="n-area"><Input id="n-area" value={d.area} onChange={(e) => setD({ ...d, area: e.target.value })} /></Campo>
          </>
        )}
        {evento.tipo === 'jornada' && (
          <Campo largura={3} rotulo="Status">
            <Select value={d.status} onValueChange={(v) => setD({ ...d, status: v as StatusInscricao })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Inscrito">Inscrito</SelectItem><SelectItem value="Selecionado">Selecionado</SelectItem></SelectContent>
            </Select>
          </Campo>
        )}
      </GradeCampos>
      <CaixaErros erros={erros} />
    </Janela>
  );
}
