import { addDays, addMonth, daysInMonth, pad, parse, today } from './dates';
export const TKIND = [['tarefa', 'Tarefa'], ['compromisso', 'Compromisso'], ['nota', 'Nota']];
export const REPEAT = [['', 'Não repete'], ['diaria', 'Todo dia'], ['uteis', 'Dias úteis'], ['semanal', 'Toda semana'], ['mensal', 'Todo mês']];
/** Próxima data de uma tarefa que se repete, sempre depois de hoje. */
export function nextDate(day, repeat) {
  const t = today(); let k = day || t;
  if (repeat === 'mensal') { let ym = k.slice(0, 7); const d = +k.slice(8); do { ym = addMonth(ym, 1); k = `${ym}-${pad(Math.min(d, daysInMonth(ym)))}`; } while (k <= t); return k; }
  do { k = addDays(k, repeat === 'semanal' ? 7 : 1); } while (k <= t || (repeat === 'uteis' && [0, 6].includes(parse(k).getDay())));
  return k;
}
/** Conclui ou reabre. Se repete, cria a próxima (a repetição passa para ela). */
export function toggleTodo(T, x) {
  if (x.done || !x.repeat) return T.update(x.id, { done: !x.done });
  T.update(x.id, { done: true, repeat: null });
  T.insert({ title: x.title, day: nextDate(x.orig_day || x.day, x.repeat), time: x.time, kind: x.kind, note: x.note, priority: x.priority, list: x.list, tags: x.tags || [], repeat: x.repeat, remind: x.remind, remind_before: x.remind_before });
}
