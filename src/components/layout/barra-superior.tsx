'use client';

import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';

/** Topo da área de conteúdo: botão de abrir/fechar o menu (e a marca, no mobile). */
export function BarraSuperior() {
  const { state, isMobile, openMobile } = useSidebar();
  const aberto = isMobile ? openMobile : state === 'expanded';
  return (
    <div className="sticky top-0 z-20 flex h-14 items-center gap-2.5 bg-background/85 px-4 backdrop-blur compacto:static compacto:bg-transparent compacto:px-8 compacto:backdrop-blur-none">
      <SidebarTrigger variant="outline" size="icon" aria-expanded={aberto} title={`${aberto ? 'Fechar' : 'Abrir'} menu (Ctrl/⌘ + B)`} />
      <span className="flex items-center gap-2 compacto:hidden">
        <span aria-hidden className="chanfro-p grid size-8 place-items-center bg-azul-escuro text-xs font-extrabold text-white">CH</span>
        <strong className="text-[15px]">Community Hub</strong>
      </span>
    </div>
  );
}
