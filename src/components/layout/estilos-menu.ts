import { cn } from '@/lib/utils';

/** Itens do menu lateral no padrão do design (altura 42px, ativo em azul; quadrado de 40px quando recolhido). */
export const classeItemMenu = cn(
  'h-[42px] gap-2.5 rounded-xl px-2.5 font-semibold text-white',
  'hover:bg-sidebar-accent hover:text-white data-active:bg-sidebar-primary data-active:font-semibold data-active:text-white',
  'group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!',
  // Recolhido: só o ícone (o rótulo é sempre o último <span>; o nome aparece no tooltip).
  'group-data-[collapsible=icon]:[&>span:last-child]:hidden',
);
export const classeItemSecundario = cn(classeItemMenu, 'h-9 text-[13px] font-medium text-[#e8e8e2]');
export const classeContador = 'top-1/2! right-2 h-auto -translate-y-1/2 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white';
export const classeRotuloGrupo = 'h-auto px-2.5 pb-2 text-[11px] font-bold tracking-[0.08em] text-aco uppercase';
