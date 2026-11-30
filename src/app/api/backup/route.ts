import { connection } from 'next/server';
import { carregarBancoCompleto } from '@/lib/db/consultas';
import { hojeISO } from '@/lib/dominio/utilidades';

/** Exporta o banco completo em JSON (pode ser restaurado depois). */
export async function GET() {
  await connection();
  const banco = await carregarBancoCompleto();
  return new Response(JSON.stringify(banco, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="community-hub-backup-${hojeISO()}.json"`,
    },
  });
}
