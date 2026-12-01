/* Leitura de planilhas no navegador: CSV/TSV (UTF-8, UTF-16, Windows-1252) e XLSX (sem dependências). */
import type { EntradaInscrito, EntradaTeams } from './tipos';
import { emailValido, normalizarEmail, normalizarTexto } from './utilidades';

type Celula = string | number;
export type Tabela = Celula[][];

export async function lerTabela(arquivo: File): Promise<Tabela> {
  const buf = await arquivo.arrayBuffer();
  const u8 = new Uint8Array(buf);
  if (u8[0] === 0x50 && u8[1] === 0x4b) return lerXlsx(buf);
  let texto: string;
  if (u8[0] === 0xff && u8[1] === 0xfe) texto = new TextDecoder('utf-16le').decode(u8.subarray(2));
  else if (u8[0] === 0xfe && u8[1] === 0xff) texto = new TextDecoder('utf-16be').decode(u8.subarray(2));
  else {
    texto = new TextDecoder('utf-8').decode(u8);
    if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);
    if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(u8);
  }
  return interpretarCsv(texto);
}

export function interpretarCsv(texto: string): Tabela {
  const amostra = texto.split(/\r?\n/).slice(0, 30).join('\n');
  const delimitador = ['\t', ';', ','].map((d) => [d, amostra.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const linhas: string[][] = [];
  let linha: string[] = [], celula = '', aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (aspas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') { celula += '"'; i++; } else aspas = false;
      } else celula += ch;
      continue;
    }
    if (ch === '"') aspas = true;
    else if (ch === delimitador) { linha.push(celula); celula = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && texto[i + 1] === '\n') i++;
      linha.push(celula); linhas.push(linha); linha = []; celula = '';
    } else celula += ch;
  }
  if (celula || linha.length) { linha.push(celula); linhas.push(linha); }
  return linhas.map((l) => l.map((c) => c.trim()));
}

async function lerXlsx(buf: ArrayBuffer): Promise<Tabela> {
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não lê XLSX. Salve a planilha como CSV.');
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let fimDiretorio = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { fimDiretorio = i; break; }
  if (fimDiretorio < 0) throw new Error('Arquivo XLSX inválido.');
  const n = dv.getUint16(fimDiretorio + 10, true);
  let off = dv.getUint32(fimDiretorio + 16, true);
  const arquivos: Record<string, { comp: number; tamanho: number; cabecalho: number }> = {};
  const td = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const comp = dv.getUint16(off + 10, true), tamanho = dv.getUint32(off + 20, true);
    const nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true);
    const cabecalho = dv.getUint32(off + 42, true);
    arquivos[td.decode(u8.subarray(off + 46, off + 46 + nl))] = { comp, tamanho, cabecalho };
    off += 46 + nl + el + cl;
  }
  const obter = async (nome: string) => {
    const f = arquivos[nome];
    if (!f) return null;
    const inicio = f.cabecalho + 30 + dv.getUint16(f.cabecalho + 26, true) + dv.getUint16(f.cabecalho + 28, true);
    const dados = u8.subarray(inicio, inicio + f.tamanho);
    if (f.comp === 0) return td.decode(dados);
    const saida = await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return td.decode(saida);
  };
  const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml');
  const textos: string[] = [];
  const compartilhados = await obter('xl/sharedStrings.xml');
  if (compartilhados)
    [...xml(compartilhados).getElementsByTagName('si')].forEach((si) =>
      textos.push([...si.getElementsByTagName('t')].map((t) => t.textContent).join('')));
  const aba = Object.keys(arquivos)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
    .sort((a, b) => parseInt(a.match(/\d+/)![0]) - parseInt(b.match(/\d+/)![0]))[0];
  if (!aba) throw new Error('Nenhuma aba encontrada no XLSX.');
  const doc = xml((await obter(aba)) ?? '');
  const indiceColuna = (ref: string) => {
    let x = 0;
    for (const ch of ref.replace(/\d+/g, '')) x = x * 26 + ch.charCodeAt(0) - 64;
    return x - 1;
  };
  const linhas: Tabela = [];
  [...doc.getElementsByTagName('row')].forEach((r) => {
    const linha: Celula[] = [];
    [...r.getElementsByTagName('c')].forEach((c) => {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent ?? '';
      let valor: Celula = v;
      if (t === 's') valor = textos[+v] ?? '';
      else if (t === 'inlineStr') valor = [...c.getElementsByTagName('t')].map((x) => x.textContent).join('');
      else if (t !== 'str' && t !== 'b' && v !== '' && !isNaN(+v)) valor = +v;
      linha[indiceColuna(c.getAttribute('r') || 'A1')] = valor;
    });
    linhas.push([...linha].map((x) => x ?? ''));
  });
  return linhas;
}

