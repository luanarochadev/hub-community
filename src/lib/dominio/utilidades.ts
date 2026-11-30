/* Utilidades de texto, datas e horários. Todas as datas são tratadas no fuso configurado
   (NEXT_PUBLIC_FUSO_HORARIO), para que servidor e navegador calculem o mesmo resultado. */

export const FUSO_HORARIO = process.env.NEXT_PUBLIC_FUSO_HORARIO || 'America/Sao_Paulo';

export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES_LONGOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const gerarId = (prefixo: string) => `${prefixo}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
export const doisDigitos = (n: number) => String(n).padStart(2, '0');
export const normalizarEmail = (e: unknown) => String(e ?? '').trim().toLowerCase();
export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const semAcentos = (s: string) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export const normalizarTexto = (s: unknown) => semAcentos(String(s ?? '')).toLowerCase().trim();
export const plural = (n: number, singular: string, pluralTexto: string) => `${n} ${n === 1 ? singular : pluralTexto}`;
export const porcentagem = (v: number | null | undefined) => (v == null ? '—' : `${Math.round(v)}%`);
export const iniciais = (nome: string) =>
  String(nome || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

/* ---------- Datas de calendário (AAAA-MM-DD) ---------- */
export const isoDe = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
export const lerISO = (s: string) => {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
};
export const somarDias = (s: string, n: number) => {
  const d = lerISO(s);
  d.setDate(d.getDate() + n);
  return isoDe(d);
};

/* ---------- Fuso horário ---------- */
let formatadorFuso: Intl.DateTimeFormat | null = null;
function partesNoFuso(instante: Date) {
  formatadorFuso ??= new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO_HORARIO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(formatadorFuso.formatToParts(instante).map((x) => [x.type, x.value]));
  return { ano: +p.year, mes: +p.month, dia: +p.day, hora: +p.hour, minuto: +p.minute };
}

/** Data e hora atuais no fuso configurado, no formato AAAA-MM-DDTHH:mm. */
export function agoraLocal() {
  const p = partesNoFuso(new Date());
  return `${p.ano}-${doisDigitos(p.mes)}-${doisDigitos(p.dia)}T${doisDigitos(p.hora)}:${doisDigitos(p.minuto)}`;
}
export const hojeISO = () => agoraLocal().slice(0, 10);

/** Converte uma data/hora local (no fuso configurado) para ISO UTC. */
export function paraISOUtc(data: string, hora: string) {
  const [a, m, d] = data.split('-').map(Number);
  const [h, mi] = hora.split(':').map(Number);
  const palpite = Date.UTC(a, m - 1, d, h, mi);
  const p = partesNoFuso(new Date(palpite));
  const deslocamento = Date.UTC(p.ano, p.mes - 1, p.dia, p.hora, p.minuto) - palpite;
  return new Date(palpite - deslocamento).toISOString();
}

/* ---------- Horários e durações ---------- */
export const paraMinutos = (t: string | null | undefined) => {
  if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const duracao = (e: { inicio: string; fim: string }) => Math.max(0, (paraMinutos(e.fim) ?? 0) - (paraMinutos(e.inicio) ?? 0));
export const formatarDuracao = (min: number) => {
  min = Math.round(min || 0);
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h}h${doisDigitos(m)}` : `${h}h`) : `${m}min`;
};
/** Encontro já terminou? */
export const jaPassou = (e: { data: string; fim: string }) => `${e.data}T${e.fim || '23:59'}` <= agoraLocal();

/* ---------- Formatação ---------- */
export const formatarData = (s: string | null | undefined) => {
  if (!s) return '—';
  const d = lerISO(s);
  return `${doisDigitos(d.getDate())} ${MESES[d.getMonth()]}`;
};
export const formatarDataAno = (s: string | null | undefined) => {
  if (!s) return '—';
  const d = lerISO(s);
  return `${doisDigitos(d.getDate())} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
};
export const formatarDataHora = (iso: string) => {
  const p = partesNoFuso(new Date(iso));
  return `${doisDigitos(p.dia)} ${MESES[p.mes - 1]} ${p.ano}, ${doisDigitos(p.hora)}:${doisDigitos(p.minuto)}`;
};
/** "03 · 05 nov  |  10 · 12 dez" */
export function datasCompactas(encontros: { data: string }[]) {
  const grupos: { mes: string; dias: string[] }[] = [];
  encontros.forEach((e) => {
    const d = lerISO(e.data);
    const mes = MESES[d.getMonth()];
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.mes === mes) ultimo.dias.push(doisDigitos(d.getDate()));
    else grupos.push({ mes, dias: [doisDigitos(d.getDate())] });
  });
  return grupos.map((g) => `${g.dias.join(' · ')} ${g.mes}`).join('  |  ');
}
