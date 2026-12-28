import { admin, json } from '@/lib/server';
import { localNow } from '@/lib/due';
import { hairSchedule, HAIR } from '@/lib/hair';
import { actOf } from '@/lib/acts';
import { addDays, DOW, longDate, monthEnd, parse, weekStart, ymLabel } from '@/lib/dates';
import { CAL, resolveWidget } from '@/lib/widget';

export const dynamic = 'force-dynamic';
const n1 = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`);

/** Resumo de hoje para o widget do iPhone. Acesso só com o código secreto do perfil. */
export async function GET(req) {
  const url = new URL(req.url), token = url.searchParams.get('token') || '';
  if (!/^[a-f0-9]{24,64}$/.test(token)) return json({ error: 'Código do widget inválido.' }, 401);
  let db; try { db = admin(); } catch (e) { return json({ error: e.message }, 500); }
  const { data: p } = await db.from('profiles').select('*').eq('widget_token', token).maybeSingle();
  if (!p) return json({ error: 'Este widget foi desligado. Copie o código novo no app.' }, 401);

  // A chave de serviço ignora as regras de segurança, por isso todo filtro usa o id da pessoa.
  const { day } = localNow(url.searchParams.get('tz') || p.tz), q = (t) => db.from(t).select('*').eq('user_id', p.id);
  const [habits, logs, days, todos, study, water, goals, acts, hair, read] = (await Promise.all([
    q('habits').eq('archived', false).order('position'), q('habit_logs').eq('day', day), q('days').eq('day', day), q('todos').lte('day', day).eq('done', false), q('study_sessions').eq('day', day),
    q('water_logs').eq('day', day), q('activity_goals').order('created_at'), q('activities').gte('day', weekStart(day)).lte('day', day), q('hair_logs').order('day', { ascending: false }).limit(400), q('reading_logs').eq('day', day),
  ])).map((r) => r.data || []);
  const { data: fin } = await q('todos').eq('day', day).eq('done', true);

  const val = Object.fromEntries(logs.map((l) => [l.habit_id, +l.value]));
  const hs = habits.map((h) => { const v = val[h.id] || 0; return { t: h.kind === 'count' ? `${h.name} ${n1(v)}/${n1(+h.target)}` : h.name, done: h.kind === 'check' ? v > 0 : v >= +h.target }; });
  const open = todos.filter((t) => t.kind !== 'nota' && (t.day === day || (t.kind === 'tarefa' && p.auto_move))).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const ag = [...open, ...(fin || []).filter((t) => t.kind !== 'nota')], ml = water.reduce((a, w) => a + w.ml, 0), wg = p.water_goal_ml || 2000;
  const gs = goals.map((g) => { const n = acts.filter((a) => a.kind === g.kind).length; return { t: `${actOf(g.kind)[1]} ${n}/${g.per_week}`, done: n >= g.per_week, p: Math.min(1, n / g.per_week) }; });
  const log = hair.find((h) => h.day === day), sch = hairSchedule(p.hair_plan, hair, day, 30), nx = Object.keys(sch.next).sort()[0], hk = log?.kind || sch.next[day];
  const d = days[0], pages = read.reduce((a, r) => a + r.pages, 0), min = Math.round(study.reduce((a, s) => a + +s.minutes, 0)), done = (l) => l.filter((x) => x.done).length;
  const B = {
    agua: ['Água', `${n1(ml / 1000)} de ${n1(wg / 1000)} L`, Math.min(1, ml / wg)],
    habitos: ['Hábitos', `${done(hs)} de ${hs.length}`, hs.length ? done(hs) / hs.length : 0, hs, 'Crie um hábito no app'],
    agenda: ['Para fazer', ag.length ? `${ag.length - open.length} de ${ag.length}` : 'Livre', ag.length ? (ag.length - open.length) / ag.length : null, ag.map((t) => ({ t: (t.time ? t.time + ' ' : '') + t.title, done: t.done })), 'Nada marcado'],
    atividades: ['Atividades', gs.length ? `${done(gs)} de ${gs.length}` : 'Sem meta', gs.length ? gs.reduce((a, g) => a + g.p, 0) / gs.length : null, gs.map(({ t, done }) => ({ t, done }))],
    cabelo: ['Cabelo', hk ? `${HAIR[hk]?.[0]}${log ? ' ✓' : ' hoje'}` : nx ? `${HAIR[sch.next[nx]][0]} ${nx.slice(8)}/${nx.slice(5, 7)}` : 'Sem cronograma', null],
    humor: ['Humor', d?.mood ? ['', 'Muito mal', 'Mal', 'Ok', 'Bem', 'Ótimo'][d.mood] : 'Como você está?', null],
    leitura: ['Leitura', `${pages} ${pages === 1 ? 'página' : 'páginas'}`, null],
    estudo: ['Estudo', hm(min), null],
  };
  const all = Object.entries(B).map(([id, [title, value, pr, lines = [], empty]]) => ({ id, title, value, p: pr, lines: lines.slice(0, 12), empty })), { items, cal, medium, onAccent, ...style } = resolveWidget(p.widget, p.style);
  // campos do widget antigo, para quem ainda não trocou o código no Scriptable
  const old = { name: p.name, habits: habits.map((h, i) => ({ name: h.name, kind: h.kind, target: +h.target, unit: h.unit, value: val[h.id] || 0, done: hs[i].done })), done: done(hs), total: hs.length, mood: d?.mood || null, note: d?.note || null, todos: ag.map((t) => ({ title: t.title, done: t.done })), study_min: min };
  return json({ ...old, date: day, title: longDate(day).replace(/^./, (c) => c.toUpperCase()), style, all, blocks: [...items, 'agenda'].map((i) => all.find((b) => b.id === i)), ...(url.searchParams.get('v') === '2' ? await calendar() : {}) });

  /** Calendário do mês com ícones, próximos itens e números do dia. */
  async function calendar() {
    const ym = day.slice(0, 7), from = weekStart(ym + '-01'), to = addDays(weekStart(monthEnd(ym)), 6), R = (t) => q(t).gte('day', from).lte('day', to);
    const until = to > addDays(day, 21) ? to : addDays(day, 21);
    const [td, ac, fd, dy, wl, hl, rl, wt] = (await Promise.all([q('todos').gte('day', from).lte('day', until), R('activities'), R('food_logs'), R('days'), R('water_logs'), R('habit_logs'), R('reading_logs'), R('watch_logs')])).map((r) => r.data || []);
    const plan = hairSchedule(p.hair_plan, hair, day, 45), has = (l, k) => l.some((x) => x.day === k), sum = (l, k, f) => l.filter((x) => x.day === k).reduce((a, x) => a + (+x[f] || 0), 0);
    // tarefa atrasada que será remarcada aparece em hoje
    const at = (t) => (t.kind === 'tarefa' && !t.done && t.day < day && p.auto_move ? day : t.day), T = [...td, ...todos.filter((t) => t.day < from)].filter((t) => t.kind !== 'nota');
    const of = (k) => {
      const mine = T.filter((t) => at(t) === k), tk = mine.filter((t) => t.kind === 'tarefa'), d1 = dy.find((x) => x.day === k), hd = hair.some((h) => h.day === k), run = ac.filter((a) => a.day === k);
      const on = {
        compromisso: mine.some((t) => t.kind === 'compromisso'), tarefa: tk.length > 0, cabelo: hd || !!plan.next[k], atividade: run.length > 0, alimentacao: has(fd, k), humor: !!d1?.mood, agua: sum(wl, k, 'ml') >= wg,
        habitos: habits.length > 0 && habits.every((h) => (+hl.find((l) => l.habit_id === h.id && l.day === k)?.value || 0) >= (h.kind === 'check' ? 1 : +h.target)), leitura: has(rl, k), telas: sum(wt, k, 'minutes') > 0, diario: !!d1?.journal,
      };
      return cal.filter((c) => on[c]).map((c) => ({ icon: c === 'atividade' && run.every((a) => a.kind === 'corrida') ? 'corrida' : c, color: c === 'humor' ? ['', '#7f7bb5', '#5f95d8', '#d6a21c', '#ef86a4', '#ee4f86'][d1.mood] : CAL[c][1], soft: c === 'tarefa' ? tk.every((t) => t.done) : false }));
    };
    const weeks = []; for (let k = from; k <= to; k = addDays(k, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => { const x = addDays(k, i); return { day: x, n: +x.slice(8), today: x === day, past: x < day, out: x.slice(0, 7) !== ym, icons: of(x) }; }));
    const tom = addDays(day, 1), when = (k, t) => [k === day ? 'Hoje' : k === tom ? 'Amanhã' : `${DOW[parse(k).getDay()]} ${+k.slice(8)}`, t].filter(Boolean).join(' ');
    const next = [...T.filter((t) => !t.done && at(t) >= day).map((t) => ({ day: at(t), time: t.time || '', icon: t.kind, title: t.title })), ...Object.entries(plan.next).map(([k, v]) => ({ day: k, time: '', icon: 'cabelo', title: HAIR[v][0] }))]
      .sort((a, b) => a.day.localeCompare(b.day) || (a.time || '99').localeCompare(b.time || '99')).slice(0, 6).map((e) => ({ day: e.day, icon: e.icon, color: CAL[e.icon][1], title: e.title, when: when(e.day, e.time), today: e.day === day }));
    const X = { agua: ['agua', `${n1(ml / 1000)}L`, '/agua'], habitos: ['habitos', `${done(hs)}/${hs.length}`, '/habitos'], atividades: ['atividade', gs.length ? `${acts.length}/${goals.reduce((a, g) => a + g.per_week, 0)}` : String(acts.length), '/treino'], cabelo: ['cabelo', hk ? (log ? 'Feito' : 'Hoje') : nx ? `${+nx.slice(8)}/${+nx.slice(5, 7)}` : '–', '/cabelo'], humor: ['humor', d?.mood ? ['', 'M. mal', 'Mal', 'Ok', 'Bem', 'Ótimo'][d.mood] : '–', '/humor'], leitura: ['leitura', `${pages}p`, '/livros'], estudo: ['estudo', hm(min).replace(' min', 'm'), '/estudos'] };
    const prog = { cabelo: log ? 1 : 0, humor: d?.mood ? d.mood / 5 : 0, leitura: pages ? 1 : 0, estudo: min ? 1 : 0 };
    const stats = Object.entries(X).map(([id, [ic, short, path]]) => { const b = all.find((a) => a.id === id); return { id, icon: ic, short, path, title: b.title, value: b.value, p: b.p ?? prog[id], lines: b.lines, color: ic === 'estudo' ? '#4f7fd0' : CAL[ic][1] }; });
    const names = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], mes = ymLabel(ym).split(' ')[0];
    return { cal: { title: mes.replace(/^./, (c) => c.toUpperCase()), weeks }, next, stats, items, medium, onAccent, today: { n: +day.slice(8), dow: names[parse(day).getDay()], month: mes, long: `${names[parse(day).getDay()]}, ${+day.slice(8)}` } };
  }
}
