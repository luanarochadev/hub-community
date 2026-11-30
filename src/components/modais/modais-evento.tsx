'use client';

/* Ponto único que abre os modais ligados a eventos (usado na lista e no detalhe). */
import type { Comunidade, Configuracoes, Evento, ResumoComunidade, TipoEvento, TipoImportacao } from '@/lib/dominio/tipos';
import { ModalEncontro } from './modal-encontro';
import { ModalEventoSerie } from './modal-evento-serie';
import { ModalEventoUnico } from './modal-evento-unico';
import { ModalImportacao } from './modal-importacao';
import { ModalInscrito } from './modal-inscrito';
import { ModalPresencaPessoa, ModalPresencasEncontro } from './modais-presenca';

export type ModalEventoAberto =
  | { tipo: 'serie'; tipoEvento: TipoEvento; evento?: Evento }
  | { tipo: 'unico'; tipoEvento: TipoEvento; evento?: Evento }
  | { tipo: 'importacao'; eventoId?: string; tipoImportacao?: TipoImportacao; encontroId?: string }
  | { tipo: 'presencaPessoa'; eventoId: string; pessoaId: string }
  | { tipo: 'presencasEncontro'; eventoId: string; encontroId: string }
  | { tipo: 'encontro'; eventoId: string; encontroId?: string }
  | { tipo: 'inscrito'; eventoId: string };

export function ModaisEvento({
  modal, fechar, comunidade, configuracoes, comunidades,
}: {
  modal: ModalEventoAberto | null;
  fechar: () => void;
  comunidade: Comunidade;
  configuracoes: Configuracoes;
  comunidades?: ResumoComunidade[];
}) {
  if (!modal) return null;
  const evento = 'eventoId' in modal && modal.eventoId ? comunidade.eventos.find((e) => e.id === modal.eventoId) : undefined;
  switch (modal.tipo) {
    case 'serie':
      return <ModalEventoSerie tipo={modal.tipoEvento} evento={modal.evento} comunidade={comunidade} comunidades={comunidades} aoFechar={fechar} />;
    case 'unico':
      return <ModalEventoUnico tipo={modal.tipoEvento} evento={modal.evento} comunidadeId={comunidade.id} configuracoes={configuracoes} aoFechar={fechar} />;
    case 'importacao':
      return <ModalImportacao comunidade={comunidade} inicial={modal} aoFechar={fechar} />;
    case 'presencaPessoa':
      return evento ? <ModalPresencaPessoa evento={evento} pessoa={comunidade.pessoas[modal.pessoaId]} configuracoes={configuracoes} aoFechar={fechar} /> : null;
    case 'presencasEncontro':
      return evento ? <ModalPresencasEncontro evento={evento} encontroId={modal.encontroId} pessoas={comunidade.pessoas} configuracoes={configuracoes} aoFechar={fechar} /> : null;
    case 'encontro':
      return evento ? <ModalEncontro evento={evento} encontroId={modal.encontroId} aoFechar={fechar} /> : null;
    case 'inscrito':
      return evento ? <ModalInscrito evento={evento} pessoas={comunidade.pessoas} aoFechar={fechar} /> : null;
  }
}
