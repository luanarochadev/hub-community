/* Campos de formulário: grade de 6 colunas (2 no mobile) com rótulo e dica. */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

export const GradeCampos = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('grid grid-cols-2 gap-x-3.5 gap-y-3 compacto:grid-cols-6', className)}>{children}</div>
);

const LARGURA = {
  1: 'compacto:col-span-1', 2: 'compacto:col-span-2', 3: 'compacto:col-span-3', 6: 'compacto:col-span-6',
} as const;

export function Campo({
  rotulo, htmlFor, obrigatorio, dica, largura = 2, className, children,
}: {
  rotulo?: ReactNode;
  htmlFor?: string;
  obrigatorio?: boolean;
  dica?: ReactNode;
  largura?: keyof typeof LARGURA;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('col-span-2 flex flex-col gap-[5px]', LARGURA[largura], className)}>
      {rotulo && (
        <Label htmlFor={htmlFor} className="text-[12.5px] font-bold">
          {rotulo} {obrigatorio && <span className="text-laranja-400">*</span>}
        </Label>
      )}
      {children}
      {dica && <span className="text-xs text-muted-foreground">{dica}</span>}
    </div>
  );
}

export function CaixaErros({ erros }: { erros: string[] }) {
  if (!erros.length) return null;
  return (
    <div role="alert" className="rounded-xl bg-laranja-50 px-3.5 py-2.5 text-[13px] text-laranja-500">
      <b>Revise antes de salvar:</b>
      <ul className="mt-1 list-disc pl-[18px]">
        {erros.map((e) => <li key={e}>{e}</li>)}
      </ul>
    </div>
  );
}
