'use client';

/* Janela modal padrão do projeto (sobre o Dialog do shadcn).
   Uso: renderize condicionalmente e passe aoFechar. */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const LARGURAS = { p: 'sm:max-w-[560px]', m: 'sm:max-w-[760px]', g: 'sm:max-w-[1160px]' } as const;

export function Janela({
  titulo, descricao, tamanho = 'p', aoFechar, children, rodape,
}: {
  titulo: ReactNode;
  descricao?: ReactNode;
  tamanho?: keyof typeof LARGURAS;
  aoFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(aberta) => !aberta && aoFechar()}>
      <DialogContent className={cn('flex flex-col', LARGURAS[tamanho])} onOpenAutoFocus={(e) => {
        // Foca o primeiro campo marcado com data-foco-inicial (ou deixa o padrão do Radix).
        const alvo = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[data-foco-inicial]');
        if (alvo) { e.preventDefault(); alvo.focus(); }
      }}>
        <DialogHeader className="gap-0.5 px-6 pt-[22px] pb-3.5 pr-16">
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription className={cn('text-[13px]', !descricao && 'sr-only')}>{descricao ?? titulo}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 px-6 pt-1 pb-5">{children}</div>
        {rodape && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-painel border-t bg-palido px-6 py-3.5">{rodape}</div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Grupo de ações alinhado à direita no rodapé. */
export const AcoesRodape = ({ children }: { children: ReactNode }) => <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>;
