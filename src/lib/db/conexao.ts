/* Conexão com o banco. O dialeto é escolhido pela variável BANCO_URL:
   - postgres://… ou postgresql://…  → Postgres (driver pg)
   - qualquer outro valor (caminho de arquivo) → SQLite embutido no Node (node:sqlite, ver sqlite-nativo.ts)
   Padrão: SQLite em ./dados/community-hub.sqlite */
import { CamelCasePlugin, Kysely, PostgresDialect, SqliteDialect } from 'kysely';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { abrirSqlite } from './sqlite-nativo';
import type { EsquemaBanco } from './tabelas';

export type Dialeto = 'sqlite' | 'postgres';

export const urlBanco = () => process.env.BANCO_URL?.trim() || './dados/community-hub.sqlite';
export const dialetoAtual = (): Dialeto => (/^postgres(ql)?:\/\//.test(urlBanco()) ? 'postgres' : 'sqlite');

async function criarDialeto() {
  const url = urlBanco();
  if (dialetoAtual() === 'postgres') {
    const { Pool } = await import('pg');
    return new PostgresDialect({ pool: new Pool({ connectionString: url, max: Number(process.env.BANCO_POOL_MAX ?? 10) }) });
  }
  const caminho = resolve(url.replace(/^(sqlite|file):(\/\/)?/, ''));
  mkdirSync(dirname(caminho), { recursive: true });
  return new SqliteDialect({ database: await abrirSqlite(caminho) });
}

// Mantém uma única conexão entre recarregamentos do servidor de desenvolvimento.
const global_ = globalThis as unknown as { __conexaoBanco?: Promise<Kysely<EsquemaBanco>> };

export function obterConexao() {
  global_.__conexaoBanco ??= criarDialeto().then((dialect) => new Kysely<EsquemaBanco>({ dialect, plugins: [new CamelCasePlugin()] }));
  return global_.__conexaoBanco;
}
