import type { Metadata } from 'next';
import { IBM_Plex_Mono, Manrope } from 'next/font/google';
import { ProvedorConfirmacao } from '@/components/comum/confirmacao';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const manrope = Manrope({ variable: '--fonte-manrope', subsets: ['latin'] });
const plexMono = IBM_Plex_Mono({ variable: '--fonte-plex-mono', subsets: ['latin'], weight: ['400', '500'] });

export const metadata: Metadata = {
  title: 'Community Hub – Infra & Cloud',
  description: 'Eventos, inscritos, presenças e indicadores das comunidades de Infra e Cloud.',
};

export default function LayoutRaiz({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${manrope.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh">
        <TooltipProvider>
          <ProvedorConfirmacao>{children}</ProvedorConfirmacao>
        </TooltipProvider>
        <Toaster position="bottom-center" toastOptions={{ classNames: { toast: '!bg-azul-escuro !text-white !border-none !font-semibold', error: '!bg-laranja-500' } }} />
      </body>
    </html>
  );
}
