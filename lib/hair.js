// Regras do cronograma capilar (usadas no app e no servidor de avisos).
import { addDays, parse } from './dates';
export const HAIR = { hidratacao: ['Hidratação', '#4fb0e8', 'H'], nutricao: ['Nutrição', '#e0a92e', 'N'], reconstrucao: ['Reconstrução', '#9b7bff', 'R'], lavagem: ['Só lavagem', '#8a94a6', 'L'] };
export const TREAT = ['hidratacao', 'nutricao', 'reconstrucao'];
const K = { H: 'hidratacao', N: 'nutricao', R: 'reconstrucao' };
export const cyc = (s) => [...s.replace(/\s/g, '')].map((c) => K[c]);
export const HAIR_PRESETS = [
  ['Saudável, só manter', 'HNH HNH HNH HNR'],
  ['Ressecado ou opaco', 'HHN HNH HHN HNR'],
  ['Com frizz ou pontas ásperas', 'NHN HNH NHN HNR'],
  ['Danificado por química ou calor', 'HNR HNH HNR HNH'],
];
/**
 * Próximos cuidados a partir de hoje. O ciclo só anda quando o cuidado é feito:
 * o que passou sem registro é remarcado para hoje (ou para amanhã, se amanhã já for dia de cuidar).
 */
export function hairSchedule(plan, logs, today, days = 60) {
  const out = { next: {}, missed: [], moved: null };
  if (!plan?.start || !plan.weekdays?.length || !plan.cycle?.length) return out;
  const care = (k) => k >= plan.start && plan.weekdays.includes(parse(k).getDay());
  const has = new Set(logs.map((l) => l.day));
  const done = logs.filter((l) => TREAT.includes(l.kind) && l.day >= plan.start && l.day <= today).map((l) => l.day).sort();
  let n = done.length;
  const last = done[n - 1];
  for (let k = plan.start > addDays(today, -120) ? plan.start : addDays(today, -120); k < today; k = addDays(k, 1)) if (care(k) && !has.has(k)) out.missed.push(k);
  const late = out.missed.filter((k) => !last || k > last).pop();
  let from = today;
  if (late) {
    const day = !has.has(today) && (care(today) || !care(addDays(today, 1))) ? today : null;
    if (day) { out.next[day] = plan.cycle[n++ % plan.cycle.length]; out.moved = { from: late, to: day }; from = addDays(today, 1); }
  }
  for (let i = 0, k = from; i < days; i++, k = addDays(k, 1)) if (care(k) && !has.has(k)) {
    out.next[k] = plan.cycle[n++ % plan.cycle.length];
    if (late && !out.moved) out.moved = { from: late, to: k };
  }
  return out;
}
