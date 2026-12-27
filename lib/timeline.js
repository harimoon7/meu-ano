'use client';
import { useMemo } from 'react';
import { useApp, useRows } from './hooks';
import { useDayData } from './dayData';
import { addDays, fmt, hm, today } from './dates';
import { areaMeta } from './constants';
import { actOf, foodOf, HAIR, hairSchedule, liters, WELL, wellAvg } from './health';

const MOOD = ['', 'Muito mal', 'Mal', 'Ok', 'Bem', 'Ótimo'];
/** Todas as áreas do planner: id → [nome, ícone, cor, tela] */
export const AREAS = {
  tarefas: ['Tarefas e agenda', 'check', '#6c7ae0', '/tarefas'], habitos: ['Hábitos', 'leaf', '#3fbf95', '/habitos'], agua: ['Água', 'drop', '#4fb0e8', '/agua'],
  atividades: ['Atividades', 'dumbbell', '#ff7a8a', '/treino'], alimentacao: ['Alimentação', 'food', '#ff8f5c', '/alimentacao'], cabelo: ['Cabelo', 'hair', '#9b7bff', '/cabelo'],
  humor: ['Humor e bem-estar', 'smile', '#ff6fa0', '/humor'], diario: ['Diário', 'pen', '#b48cf2', '/diario'], corpo: ['Peso e medidas', 'scale', '#8a94a6', '/corpo'],
  leitura: ['Leitura', 'book', '#e07a9a', '/livros'], telas: ['Filmes e séries', 'film', '#e0a92e', '/telas'], estudos: ['Estudos', 'cap', '#4f7fd0', '/estudos'],
};
const by = (rows) => { const m = {}; (rows || []).forEach((r) => { (m[r.day] ||= []).push(r); }); return m; };

