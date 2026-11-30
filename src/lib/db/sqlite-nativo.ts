/* SQLite embutido no Node (`node:sqlite`, Node ≥ 22.13) adaptado à interface que o Kysely espera.
   Substitui o better-sqlite3: não há módulo nativo para compilar, então funciona igual em
   Windows, macOS e Linux sem Visual Studio/Xcode. */
import type { SqliteDatabase, SqliteStatement } from 'kysely';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

/** Carrega o módulo sem o aviso "SQLite is an experimental feature" a cada inicialização. */
async function importarSqlite() {
  const emitirOriginal = process.emitWarning;
  process.emitWarning = ((aviso: string | Error, ...resto: unknown[]) => {
    if (String(aviso).includes('SQLite is an experimental feature')) return;
    return (emitirOriginal as (...a: unknown[]) => void).call(process, aviso, ...resto);
  }) as typeof process.emitWarning;
  try {
    return await import('node:sqlite');
  } finally {
    process.emitWarning = emitirOriginal;
  }
}

/** Abre o arquivo e devolve um objeto compatível com o `SqliteDialect` do Kysely. */
export async function abrirSqlite(caminho: string): Promise<SqliteDatabase> {
  const { DatabaseSync } = await importarSqlite();
  const db: DatabaseSync = new DatabaseSync(caminho);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  return {
    close: () => db.close(),
    prepare(sql: string): SqliteStatement {
      const stmt = db.prepare(sql);
      const params = (p: ReadonlyArray<unknown>) => p as SQLInputValue[];
      return {
        // Comandos que devolvem linhas (SELECT, ... RETURNING) têm colunas.
        reader: stmt.columns().length > 0,
        // node:sqlite devolve objetos sem protótipo; copiamos para objetos comuns (serializáveis pelo React).
        all: (p) => stmt.all(...params(p)).map((linha) => ({ ...linha })),
        run: (p) => stmt.run(...params(p)),
        iterate: (p) => stmt.iterate(...params(p)) as IterableIterator<unknown>,
      };
    },
  };
}
