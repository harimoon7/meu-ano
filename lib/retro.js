// Retrospectiva: transforma os registros de um período em números e destaques. Sem tela e sem banco, para poder testar.
import { addDays, addMonth, MES, monthEnd, parse, weekStart, avg } from './dates';
import { WELL } from './well';

export const MOMENT = 'Momento especial'; // etiqueta usada em days.tags
export const TABLES = { days: 'days', todos: 'todos', water: 'water_logs', acts: 'activities', food: 'food_logs', hair: 'hair_logs', body: 'body_logs', read: 'reading_logs', watch: 'watch_logs', study: 'study_sessions', hlogs: 'habit_logs' };

export const period = (key) => (key.length === 4 ? [`${key}-01-01`, `${key}-12-31`] : [`${key}-01`, monthEnd(key)]);
export const prevKey = (key) => (key.length === 4 ? String(+key - 1) : addMonth(key, -1));
/** Convite na tela Hoje: ano de 20/12 a 10/01; mês anterior do dia 1 ao 5. */
export function invite(t) {
  const y = +t.slice(0, 4), md = t.slice(5);
  if (md >= '12-20') return String(y);
  if (md <= '01-10') return String(y - 1);
  return +t.slice(8) <= 5 ? addMonth(t.slice(0, 7), -1) : null;
}

const sum = (l, f) => l.reduce((a, x) => a + (+f(x) || 0), 0);
const rank = (list) => { const m = {}; list.forEach(([k, v]) => { if (k) m[k] = (m[k] || 0) + v; }); return Object.entries(m).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };
/** Maior sequência de dias seguidos numa lista de dias. */
export function streak(days) {
  let best = 0, n = 0, last = null;
  for (const k of [...new Set(days)].sort()) { n = last && addDays(last, 1) === k ? n + 1 : 1; last = k; if (n > best) best = n; }
  return best;
}
const done = (h, v) => (h.kind === 'check' ? v > 0 : v >= (+h.target || 1));

