'use client';

/* Menu lateral (Sidebar do shadcn):
   - desktop (≥960px): flutuante, recolhe para só ícones (botão, borda da barra ou Ctrl/⌘+B)
   - mobile: vira gaveta lateral, aberta pelo botão da barra superior
   O estado aberto/fechado fica salvo no cookie "sidebar_state". */
import Link from 'next/link';
import { Award, ChartLine, Heart, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar,
} from '@/components/ui/sidebar';
import type { Configuracoes, ResumoComunidade } from '@/lib/dominio/tipos';
import { AcoesBarraLateral, NovaComunidade } from './acoes-barra-lateral';
import { classeContador, classeItemMenu, classeRotuloGrupo as classeRotulo } from './estilos-menu';

export function BarraLateral({ comunidades, ativaId, configuracoes }: { comunidades: ResumoComunidade[]; ativaId: string; configuracoes: Configuracoes }) {
  const { isMobile, setOpenMobile } = useSidebar();
  // No mobile, fecha a gaveta ao clicar em qualquer link do menu. (Não dá para fechar "depois" da
  // navegação: o Next mantém a rota anterior montada em segundo plano, com os efeitos pausados.)
  const fecharAoNavegar = (e: React.MouseEvent) => {
    if (isMobile && (e.target as HTMLElement).closest('a[href]')) setOpenMobile(false);
  };

  return (
    <Sidebar variant="floating" collapsible="icon" aria-label="Menu principal">
      <SidebarHeader className="px-3 pt-5 pb-0" onClickCapture={fecharAoNavegar}>
        <Link href={`/comunidades/${ativaId}`} className="flex items-center gap-3 overflow-hidden px-1.5 group-data-[collapsible=icon]:px-0.5">
          <span aria-hidden className="chanfro-p grid size-10 flex-none place-items-center bg-azul font-extrabold tracking-[0.02em]">CH</span>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <strong className="block truncate text-[15px]">Community Hub</strong>
            <small className="block text-xs leading-snug text-aco">Infra &amp; Cloud · Capacidades Tech</small>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-2.5 px-1 pt-3" onClickCapture={fecharAoNavegar}>
        <SidebarGroup>
          <SidebarGroupLabel className={classeRotulo}>Comunidades</SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            {comunidades.map((c) => (
              <SidebarMenuItem key={c.id}>
                <SidebarMenuButton asChild isActive={c.id === ativaId} tooltip={`${c.nome} · ${c.totalEventos} eventos`} className={classeItemMenu}>
                  <Link href={`/comunidades/${c.id}`}>
                    <span className="size-2.5 flex-none rounded-[3px]" style={{ background: c.cor }} />
                    <span>{c.nome}</span>
                  </Link>
                </SidebarMenuButton>
                <SidebarMenuBadge className={classeContador}>{c.totalEventos}</SidebarMenuBadge>
              </SidebarMenuItem>
            ))}
            <NovaComunidade />
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className={classeRotulo}>Módulos</SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive tooltip="Eventos" className={classeItemMenu}>
                <Link href={`/comunidades/${ativaId}`}><Layers /><span>Eventos</span></Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {([[Award, 'Certificações'], [Heart, 'Engajamento'], [ChartLine, 'Relatórios']] as const).map(([Icone, nome]) => (
              <SidebarMenuItem key={nome}>
                <SidebarMenuButton aria-disabled tooltip={`${nome} · em breve`} className={cn(classeItemMenu, 'cursor-default font-medium text-aco opacity-100! hover:bg-transparent hover:text-aco')}>
                  <Icone /><span>{nome}</span>
                </SidebarMenuButton>
                <SidebarMenuBadge className={cn(classeContador, 'border border-aco/50 bg-transparent text-aco')}>em breve</SidebarMenuBadge>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-3 pb-4">
        <AcoesBarraLateral configuracoes={configuracoes} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
