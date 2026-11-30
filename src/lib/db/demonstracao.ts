/* Dados de demonstração (100% fictícios), gerados de forma determinística em relação à data de hoje. */
import { CONFIGURACOES_PADRAO, CORES_COMUNIDADE } from '@/lib/dominio/constantes';
import { encontrosOrdenados } from '@/lib/dominio/regras';
import type { BancoCompleto, Comunidade, EntradaTeams, Evento, Pessoa, TipoEvento } from '@/lib/dominio/tipos';
import { duracao, gerarId, hojeISO, jaPassou, lerISO, normalizarEmail, paraISOUtc, semAcentos, somarDias } from '@/lib/dominio/utilidades';

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function novaComunidadeMemoria(nome: string, indice: number): Comunidade {
  return { id: gerarId('c'), nome, cor: CORES_COMUNIDADE[indice % CORES_COMUNIDADE.length], pessoas: {}, eventos: [], importacoes: [] };
}

function obterOuCriarPessoa(c: Comunidade, dados: { email: string; nome?: string; area?: string }, criadas?: string[]): Pessoa {
  const email = normalizarEmail(dados.email);
  const existente = Object.values(c.pessoas).find((p) => p.email === email);
  if (existente) return existente;
  const p: Pessoa = { id: gerarId('p'), email, nome: (dados.nome || email.split('@')[0]).trim(), area: (dados.area || '').trim() };
  c.pessoas[p.id] = p;
  criadas?.push(p.id);
  return p;
}

function importarPresencaMemoria(c: Comunidade, ev: Evento, encontroId: string, entradas: EntradaTeams[], ignorados: number, arquivo: string, criadoEm: string) {
  const criadas: string[] = [];
  const mapa = (ev.presencas[encontroId] ??= {});
  const presencas: { encontroId: string; pessoaId: string; anterior: number | null; novo: number }[] = [];
  let importados = 0;
  entradas.forEach((e) => {
    const p = obterOuCriarPessoa(c, e, criadas);
    const novo = Math.round(e.minutos * 10) / 10;
    const anterior = mapa[p.id];
    if (anterior === novo) { ignorados++; return; }
    presencas.push({ encontroId, pessoaId: p.id, anterior: anterior ?? null, novo });
    if (novo > 0) mapa[p.id] = novo; else delete mapa[p.id];
    importados++;
  });
  c.importacoes.push({
    id: gerarId('i'), eventoId: ev.id, encontroId, tipo: 'teams', arquivo, criadoEm, importados, criados: criadas.length, ignorados,
    alteracoes: { pessoas: criadas, inscricoes: [], presencas }, desfeita: false, desfeitaEm: null,
  });
}

