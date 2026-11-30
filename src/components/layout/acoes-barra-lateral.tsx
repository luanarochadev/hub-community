'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Plus, RefreshCw, Settings, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { criarComunidade, recarregarDemonstracao, restaurarBackup } from '@/acoes/sistema';
import { useConfirmar } from '@/components/comum/confirmacao';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { ModalComunidade } from '@/components/modais/modal-comunidade';
import { ModalConfiguracoes } from '@/components/modais/modal-configuracoes';
import type { Configuracoes } from '@/lib/dominio/tipos';
import { classeItemSecundario } from './estilos-menu';

export function NovaComunidade() {
  const [aberta, setAberta] = useState(false);
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton tooltip="Nova comunidade" className={classeItemSecundario} onClick={() => setAberta(true)}>
        <Plus /><span>Nova comunidade</span>
      </SidebarMenuButton>
      {aberta && (
        <ModalComunidade aoFechar={() => setAberta(false)} aoSalvar={async (nome) => {
          const r = await criarComunidade(nome);
          if (r.ok) {
            setAberta(false);
            if (isMobile) setOpenMobile(false);
            router.push(`/comunidades/${r.id}`);
          }
          return r;
        }} />
      )}
    </SidebarMenuItem>
  );
}

export function AcoesBarraLateral({ configuracoes }: { configuracoes: Configuracoes }) {
  const [regrasAbertas, setRegrasAbertas] = useState(false);
  const [pendente, iniciar] = useTransition();
  const arquivo = useRef<HTMLInputElement>(null);
  const confirmar = useConfirmar();
  const router = useRouter();

  const aoEscolherBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const conteudo = await f.text();
    if (!(await confirmar({ mensagem: 'Restaurar este backup substitui todos os dados atuais. Continuar?', rotulo: 'Restaurar', perigo: false }))) return;
    iniciar(async () => {
      const r = await restaurarBackup(conteudo);
      if (r.ok) { toast(r.mensagem); router.push('/'); } else toast.error(r.erros[0]);
    });
  };

  const recarregar = async () => {
    if (!(await confirmar({
      mensagem: 'Isso substitui todos os dados atuais pelos dados fictícios de demonstração. Exporte um backup antes, se quiser guardar o que existe.',
      rotulo: 'Recarregar demonstração',
    }))) return;
    iniciar(async () => {
      const r = await recarregarDemonstracao();
      if (r.ok) { toast(r.mensagem); router.push('/'); }
    });
  };

  return (
    <SidebarMenu className="gap-0.5 border-t border-sidebar-border pt-3">
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Regras e percentuais" className={classeItemSecundario} onClick={() => setRegrasAbertas(true)}>
          <Settings /><span>Regras e percentuais</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip="Exportar backup (JSON)" className={classeItemSecundario}>
          <a href="/api/backup" download><Download /><span>Exportar backup (JSON)</span></a>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Restaurar backup" className={classeItemSecundario} disabled={pendente} onClick={() => arquivo.current?.click()}>
          <Upload /><span>Restaurar backup</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Recarregar dados de demonstração" className={classeItemSecundario} disabled={pendente} onClick={recarregar}>
          <RefreshCw className={cn(pendente && 'animate-spin')} /><span>Recarregar dados de demonstração</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <input ref={arquivo} type="file" accept=".json,application/json" className="sr-only" aria-hidden tabIndex={-1} onChange={aoEscolherBackup} />
      {regrasAbertas && <ModalConfiguracoes configuracoes={configuracoes} aoFechar={() => setRegrasAbertas(false)} />}
    </SidebarMenu>
  );
}