/** Junta os registros de todas as áreas. at(dia) → { area: { short, p, items } } */
export function useTimeline(from, to) {
  const { profile } = useApp();
  const R = { gte: { day: from }, lte: { day: to }, order: 'day', asc: true };
  const D = useDayData(from, to);
  const [water] = useRows('water_logs', R), [acts] = useRows('activities', R), [food] = useRows('food_logs', R), [body] = useRows('body_logs', R);
  const [hair] = useRows('hair_logs', { order: 'day', asc: true }), [read] = useRows('reading_logs', R), [coms] = useRows('book_comments', R), [study] = useRows('study_sessions', R), [watch] = useRows('watch_logs', R);
  const [books] = useRows('books', { select: 'id,title,tags', order: 'title', asc: true }), [media] = useRows('media', { select: 'id,title,tags', order: 'title', asc: true }), [subs] = useRows('subjects', { select: 'id,name', order: 'name', asc: true });
  const ready = !D.loading && [water, acts, food, body, hair, read, coms, study, watch, books, media, subs].every(Boolean);
  const X = useMemo(() => ({ water: by(water), acts: by(acts), food: by(food), body: by(body), hair: by(hair), read: by(read), coms: by(coms), study: by(study), watch: by(watch),
    book: Object.fromEntries((books || []).map((b) => [b.id, b])), med: Object.fromEntries((media || []).map((b) => [b.id, b])), sub: Object.fromEntries((subs || []).map((b) => [b.id, b])), plan: hairSchedule(profile?.hair_plan, hair || [], today(), 70) }), [water, acts, food, body, hair, read, coms, study, watch, books, media, subs, profile?.hair_plan]);

  const at = (k) => {
    const o = {}, put = (a, short, p, items) => { if (items.length) o[a] = { short, p, items }; };
    const g = (n) => X[n][k] || [], past = k <= today();
    const td = D.todosOf(k), act = td.filter((t) => t.kind !== 'nota');
    put('tarefas', act.length ? `${act.filter((t) => t.done).length}/${act.length}` : 'nota', act.length ? act.filter((t) => t.done).length / act.length : 1, td.slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map((t) => ({ id: t.id, todo: t, time: t.time, title: t.title, sub: [t.kind !== 'tarefa' ? { compromisso: 'Compromisso', nota: 'Nota' }[t.kind] : null, t.list, t.note].filter(Boolean).join(' · '), tags: t.tags, done: t.kind === 'nota' ? undefined : t.done })));
    if (past && D.habits.length) { const hs = D.habits.filter((h) => D.value(h, k) > 0); put('habitos', `${D.doneCount(k)}/${D.habits.length}`, D.dayPct(k), hs.map((h) => ({ id: h.id, title: h.name, sub: h.kind === 'count' ? `${fmt(D.value(h, k), 0)} de ${h.target} ${h.unit || ''}` : h.area || '', done: D.hv(h, k) >= 1, color: areaMeta(h.area).color }))); }
    const ml = g('water').reduce((a, w) => a + w.ml, 0), goal = profile?.water_goal_ml || 2000;
    if (ml) put('agua', liters(ml).replace(' ', ''), Math.min(1, ml / goal), [{ id: 'w', title: `${liters(ml)} de água`, sub: ml >= goal ? 'Meta do dia batida' : `Meta: ${liters(goal)}` }]);
    put('atividades', String(g('acts').length), 1, g('acts').map((a) => ({ id: a.id, title: actOf(a.kind)[1], sub: [a.minutes ? hm(a.minutes) : null, a.distance_km ? `${fmt(+a.distance_km)} km` : null, a.note].filter(Boolean).join(' · '), tags: a.tags })));
    put('alimentacao', String(g('food').length), 0.6, g('food').map((f) => ({ id: f.id, time: f.time, title: f.title || foodOf(f.kind)[1], sub: [f.title ? foodOf(f.kind)[1] : null, (f.reasons || []).join(', '), f.note].filter(Boolean).join(' · '), tags: f.tags, color: foodOf(f.kind)[2] })));
    const h = g('hair')[0], pl = X.plan.next[k];
    if (h || pl) put('cabelo', HAIR[h?.kind || pl]?.[2] || '✓', h ? 1 : 0, [{ id: 'h', title: HAIR[h?.kind || pl]?.[0], sub: h ? [h.products, h.note].filter(Boolean).join(' · ') : X.plan.moved?.to === k ? 'Remarcado, ainda não feito' : 'Planejado', tags: h?.tags, done: !!h, color: HAIR[h?.kind || pl]?.[1] }]);
    const d = D.day(k), wa = wellAvg(d), hum = [];
    if (d.mood) hum.push({ id: 'm', title: MOOD[d.mood], sub: [d.energy ? `Energia ${d.energy}/5` : null, d.sleep_hours ? `${fmt(+d.sleep_hours)}h de sono` : null, (d.emotions || []).join(', '), d.note].filter(Boolean).join(' · '), tags: d.tags });
    if (wa) hum.push({ id: 'b', title: `Bem-estar ${fmt(wa)} de 5`, sub: WELL.filter(([w]) => d.wellbeing[w]).map(([w, l]) => `${l} ${d.wellbeing[w]}`).join(' · '), tags: d.tags });
    put('humor', d.mood ? 'face' : fmt(wa || 0), (d.mood || wa || 0) / 5, hum); if (o.humor) o.humor.mood = d.mood;
    if (d.journal || d.gratitude || d.learned) put('diario', '✓', 1, [{ id: 'j', title: 'Escreveu no diário', sub: profile?.diary_lock ? 'Protegido com senha' : (d.journal || d.gratitude || d.learned).slice(0, 140), secret: !!profile?.diary_lock }]);
    put('corpo', g('body')[0]?.weight ? fmt(+g('body')[0].weight) : '✓', 1, g('body').map((b) => ({ id: b.id, title: b.weight ? `${fmt(+b.weight)} kg` : 'Medidas registradas', sub: b.note || '' })));
    const pages = g('read').reduce((a, r) => a + r.pages, 0);
    put('leitura', pages ? `${pages}p` : '✓', 1, [...g('read').map((r) => ({ id: r.id, title: `${r.pages} páginas`, sub: X.book[r.book_id]?.title || '', tags: X.book[r.book_id]?.tags })), ...g('coms').map((c) => ({ id: c.id, title: `Comentou ${X.book[c.book_id]?.title || 'um livro'}`, sub: c.body, tags: X.book[c.book_id]?.tags }))]);
    const mins = g('watch').reduce((a, w) => a + w.minutes, 0), seen = g('watch').filter((w) => w.minutes > 0);
    if (mins > 0) put('telas', hm(mins), 1, seen.map((w) => ({ id: w.id, title: X.med[w.media_id]?.title || 'Título', sub: [w.episodes ? `${w.episodes} ${w.episodes === 1 ? 'episódio/filme' : 'episódios'}` : null, hm(w.minutes)].filter(Boolean).join(' · '), tags: X.med[w.media_id]?.tags })));
    const sm = g('study').reduce((a, s) => a + +s.minutes, 0);
    if (sm) put('estudos', hm(sm), 1, g('study').map((s) => ({ id: s.id, title: `Estudou ${hm(s.minutes)}`, sub: [X.sub[s.subject_id]?.name, s.note].filter(Boolean).join(' · ') })));
    return o;
  };
  return { ready, at, D };
}
export const range = (a, b) => { const o = []; for (let k = a; k <= b; k = addDays(k, 1)) o.push(k); return o; };