/** D: linhas de cada tabela (podem ter dias de fora do período). Devolve só o que tem registro. */
export function retro(D, from, to, { habits = [], books = [], media = [], subjects = [], goals = [], wishes = [], posts = [], actGoals = [], waterGoal = 2000 } = {}) {
  const inn = (k) => k && k >= from && k <= to, X = {};
  for (const k of Object.keys(TABLES)) X[k] = (D[k] || []).filter((r) => inn(r.day));
  const name = (l, id, f = 'title') => l.find((x) => x.id === id)?.[f];
  const R = { from, to, on: {} }, mark = {}; // mark: dia → quantas áreas têm registro
  const put = (id, days) => { const u = [...new Set(days)]; R.on[id] = u.length; u.forEach((k) => { mark[k] = (mark[k] || 0) + 1; }); };

  const td = X.todos.filter((t) => t.done && t.kind !== 'nota'); put('tarefas', td.map((t) => t.day));
  R.tarefas = { done: td.length, moved: td.filter((t) => t.moved > 0).length };

  const H = Object.fromEntries(habits.map((h) => [h.id, h])), ok = X.hlogs.filter((l) => H[l.habit_id] && done(H[l.habit_id], +l.value)); put('habitos', ok.map((l) => l.day));
  const per = habits.map((h) => { const d = ok.filter((l) => l.habit_id === h.id).map((l) => l.day); return { name: h.name, days: d.length, streak: streak(d) }; }).filter((h) => h.days).sort((a, b) => b.days - a.days);
  R.habitos = { done: ok.length, top: per.slice(0, 5), streak: per.slice().sort((a, b) => b.streak - a.streak)[0] };

  const wd = {}; X.water.forEach((w) => { wd[w.day] = (wd[w.day] || 0) + w.ml; }); put('agua', Object.keys(wd));
  R.agua = { ml: sum(X.water, (w) => w.ml), days: Object.keys(wd).length, goal: Object.values(wd).filter((v) => v >= waterGoal).length };

  put('atividades', X.acts.map((a) => a.day));
  // semanas completas dentro do período em que todas as metas foram cumpridas
  let weeks = 0; if (actGoals.length) for (let k = weekStart(from) < from ? addDays(weekStart(from), 7) : from; addDays(k, 6) <= to; k = addDays(k, 7)) { const e = addDays(k, 6), l = X.acts.filter((a) => a.day >= k && a.day <= e); if (actGoals.every((g) => l.filter((a) => a.kind === g.kind).length >= g.per_week)) weeks++; }
  R.atividades = { n: X.acts.length, minutes: sum(X.acts, (a) => a.minutes), km: sum(X.acts, (a) => a.distance_km), kinds: rank(X.acts.map((a) => [a.kind, 1])), weeks };

  put('alimentacao', X.food.map((f) => f.day));
  R.alimentacao = { n: X.food.length, kinds: rank(X.food.map((f) => [f.kind, 1])), reasons: rank(X.food.flatMap((f) => (f.reasons || []).map((r) => [r, 1]))) };
  put('cabelo', X.hair.map((h) => h.day)); R.cabelo = { n: X.hair.filter((h) => h.kind !== 'lavagem').length, kinds: rank(X.hair.map((h) => [h.kind, 1])) };

  const md = X.days.filter((d) => d.mood), dist = [0, 0, 0, 0, 0, 0]; md.forEach((d) => dist[d.mood]++); put('humor', X.days.filter((d) => d.mood || Object.values(d.wellbeing || {}).some(Boolean)).map((d) => d.day));
  const good = md.filter((d) => d.mood >= 4);
  const by = {}; if (from.slice(0, 7) !== to.slice(0, 7)) md.forEach((d) => { (by[d.day.slice(5, 7)] ||= []).push(d.mood); }); else md.forEach((d) => { (by[parse(d.day).getDay()] ||= []).push(d.mood); });
  const best = Object.entries(by).filter((x) => x[1].length >= (from.slice(0, 7) !== to.slice(0, 7) ? 5 : 2)).sort((a, b) => avg(b[1]) - avg(a[1]));
  R.humor = { n: md.length, avg: avg(md.map((d) => d.mood)), dist, best: best.length > 1 ? (from.slice(0, 7) !== to.slice(0, 7) ? MES[+best[0][0] - 1] : ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][best[0][0]]) : null, emotions: rank(X.days.flatMap((d) => (d.emotions || []).map((e) => [e, 1]))), factors: rank(good.flatMap((d) => (d.factors || []).map((e) => [e, 1]))), sleep: avg(X.days.filter((d) => +d.sleep_hours).map((d) => +d.sleep_hours)), well: WELL.map(([k, l]) => { const v = X.days.map((d) => d.wellbeing?.[k]).filter(Boolean); return [l, avg(v), v.length]; }).filter((x) => x[2]) };
  const jr = X.days.filter((d) => d.journal || d.gratitude || d.learned); put('diario', jr.map((d) => d.day)); R.diario = { n: jr.length };

  const bw = X.body.filter((b) => +b.weight).sort((a, b) => a.day.localeCompare(b.day)); put('corpo', X.body.map((b) => b.day)); R.corpo = { n: X.body.length, first: bw.length > 1 ? +bw[0].weight : null, last: bw.length ? +bw[bw.length - 1].weight : null };

  const fin = books.filter((b) => b.status === 'lido' && inn(b.finished)); put('leitura', [...X.read.map((r) => r.day), ...fin.map((b) => b.finished)]);
  const pg = rank(X.read.map((r) => [r.book_id, r.pages]));
  R.leitura = { pages: sum(X.read, (r) => r.pages), books: fin.slice().sort((a, b) => (+b.rating || 0) - (+a.rating || 0) || (b.favorite - a.favorite)), top: pg.length ? [name(books, pg[0][0]), pg[0][1]] : null };
  const seen = media.filter((m) => m.status === 'visto' && inn(m.finished_on)); put('telas', [...X.watch.filter((w) => w.minutes > 0).map((w) => w.day), ...seen.map((m) => m.finished_on)]);
  const mt = rank(X.watch.map((w) => [w.media_id, w.minutes]));
  R.telas = { minutes: Math.max(0, sum(X.watch, (w) => w.minutes)), eps: Math.max(0, sum(X.watch, (w) => w.episodes)), done: seen.slice().sort((a, b) => (+b.rating || 0) - (+a.rating || 0)), top: mt.length ? [name(media, mt[0][0]), mt[0][1]] : null };
  put('estudos', X.study.map((s) => s.day)); const st = rank(X.study.map((s) => [s.subject_id, +s.minutes]));
  R.estudos = { minutes: sum(X.study, (s) => s.minutes), top: st.length ? [name(subjects, st[0][0], 'name'), st[0][1]] : null };

  R.metas = { done: goals.filter((g) => g.done).map((g) => g.title), total: goals.length };
  R.desejos = wishes.filter((w) => w.status === 'conquistado' && inn(w.achieved_on)).map((w) => w.title);
  R.fotos = posts.flatMap((p) => p.images || []);
  // dias marcados com a estrela; se não houver nenhum, os dias "Ótimo" que têm uma frase
  const star = X.days.filter((d) => (d.tags || []).includes(MOMENT)), great = md.filter((d) => d.mood === 5 && d.note);
  R.momentos = (star.length ? star : great).map((d) => ({ day: d.day, note: d.note, mood: d.mood })).sort((a, b) => a.day.localeCompare(b.day)); R.starred = star.length;

  const all = Object.keys(mark); R.dias = { n: all.length, streak: streak(all), mark, mood: Object.fromEntries(md.map((d) => [d.day, d.mood])) };
  R.total = Object.values(R.on).reduce((a, b) => a + b, 0) + R.metas.done.length + R.desejos.length + R.momentos.length + R.fotos.length;
  return R;
}