/** Aceita "1h 12m 30s", "00:45:10", "45", número do Excel (fração de dia). Retorna minutos. */
export function interpretarDuracao(v: Celula | null | undefined): number {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return v < 1 ? v * 1440 : v;
  const s = String(v).trim().toLowerCase();
  if (/^\d+([.,]\d+)?$/.test(s)) return parseFloat(s.replace(',', '.'));
  const hm = s.match(/^(\d{1,3}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (hm) return hm[3] !== undefined ? +hm[1] * 60 + +hm[2] + +hm[3] / 60 : +hm[1] * 60 + +hm[2];
  let total = 0, achou = false;
  s.replace(/(\d+(?:[.,]\d+)?)\s*(horas?|hrs?|hours?|h|minutos?|minutes?|mins?|m|segundos?|seconds?|secs?|seg|s)(?![a-z])/g, (_, num: string, u: string) => {
    const x = parseFloat(num.replace(',', '.'));
    achou = true;
    if (u[0] === 'h') total += x * 60;
    else if (u[0] === 'm') total += x;
    else total += x / 60;
    return '';
  });
  return achou ? total : 0;
}

function encontrarCabecalho(linhas: Tabela, colunas: Record<string, RegExp>) {
  for (let i = 0; i < Math.min(linhas.length, 80); i++) {
    const r = linhas[i].map(normalizarTexto);
    const cols: Record<string, number> = {};
    for (const [k, re] of Object.entries(colunas)) {
      const j = r.findIndex((c) => re.test(c));
      if (j >= 0) cols[k] = j;
    }
    if (cols.email !== undefined || cols.upn !== undefined) return { indice: i, cols };
  }
  return null;
}

const textoDe = (linha: Celula[], col: number | undefined) => (col !== undefined ? String(linha[col] ?? '').trim() : '');

export function entradasTeams(linhas: Tabela): { entradas: EntradaTeams[]; ignorados: number } {
  const h = encontrarCabecalho(linhas, {
    nome: /^(nome( completo)?|name|full name|participante|participant)$/,
    email: /^(e-?mail|endereco de e-?mail|email address)$/,
    upn: /(participant id|upn|id do participante)/,
    duracao: /(dura|tempo|in-meeting|na reuniao|attendance|time in)/,
    area: /^(area|departamento|department)$/,
  });
  if (!h) throw new Error('Não encontrei a coluna de e-mail no relatório.');
  if (h.cols.duracao === undefined) throw new Error('Não encontrei a coluna de duração no relatório.');
  const saida: Record<string, EntradaTeams> = {};
  let ignorados = 0;
  for (let i = h.indice + 1; i < linhas.length; i++) {
    const r = linhas[i];
    if (!r.some((c) => String(c).trim())) continue;
    if (/^\d+\.\s/.test(String(r[0]))) break; // próxima seção do relatório do Teams
    let email = normalizarEmail(r[h.cols.email]);
    if (!emailValido(email) && h.cols.upn !== undefined) email = normalizarEmail(r[h.cols.upn]);
    if (!emailValido(email)) { ignorados++; continue; }
    const e = (saida[email] ??= { email, nome: textoDe(r, h.cols.nome), area: textoDe(r, h.cols.area), minutos: 0 });
    e.minutos += interpretarDuracao(r[h.cols.duracao]);
  }
  return { entradas: Object.values(saida), ignorados };
}

export function entradasInscritos(linhas: Tabela): { entradas: EntradaInscrito[]; ignorados: number } {
  const h = encontrarCabecalho(linhas, {
    nome: /^(nome( completo)?|name|participante)$/,
    email: /(e-?mail)/,
    area: /^(area|departamento|department|setor)$/,
    status: /^(status|situacao)$/,
  });
  if (!h || h.cols.email === undefined) throw new Error('Não encontrei a coluna de e-mail na planilha.');
  const saida: EntradaInscrito[] = [], vistos = new Set<string>();
  let ignorados = 0;
  for (let i = h.indice + 1; i < linhas.length; i++) {
    const r = linhas[i];
    if (!r.some((c) => String(c).trim())) continue;
    const email = normalizarEmail(r[h.cols.email]);
    if (!emailValido(email) || vistos.has(email)) { ignorados++; continue; }
    vistos.add(email);
    saida.push({
      email, nome: textoDe(r, h.cols.nome), area: textoDe(r, h.cols.area),
      status: h.cols.status !== undefined && /selecion/i.test(String(r[h.cols.status])) ? 'Selecionado' : 'Inscrito',
    });
  }
  return { entradas: saida, ignorados };
}

/** Datas (AAAA-MM-DD) que podem estar no nome do arquivo ou no início do relatório (ex.: "Hora de início",
    "Start time"). Datas ambíguas (11/12) geram as duas leituras; quem decide é o encontro que existir. */
export function datasCandidatas(nomeArquivo: string, linhas: Tabela): string[] {
  const textos = [nomeArquivo, ...linhas.slice(0, 25).flat().map(String)];
  const datas = new Set<string>();
  const add = (a: number, m: number, d: number) => {
    if (a < 100) a += 2000;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && a >= 2000 && a <= 2100) datas.add(`${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  };
  for (const t of textos) {
    for (const [, a, m, d] of t.matchAll(/(\d{4})[-_./](\d{1,2})[-_./](\d{1,2})/g)) add(+a, +m, +d);
    for (const [, x, y, a] of t.matchAll(/(?<!\d)(\d{1,2})[-_./](\d{1,2})[-_./](\d{4}|\d{2})(?!\d)/g)) { add(+a, +y, +x); add(+a, +x, +y); }
  }
  // Só no nome do arquivo: dia/mês sem ano ("Presença 17-11.csv") vira "MM-DD".
  for (const [, d, m] of nomeArquivo.replace(/\.[a-z0-9]+$/i, '').matchAll(/(?<!\d|\d[-_./])(\d{1,2})[-_.](\d{1,2})(?!\d|[-_./]\d)/g))
    if (+m >= 1 && +m <= 12 && +d >= 1 && +d <= 31) datas.add(`${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  return [...datas];
}

/** O encontro cuja data aparece nas candidatas (data completa ou só "MM-DD"), se houver exatamente um. */
export function encontroPorData<T extends { id: string; data: string }>(encontros: T[], candidatas: string[]) {
  const achados = encontros.filter((e) => candidatas.some((c) => c === e.data || c === e.data.slice(5)));
  return achados.length === 1 ? achados[0] : undefined;
}
