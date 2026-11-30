import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { EsqueletoAplicacao } from '@/components/esqueletos/esqueletos';
import { BarraLateral } from '@/components/layout/barra-lateral';
import { BarraSuperior } from '@/components/layout/barra-superior';
import { carregarConfiguracoes, listarComunidades } from '@/lib/db/consultas';

type Props = LayoutProps<'/comunidades/[comunidadeId]'>;

export default function LayoutComunidade({ children, params }: Props) {
  return (
    <Suspense fallback={<EsqueletoAplicacao />}>
      <Casca params={params}>{children}</Casca>
    </Suspense>
  );
}

async function Casca({ params, children }: { params: Props['params']; children: React.ReactNode }) {
  await connection();
  const [{ comunidadeId }, comunidades, configuracoes, cookieStore] = await Promise.all([params, listarComunidades(), carregarConfiguracoes(), cookies()]);
  // O Sidebar do shadcn salva o estado aberto/fechado neste cookie.
  const menuAberto = cookieStore.get('sidebar_state')?.value !== 'false';
  return (
    <SidebarProvider defaultOpen={menuAberto}>
      <BarraLateral comunidades={comunidades} ativaId={comunidadeId} configuracoes={configuracoes} />
      <SidebarInset className="min-w-0 bg-background">
        <BarraSuperior />
        <div className="w-full max-w-[1480px] px-4 pb-16 compacto:px-8 compacto:pb-[72px]">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
