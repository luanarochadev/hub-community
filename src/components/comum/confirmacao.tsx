'use client';

/* Diálogo de confirmação baseado em Promise:
   const confirmar = useConfirmar();
   if (!(await confirmar({ mensagem: <>Excluir <b>X</b>?</>, rotulo: 'Excluir' }))) return; */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface OpcoesConfirmacao {
  mensagem: ReactNode;
  titulo?: string;
  rotulo?: string;
  /** Ação destrutiva (botão laranja). Padrão: true. */
  perigo?: boolean;
}

const ContextoConfirmacao = createContext<((o: OpcoesConfirmacao) => Promise<boolean>) | null>(null);

export function ProvedorConfirmacao({ children }: { children: ReactNode }) {
  const [opcoes, setOpcoes] = useState<OpcoesConfirmacao | null>(null);
  const resolver = useRef<(v: boolean) => void>(null);

  const confirmar = useCallback((o: OpcoesConfirmacao) => {
    setOpcoes(o);
    return new Promise<boolean>((res) => { resolver.current = res; });
  }, []);

  const responder = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpcoes(null);
  };

  return (
    <ContextoConfirmacao.Provider value={confirmar}>
      {children}
      <AlertDialog open={!!opcoes} onOpenChange={(aberto) => !aberto && responder(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{opcoes?.titulo ?? 'Confirmar ação'}</AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-foreground">{opcoes?.mensagem}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => responder(false)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant={opcoes?.perigo === false ? 'default' : 'destructive'} onClick={() => responder(true)}>
              {opcoes?.rotulo ?? 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ContextoConfirmacao.Provider>
  );
}

export function useConfirmar() {
  const ctx = useContext(ContextoConfirmacao);
  if (!ctx) throw new Error('useConfirmar precisa estar dentro de <ProvedorConfirmacao>.');
  return ctx;
}
