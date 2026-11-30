/* CLI do banco:
   npm run db:migrar        → aplica as migrações pendentes
   npm run db:demonstracao  → substitui todos os dados pelos dados de demonstração */
import { dialetoAtual, obterConexao, urlBanco } from '../src/lib/db/conexao';
import { gerarDemonstracao } from '../src/lib/db/demonstracao';
import { gravarBancoCompleto } from '../src/lib/db/gravacao';
import { migrar } from '../src/lib/db/migracoes';

async function principal() {
  const comando = process.argv[2];
  const db = await obterConexao();
  console.log(`Banco: ${dialetoAtual()} (${dialetoAtual() === 'sqlite' ? urlBanco() : 'BANCO_URL'})`);
  const aplicadas = await migrar(db as never);
  console.log(aplicadas.length ? `Migrações aplicadas: ${aplicadas.map((m: { migrationName: string }) => m.migrationName).join(', ')}` : 'Esquema já está atualizado.');
  if (comando === 'demonstracao') {
    await gravarBancoCompleto(db, gerarDemonstracao());
    console.log('Dados de demonstração gravados.');
  }
  await db.destroy();
}

principal().catch((e) => {
  console.error(e);
  process.exit(1);
});
