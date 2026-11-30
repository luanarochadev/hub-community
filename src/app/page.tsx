import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { listarComunidades } from '@/lib/db/consultas';
import { EsqueletoAplicacao } from '@/components/esqueletos/esqueletos';

/** A raiz leva para a primeira comunidade. */
export default function PaginaInicial() {
  return (
    <Suspense fallback={<EsqueletoAplicacao />}>
      <Redirecionar />
    </Suspense>
  );
}

async function Redirecionar() {
  await connection();
  const comunidades = await listarComunidades();
  if (comunidades[0]) redirect(`/comunidades/${comunidades[0].id}`);
  return <p className="p-8">Nenhuma comunidade cadastrada.</p>;
}
