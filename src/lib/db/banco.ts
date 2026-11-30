/* Ponto de entrada do banco: conecta, aplica migrações e, se o banco estiver vazio,
   carrega os dados de demonstração (desligue com SEMEAR_DEMONSTRACAO=false). */
import { obterConexao } from './conexao';
import { gerarDemonstracao, novaComunidadeMemoria } from './demonstracao';
import { gravarBancoCompleto } from './gravacao';
import { migrar } from './migracoes';
import { CONFIGURACOES_PADRAO } from '@/lib/dominio/constantes';

const global_ = globalThis as unknown as { __bancoPronto?: Promise<void> };

async function preparar() {
  const db = await obterConexao();
  await migrar(db as never);
  const existe = await db.selectFrom('comunidades').select('id').limit(1).executeTakeFirst();
  if (existe) return;
  if (process.env.SEMEAR_DEMONSTRACAO !== 'false') {
    await gravarBancoCompleto(db, gerarDemonstracao());
  } else {
    await gravarBancoCompleto(db, {
      versao: 2, configuracoes: { ...CONFIGURACOES_PADRAO },
      comunidades: [novaComunidadeMemoria('Infra', 0), novaComunidadeMemoria('Cloud', 1)],
    });
  }
}

/** Conexão pronta para uso (migrada e inicializada). */
export async function bancoPronto() {
  global_.__bancoPronto ??= preparar().catch((erro) => {
    global_.__bancoPronto = undefined;
    throw erro;
  });
  await global_.__bancoPronto;
  return obterConexao();
}
