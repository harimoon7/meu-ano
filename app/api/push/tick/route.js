import { timingSafeEqual } from 'crypto';
import { admin, json, send } from '@/lib/server';
import { dueSlot, dueTodo, localNow } from '@/lib/due';
import { hairSchedule, HAIR } from '@/lib/hair';
import { actOf } from '@/lib/acts';
import { addDays, MES, weekStart } from '@/lib/dates';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const URLS = { agua: '/agua', cabelo: '/cabelo', atividade: '/treino', humor: '/humor', leitura: '/livros', habitos: '/habitos', tarefas: '/tarefas', alimentacao: '/alimentacao', corpo: '/corpo', estudo: '/estudos', diario: '/diario' };
const L = (ml) => (ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' L';

/** Texto do aviso conforme o que já foi feito. null = não precisa avisar. */
async function compose(db, r, p, now) {
  const q = async (t, f) => { const { data, error } = await f(db.from(t).select('*').eq('user_id', r.user_id)); if (error) throw error; return data; };
  if (r.kind === 'agua') {
    const ml = (await q('water_logs', (x) => x.eq('day', now.day))).reduce((a, w) => a + w.ml, 0), goal = p.water_goal_ml || 2000;
    return ml >= goal ? null : `Você bebeu ${L(ml)} de ${L(goal)}. Hora de mais um copo.`;
  }
  if (r.kind === 'cabelo') {
    const s = hairSchedule(p.hair_plan, await q('hair_logs', (x) => x), now.day, 1), k = s.next[now.day];
    return k ? [`Hoje é dia de ${HAIR[k][0].toLowerCase()}.`, s.moved?.to === now.day ? 'Ficou do último dia de cuidado.' : null, p.hair_plan.products?.[k]].filter(Boolean).join(' ') : null;
  }
  if (r.kind === 'atividade') {
    const [goals, acts] = await Promise.all([q('activity_goals', (x) => x), q('activities', (x) => x.gte('day', weekStart(now.day)).lte('day', now.day))]);
    const left = goals.map((g) => [actOf(g.kind)[1], g.per_week - acts.filter((a) => a.kind === g.kind).length]).filter((x) => x[1] > 0);
    return !goals.length ? 'Que tal se movimentar hoje?' : left.length ? `Falta nesta semana: ${left.map(([l, n]) => `${l} ${n}×`).join(', ')}.` : null;
  }
  if (r.kind === 'humor') return (await q('days', (x) => x.eq('day', now.day)))[0]?.mood ? null : 'Como você está se sentindo hoje?';
  if (r.kind === 'leitura') return (await q('reading_logs', (x) => x.eq('day', now.day))).length ? null : 'Que tal algumas páginas agora?';
  if (r.kind === 'habitos') {
    const [hs, ls] = await Promise.all([q('habits', (x) => x.eq('archived', false)), q('habit_logs', (x) => x.eq('day', now.day))]);
    const left = hs.filter((h) => { const v = +ls.find((l) => l.habit_id === h.id)?.value || 0; return h.kind === 'check' ? v <= 0 : v < +h.target; });
    return left.length ? `Faltam hoje: ${left.map((h) => h.name).join(', ')}.` : null;
  }
  if (r.kind === 'tarefas') { const t = await q('todos', (x) => x.eq('done', false).eq('day', now.day)); return t.length ? `${t.length} para hoje: ${t.slice(0, 3).map((x) => x.title).join(', ')}${t.length > 3 ? '…' : ''}` : null; }
  return { corpo: 'Hora de registrar seu peso e suas medidas.', alimentacao: 'Registre como foi sua alimentação hoje.', estudo: 'Hora de estudar.', diario: 'Escreva sobre o seu dia.' }[r.kind] || 'Está na hora.';
}

/** Chamado a cada minuto pelo agendador do Supabase. */
export async function POST(req) {
  const db = admin();
  const { data: s } = await db.from('app_secrets').select('value').eq('key', 'cron').maybeSingle();
  const a = Buffer.from((req.headers.get('authorization') || '').replace(/^Bearer /, '')), b = Buffer.from(s?.value || '');
  if (!b.length || a.length !== b.length || !timingSafeEqual(a, b)) return json({ error: 'Não autorizado.' }, 401);

  const { data: subs } = await db.from('push_subscriptions').select('*');
  const ids = [...new Set((subs || []).map((x) => x.user_id))];
  if (!ids.length) return json({ sent: 0 });
  const [{ data: ps }, { data: rs }, { data: ts }] = await Promise.all([
    db.from('profiles').select('*').in('id', ids),
    db.from('reminders').select('*').eq('enabled', true).in('user_id', ids),
    db.from('todos').select('*').eq('remind', true).eq('done', false).in('user_id', ids),
  ]);
  let sent = 0;
  for (const p of ps || []) {
    const now = localNow(p.tz), mine = subs.filter((x) => x.user_id === p.id);
    // reserva o horário antes de enviar: duas chamadas juntas não mandam o mesmo aviso duas vezes
    // dia 1, às 10h: a retrospectiva do mês (ou do ano) que acabou, se houve registro. A chave única evita repetir.
    if (now.day.endsWith('-01') && now.min >= 600 && now.min < 606) try {
      const end = addDays(now.day, -1), yr = now.day.endsWith('-01-01'), k = yr ? end.slice(0, 4) : end.slice(0, 7), from = k.padEnd(10, '-01');
      const has = (await Promise.all(['days', 'habit_logs', 'activities', 'water_logs'].map((t) => db.from(t).select('id').eq('user_id', p.id).gte('day', from).lte('day', end).limit(1)))).some((r) => r.data?.length);
      if (has && !(await db.from('app_secrets').insert({ key: `retro:${p.id}:${k}`, value: '1' })).error) sent += await send(db, mine, { title: yr ? `Sua retrospectiva de ${k}` : `Seu mês de ${MES[+k.slice(5) - 1]}`, body: 'Ficou pronta. Toque para ver como foi.', url: `/retrospectiva?p=${k}`, tag: 'retro' });
    } catch (e) { console.error('retrospectiva:', e.message); }
    const claim = async (t, id, slot) => !!(await db.from(t).update({ last_slot: slot }).eq('id', id).lt('last_slot', slot).select('id')).data?.length;
    for (const r of (rs || []).filter((x) => x.user_id === p.id)) {
      const slot = dueSlot(r, now);
      if (!slot || !(await claim('reminders', r.id, slot))) continue;
      try { const body = await compose(db, r, p, now); if (body) sent += await send(db, mine, { title: r.title, body, url: URLS[r.kind] || '/', tag: r.id }); } catch (e) { console.error('aviso:', r.kind, e.message); }
    }
    for (const t of (ts || []).filter((x) => x.user_id === p.id && x.day && (x.day === now.day || (x.day < now.day && x.kind === 'tarefa' && p.auto_move)))) {
      const slot = dueTodo(t, now);
      if (!slot || !(await claim('todos', t.id, slot))) continue;
      sent += await send(db, mine, { title: t.title, body: [`${t.kind === 'compromisso' ? 'Compromisso' : 'Tarefa'} às ${t.time}`, t.note].filter(Boolean).join(' · '), url: '/planner', tag: t.id });
    }
  }
  return json({ sent });
}
