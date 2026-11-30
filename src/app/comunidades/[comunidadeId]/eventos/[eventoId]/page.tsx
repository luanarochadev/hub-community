import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { VisaoDetalhe } from '@/components/detalhe/visao-detalhe';
import { EsqueletoDetalhe } from '@/components/esqueletos/esqueletos';
import { carregarComunidade, carregarConfiguracoes } from '@/lib/db/consultas';

type Props = PageProps<'/comunidades/[comunidadeId]/eventos/[eventoId]'>;

export default function PaginaEvento({ params }: Props) {
  return (
    <Suspense fallback={<EsqueletoDetalhe />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Props['params'] }) {
  await connection();
  const { comunidadeId, eventoId } = await params;
  const [comunidade, configuracoes] = await Promise.all([carregarComunidade(comunidadeId), carregarConfiguracoes()]);
  if (!comunidade || !comunidade.eventos.some((e) => e.id === eventoId)) notFound();
  return <VisaoDetalhe comunidade={comunidade} configuracoes={configuracoes} eventoId={eventoId} />;
}
