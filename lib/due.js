// Decide se um aviso cai no horário de agora.
export const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
export const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const WINDOW = 6; // minutos de tolerância se o relógio atrasar

/** Data, hora e dia da semana no fuso da pessoa. */
export function localNow(tz, date = new Date()) {
  let p;
  const f = (z) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date).map((x) => [x.type, x.value]));
  try { p = f(tz); } catch { p = f('America/Fortaleza'); }
  const day = `${p.year}-${p.month}-${p.day}`;
  return { day, min: +p.hour * 60 + +p.minute, dow: new Date(day + 'T12:00:00Z').getUTCDay() };
}
/** Todos os horários do dia de um aviso, em minutos. */
export function slots(r) {
  if (r.mode === 'intervalo') {
    const a = toMin(r.start_time), b = toMin(r.end_time), out = [];
    if (a == null || b == null || !(r.every_min >= 15)) return out;
    for (let m = a; m <= b; m += r.every_min) out.push(m);
    return out;
  }
  return (r.times || []).map(toMin).filter((m) => m != null).sort((a, b) => a - b);
}
/** Horário vencido agora e ainda não enviado ("2026-12-27T08:30"), ou null. */
export function dueSlot(r, now) {
  if (r.weekdays?.length && !r.weekdays.includes(now.dow)) return null;
  const m = slots(r).filter((x) => x <= now.min && now.min - x < WINDOW).pop();
  if (m == null) return null;
  const slot = `${now.day}T${toTime(m)}`;
  return slot > (r.last_slot || '') ? slot : null;
}
export function dueTodo(t, now) {
  const m = toMin(t.time);
  if (m == null) return null;
  const at = Math.max(0, m - (t.remind_before || 0));
  return dueSlot({ mode: 'horarios', times: [toTime(at)], last_slot: t.last_slot }, now);
}