export function gerarDemonstracao(): BancoCompleto {
  const aleatorio = mulberry32(20261127);
  const hoje = hojeISO();
  const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Karen', 'Lucas', 'Marina', 'Nicolas', 'Olívia', 'Paulo', 'Renata', 'Sofia', 'Tiago', 'Vítor', 'Wesley', 'Yasmin', 'Beatriz', 'Caio', 'Débora', 'Eduardo', 'Fernando', 'Gustavo', 'Helena', 'Igor', 'Júlia', 'Leandro', 'Mirela', 'Natália', 'Otávio', 'Priscila', 'Rodrigo', 'Samara', 'Túlio', 'Valéria'];
  const SOBRENOMES = ['Albuquerque', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Farias', 'Gouveia', 'Holanda', 'Jardim', 'Lacerda', 'Moura', 'Nóbrega', 'Pacheco', 'Queiroz', 'Rezende', 'Siqueira', 'Teixeira', 'Vasconcelos', 'Brandão', 'Cavalcanti'];
  const AREAS = ['Operações', 'Redes', 'Suporte N2', 'Segurança', 'Cloud Ops', 'Dados', 'Desenvolvimento', 'Service Desk'];

  const sortear = <T,>(lista: T[], n: number) => {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(aleatorio() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n);
  };
  const criarPessoas = (c: Comunidade, n: number, deslocamento: number) => {
    const ids: string[] = [];
    for (let i = 0; i < n; i++) {
      const nome = NOMES[(i + deslocamento) % NOMES.length], sobrenome = SOBRENOMES[(i * 7 + deslocamento) % SOBRENOMES.length];
      const email = `${semAcentos(nome).toLowerCase()}.${semAcentos(sobrenome).toLowerCase()}@exemplo.com`;
      ids.push(obterOuCriarPessoa(c, { email, nome: `${nome} ${sobrenome}`, area: AREAS[(i * 3 + deslocamento) % AREAS.length] }).id);
    }
    return ids;
  };
  const semanal = (inicio: string, dias: number[], quantidade: number) => {
    const saida: string[] = [];
    let x = inicio;
    while (saida.length < quantidade) { if (dias.includes(lerISO(x).getDay())) saida.push(x); x = somarDias(x, 1); }
    return saida;
  };
  const novoEvento = (tipo: TipoEvento, campos: Partial<Evento>): Evento => ({
    id: gerarId('e'), tipo, nome: '', facilitador: '', tema: '', dataInicio: '', dataFim: '', inicioPadrao: '19:00', fimPadrao: '20:00',
    cancelado: false, totalManual: null, encontros: [], inscricoes: [], presencas: {}, ...campos,
  });
  const serie = (c: Comunidade, tipo: TipoEvento, nome: string, facilitador: string, datas: string[], ini: string, fim: string) => {
    const ev = novoEvento(tipo, {
      nome, facilitador, dataInicio: datas[0], dataFim: datas[datas.length - 1], inicioPadrao: ini, fimPadrao: fim,
      encontros: datas.map((data) => ({ id: gerarId('m'), data, inicio: ini, fim })),
    });
    c.eventos.push(ev);
    return ev;
  };
  const unico = (c: Comunidade, tipo: TipoEvento, nome: string, tema: string, facilitador: string, data: string, ini: string, fim: string, extra: Partial<Evento> = {}) => {
    const ev = novoEvento(tipo, { nome, tema, facilitador, dataInicio: data, dataFim: data, inicioPadrao: ini, fimPadrao: fim, encontros: [{ id: gerarId('m'), data, inicio: ini, fim }], ...extra });
    c.eventos.push(ev);
    return ev;
  };
  const inscrever = (ev: Evento, ids: string[], selecionados = 0) =>
    ids.forEach((pessoaId, i) => ev.inscricoes.push({ pessoaId, status: ev.tipo === 'jornada' && i < selecionados ? 'Selecionado' : 'Inscrito' }));
  const preencher = (ev: Evento, ids: string[], pular: number[] = []) => {
    const assiduidade: Record<string, number> = {};
    ids.forEach((pid) => (assiduidade[pid] = 0.35 + aleatorio() * 0.65));
    encontrosOrdenados(ev).forEach((m, i) => {
      if (!jaPassou(m) || pular.includes(i)) return;
      const mapa = (ev.presencas[m.id] ??= {}), dur = duracao(m);
      ids.forEach((pid) => {
        const r = aleatorio();
        if (r < assiduidade[pid]) mapa[pid] = Math.round(dur * (0.8 + aleatorio() * 0.2));
        else if (r < assiduidade[pid] + 0.12) mapa[pid] = Math.round(dur * (0.25 + aleatorio() * 0.4));
      });
    });
  };
  const teams = (c: Comunidade, ev: Evento, m: Evento['encontros'][number], ids: string[], arquivo: string, hora: string) => {
    const dur = duracao(m);
    const entradas = ids.map((pid) => {
      const p = c.pessoas[pid], r = aleatorio();
      return { email: p.email, nome: p.nome, area: p.area, minutos: Math.round(dur * (r < 0.82 ? 0.8 + aleatorio() * 0.2 : 0.2 + aleatorio() * 0.45)) };
    });
    importarPresencaMemoria(c, ev, m.id, entradas, Math.floor(aleatorio() * 3), arquivo, paraISOUtc(m.data, hora));
  };

  /* ---- Comunidade Infra ---- */
  const infra = novaComunidadeMemoria('Infra', 0);
  const ip = criarPessoas(infra, 40, 0);
  const redes = serie(infra, 'capacitacao', 'Fundamentos de Redes TCP/IP', 'Marcos Vilela', semanal(somarDias(hoje, -24), [2, 4], 10), '19:00', '21:00');
  inscrever(redes, ip.slice(0, 18)); preencher(redes, ip.slice(0, 18), [7]);
  const r0 = encontrosOrdenados(redes);
  if (r0[2] && jaPassou(r0[2])) (redes.presencas[r0[2].id] ??= {})[ip[30]] = 115; // presença sem inscrição
  if (r0[6] && jaPassou(r0[6])) teams(infra, redes, r0[6], ip.slice(0, 15), 'Relatorio_presenca_Redes_encontro7.csv', '22:10');
  const linux = serie(infra, 'capacitacao', 'Linux para Operações', 'Patrícia Leme', semanal(somarDias(hoje, -75), [3], 6), '18:30', '20:30');
  inscrever(linux, ip.slice(12, 26)); preencher(linux, ip.slice(12, 26));
  const seg = serie(infra, 'jornada', 'Jornada Segurança de Perímetro', 'Renato Azevedo', semanal(somarDias(hoje, -40), [1], 10), '19:00', '20:30');
  const segIds = ip.slice(4, 26);
  inscrever(seg, segIds, 12); preencher(seg, segIds.slice(0, 12)); preencher(seg, segIds.slice(12, 14), [0, 1, 2]);
  Object.assign(seg.inscricoes[11], { resultado: 'desistente', resultadoEm: paraISOUtc(somarDias(hoje, -5), '10:00') });
  const obs = unico(infra, 'meetup', 'Observabilidade na prática', 'Métricas, logs e traces em ambientes híbridos: como montar painéis úteis para a operação sem excesso de alertas.', 'Cláudia Brandão', somarDias(hoje, -12), '19:00', '20:30');
  teams(infra, obs, obs.encontros[0], sortear(ip, 26), 'Teams_Observabilidade_presenca.xlsx', '21:05');
  unico(infra, 'meetup', 'Automação com Ansible no dia a dia', 'Playbooks para tarefas repetitivas de servidores, inventário dinâmico e boas práticas de versionamento.', 'Otávio Prado', somarDias(hoje, 9), '18:30', '19:30');
  unico(infra, 'onboarding', 'Boas-vindas à Comunidade de Infra', 'Como a comunidade funciona, canais, trilhas de estudo e como propor temas.', 'Lívia Sales', somarDias(hoje, -20), '12:00', '13:00', { totalManual: 14 });
  const fn = unico(infra, 'forum', 'Fórum InfraSeg — novembro', 'Pauta: resultados das jornadas, tech radar de infraestrutura e próximos encontros.', 'Lívia Sales · Renato Azevedo', somarDias(hoje, -6), '16:00', '17:00');
  teams(infra, fn, fn.encontros[0], sortear(ip, 31), 'Forum_InfraSeg_nov_attendance.csv', '17:20');
  unico(infra, 'forum', 'Fórum InfraSeg — outubro', 'Encontro mensal da comunidade.', 'Lívia Sales', somarDias(hoje, -36), '16:00', '17:00', { cancelado: true });

  /* ---- Comunidade Cloud ---- */
  const cloud = novaComunidadeMemoria('Cloud', 1);
  const cp = criarPessoas(cloud, 36, 11);
  const az = serie(cloud, 'capacitacao', 'Azure Fundamentals (AZ-900)', 'Gabriel Moreira', semanal(somarDias(hoje, -17), [2, 4], 8), '19:00', '20:30');
  inscrever(az, cp.slice(0, 20)); preencher(az, cp.slice(0, 20));
  const azRealizados = encontrosOrdenados(az).filter(jaPassou);
  if (azRealizados.length > 1) teams(cloud, az, azRealizados[azRealizados.length - 1], cp.slice(0, 17), 'Relatorio_AZ900_aula.csv', '21:00');
  serie(cloud, 'capacitacao', 'Terraform Essencial', 'Sérgio Lima', semanal(somarDias(hoje, 11), [3], 6), '19:00', '21:00');
  const k8s = serie(cloud, 'jornada', 'Jornada Kubernetes na Nuvem', 'Aline Figueiredo', semanal(somarDias(hoje, -14), [3], 8), '19:00', '20:30');
  inscrever(k8s, cp.slice(8, 24), 0);
  const fo = unico(cloud, 'meetup', 'FinOps: custos sob controle', 'Tags, orçamentos e relatórios para dar visibilidade de custos de nuvem aos times de projeto.', 'Débora Nunes', somarDias(hoje, -9), '18:00', '19:00');
  teams(cloud, fo, fo.encontros[0], sortear(cp, 22), 'FinOps_meetup_presenca.csv', '19:15');
  const ob = unico(cloud, 'onboarding', 'Onboarding Cloud — turma 4', 'Apresentação da comunidade e das trilhas de certificação.', 'Aline Figueiredo', somarDias(hoje, -3), '12:00', '12:45');
  teams(cloud, ob, ob.encontros[0], sortear(cp, 9), 'Onboarding_turma4.csv', '13:00');
  unico(cloud, 'forum', 'Fórum Cloud — dezembro', 'Pauta: balanço do ano, metas de certificação e calendário de jornadas.', 'Comitê da comunidade', somarDias(hoje, 13), '16:00', '17:00');

  return { versao: 2, configuracoes: { ...CONFIGURACOES_PADRAO }, comunidades: [infra, cloud] };
}
