export const pad = (n) => String(n).padStart(2, '0');
export const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d || 1); };
/** Dia pedido no endereço (?dia=2026-12-27), se for válido e não futuro. */
export const dayParam = () => { const d = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('dia'); return /^\d{4}-\d{2}-\d{2}$/.test(d || '') && d <= today() ? d : null; };
export const today = () => keyOf(new Date());
export const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const addMonth = (ym, n) => { const d = parse(ym + '-01'); d.setMonth(d.getMonth() + n); return keyOf(d).slice(0, 7); };
export const daysInMonth = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
export const monthEnd = (ym) => `${ym}-${pad(daysInMonth(ym))}`;
export const weekStart = (k) => addDays(k, -((parse(k).getDay() + 6) % 7)); // semana começa na segunda

export const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MESC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const longDate = (k) => parse(k).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
export const shortDate = (k) => parse(k).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
export const ymLabel = (ym) => (ym.length === 4 ? `Ano ${ym}` : `${MES[+ym.slice(5, 7) - 1]} de ${ym.slice(0, 4)}`);

export const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const fmt = (n, d = 1) => (n == null || Number.isNaN(n) ? '–' : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }));
export const hm = (min) => { const m = Math.round(min || 0); const h = Math.floor(m / 60); return h ? `${h}h${m % 60 ? pad(m % 60) : ''}` : `${m}min`; };

export const SIGNS = [
  ['Capricórnio', '♑', [12, 22], [1, 19]], ['Aquário', '♒', [1, 20], [2, 18]], ['Peixes', '♓', [2, 19], [3, 20]],
  ['Áries', '♈', [3, 21], [4, 19]], ['Touro', '♉', [4, 20], [5, 20]], ['Gêmeos', '♊', [5, 21], [6, 20]],
  ['Câncer', '♋', [6, 21], [7, 22]], ['Leão', '♌', [7, 23], [8, 22]], ['Virgem', '♍', [8, 23], [9, 22]],
  ['Libra', '♎', [9, 23], [10, 22]], ['Escorpião', '♏', [10, 23], [11, 21]], ['Sagitário', '♐', [11, 22], [12, 21]],
];
export function signOf(dateKey) {
  if (!dateKey) return null;
  const d = parse(dateKey), m = d.getMonth() + 1, day = d.getDate();
  for (const [name, , [m1, d1], [m2, d2]] of SIGNS) {
    if ((m === m1 && day >= d1) || (m === m2 && day <= d2)) return name;
  }
  return 'Capricórnio';
}
export const signGlyph = (name) => (SIGNS.find((s) => s[0] === name) || [])[1] || '✦';
