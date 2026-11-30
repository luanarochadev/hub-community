/* Migrações em código (funcionam em SQLite e Postgres). Para evoluir o esquema,
   adicione uma nova entrada com nome ordenável — nunca altere uma migração já aplicada. */
import type { Kysely } from 'kysely';
import { Migrator, type Migration } from 'kysely/migration';

const migracoes: Record<string, Migration> = {
  '2026_11_27_001_esquema_inicial': {
    async up(db: Kysely<unknown>) {
      await db.schema.createTable('configuracoes')
        .addColumn('id', 'integer', (c) => c.primaryKey())
        .addColumn('percentual_presenca', 'integer', (c) => c.notNull().defaultTo(75))
        .addColumn('percentual_aprovacao', 'integer', (c) => c.notNull().defaultTo(75))
        .addColumn('faltas_recorrentes', 'integer', (c) => c.notNull().defaultTo(2))
        .execute();

      await db.schema.createTable('comunidades')
        .addColumn('id', 'text', (c) => c.primaryKey())
        .addColumn('nome', 'text', (c) => c.notNull())
        .addColumn('cor', 'text', (c) => c.notNull())
        .addColumn('ordem', 'integer', (c) => c.notNull().defaultTo(0))
        .addColumn('criado_em', 'text', (c) => c.notNull())
        .execute();

      await db.schema.createTable('pessoas')
        .addColumn('id', 'text', (c) => c.primaryKey())
        .addColumn('comunidade_id', 'text', (c) => c.notNull().references('comunidades.id').onDelete('cascade'))
        .addColumn('email', 'text', (c) => c.notNull())
        .addColumn('nome', 'text', (c) => c.notNull())
        .addColumn('area', 'text', (c) => c.notNull().defaultTo(''))
        .addUniqueConstraint('pessoas_comunidade_email_uq', ['comunidade_id', 'email'])
        .execute();

      await db.schema.createTable('eventos')
        .addColumn('id', 'text', (c) => c.primaryKey())
        .addColumn('comunidade_id', 'text', (c) => c.notNull().references('comunidades.id').onDelete('cascade'))
        .addColumn('tipo', 'text', (c) => c.notNull())
        .addColumn('nome', 'text', (c) => c.notNull())
        .addColumn('facilitador', 'text', (c) => c.notNull().defaultTo(''))
        .addColumn('tema', 'text', (c) => c.notNull().defaultTo(''))
        .addColumn('data_inicio', 'text', (c) => c.notNull().defaultTo(''))
        .addColumn('data_fim', 'text', (c) => c.notNull().defaultTo(''))
        .addColumn('inicio_padrao', 'text', (c) => c.notNull())
        .addColumn('fim_padrao', 'text', (c) => c.notNull())
        .addColumn('cancelado', 'integer', (c) => c.notNull().defaultTo(0))
        .addColumn('total_manual', 'integer')
        .addColumn('criado_em', 'text', (c) => c.notNull())
        .execute();
      await db.schema.createIndex('eventos_comunidade_idx').on('eventos').column('comunidade_id').execute();

      await db.schema.createTable('encontros')
        .addColumn('id', 'text', (c) => c.primaryKey())
        .addColumn('evento_id', 'text', (c) => c.notNull().references('eventos.id').onDelete('cascade'))
        .addColumn('data', 'text', (c) => c.notNull())
        .addColumn('inicio', 'text', (c) => c.notNull())
        .addColumn('fim', 'text', (c) => c.notNull())
        .execute();
      await db.schema.createIndex('encontros_evento_idx').on('encontros').column('evento_id').execute();

      await db.schema.createTable('inscricoes')
        .addColumn('evento_id', 'text', (c) => c.notNull().references('eventos.id').onDelete('cascade'))
        .addColumn('pessoa_id', 'text', (c) => c.notNull().references('pessoas.id').onDelete('cascade'))
        .addColumn('status', 'text', (c) => c.notNull().defaultTo('Inscrito'))
        .addPrimaryKeyConstraint('inscricoes_pk', ['evento_id', 'pessoa_id'])
        .execute();
      await db.schema.createIndex('inscricoes_pessoa_idx').on('inscricoes').column('pessoa_id').execute();

      await db.schema.createTable('presencas')
        .addColumn('encontro_id', 'text', (c) => c.notNull().references('encontros.id').onDelete('cascade'))
        .addColumn('pessoa_id', 'text', (c) => c.notNull().references('pessoas.id').onDelete('cascade'))
        .addColumn('minutos', 'double precision', (c) => c.notNull())
        .addPrimaryKeyConstraint('presencas_pk', ['encontro_id', 'pessoa_id'])
        .execute();
      await db.schema.createIndex('presencas_pessoa_idx').on('presencas').column('pessoa_id').execute();

      await db.schema.createTable('importacoes')
        .addColumn('id', 'text', (c) => c.primaryKey())
        .addColumn('comunidade_id', 'text', (c) => c.notNull().references('comunidades.id').onDelete('cascade'))
        .addColumn('evento_id', 'text', (c) => c.notNull().references('eventos.id').onDelete('cascade'))
        .addColumn('encontro_id', 'text')
        .addColumn('tipo', 'text', (c) => c.notNull())
        .addColumn('arquivo', 'text', (c) => c.notNull())
        .addColumn('criado_em', 'text', (c) => c.notNull())
        .addColumn('importados', 'integer', (c) => c.notNull().defaultTo(0))
        .addColumn('criados', 'integer', (c) => c.notNull().defaultTo(0))
        .addColumn('ignorados', 'integer', (c) => c.notNull().defaultTo(0))
        .addColumn('alteracoes', 'text', (c) => c.notNull())
        .addColumn('desfeita', 'integer', (c) => c.notNull().defaultTo(0))
        .addColumn('desfeita_em', 'text')
        .execute();
      await db.schema.createIndex('importacoes_evento_idx').on('importacoes').column('evento_id').execute();
    },
    async down(db: Kysely<unknown>) {
      for (const t of ['importacoes', 'presencas', 'inscricoes', 'encontros', 'eventos', 'pessoas', 'comunidades', 'configuracoes'])
        await db.schema.dropTable(t).ifExists().execute();
    },
  },
  '2026_11_27_002_resultado_inscricao': {
    async up(db: Kysely<unknown>) {
      await db.schema.alterTable('inscricoes').addColumn('resultado', 'text').execute();
      await db.schema.alterTable('inscricoes').addColumn('resultado_em', 'text').execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.alterTable('inscricoes').dropColumn('resultado_em').execute();
      await db.schema.alterTable('inscricoes').dropColumn('resultado').execute();
    },
  },
};

export async function migrar(db: Kysely<unknown>) {
  const migrador = new Migrator({ db, provider: { getMigrations: async () => migracoes } });
  const { error, results } = await migrador.migrateToLatest();
  results?.filter((r) => r.status === 'Error').forEach((r) => console.error(`Falha na migração ${r.migrationName}`));
  if (error) throw error;
  return results ?? [];
}
