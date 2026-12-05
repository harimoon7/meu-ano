'use client';
import { useMemo } from 'react';
import { useApp, useRows } from './hooks';

/** Hábitos, registros, humor/diário e tarefas de um intervalo de dias. */
export function useDayData(from, to, { todos: withTodos = true } = {}) {
  const { user } = useApp();
  const [habits, H] = useRows('habits', { eq: { archived: false }, order: 'position', asc: true });
  const [logs, L] = useRows('habit_logs', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [days, D] = useRows('days', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [todos, T] = useRows('todos', { gte: { day: from }, lte: { day: to }, order: 'created_at', asc: true, skip: !withTodos });

  const logMap = useMemo(() => { const m = {}; (logs || []).forEach((l) => { m[l.habit_id + '|' + l.day] = l; }); return m; }, [logs]);
  const dayMap = useMemo(() => { const m = {}; (days || []).forEach((d) => { m[d.day] = d; }); return m; }, [days]);

  const value = (h, k) => +(logMap[h.id + '|' + k]?.value || 0);
  const hv = (h, k) => { const v = value(h, k); return h.kind === 'check' ? (v > 0 ? 1 : 0) : Math.min(v / (h.target || 1), 1); };
  const dayPct = (k) => { const hs = habits || []; return hs.length ? hs.reduce((a, h) => a + hv(h, k), 0) / hs.length : 0; };
  const doneCount = (k) => (habits || []).filter((h) => hv(h, k) >= 1).length;
  const setValue = (h, k, v) => L.upsert({ user_id: user.id, habit_id: h.id, day: k, value: Math.max(0, v) }, 'habit_id,day');
  const day = (k) => dayMap[k] || {};
  const saveDay = (k, patch) => D.upsert({ user_id: user.id, day: k, ...patch, updated_at: new Date().toISOString() }, 'user_id,day');
  const todosOf = (k) => (todos || []).filter((t) => t.day === k);

  return {
    loading: !habits || !logs || !days, habits: habits || [], H, logs: logs || [], days: days || [], todos: todos || [], T,
    value, hv, dayPct, doneCount, setValue, day, saveDay, todosOf,
  };
}
