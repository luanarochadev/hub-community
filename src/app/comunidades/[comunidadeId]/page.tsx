import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { VisaoEventos } from '@/components/eventos/visao-eventos';
import { EsqueletoEventos } from '@/components/esqueletos/esqueletos';
import { carregarComunidade, carregarConfiguracoes, listarComunidades } from '@/lib/db/consultas';

export default function PaginaComunidade({ params }: PageProps<'/comunidades/[comunidadeId]'>) {
  return (
    <Suspense fallback={<EsqueletoEventos />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: PageProps<'/comunidades/[comunidadeId]'>['params'] }) {
  await connection();
  const { comunidadeId } = await params;
  const [comunidade, configuracoes, comunidades] = await Promise.all([carregarComunidade(comunidadeId), carregarConfiguracoes(), listarComunidades()]);
  if (!comunidade) notFound();
  return <VisaoEventos comunidade={comunidade} configuracoes={configuracoes} comunidades={comunidades} />;
}
