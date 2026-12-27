'use client';
import { supabase } from './supabase';
import { useApp, useRows } from './hooks';

export const isWaterHabit = (h) => /^\s*[aá]gua/i.test(h.name);
export const isGymHabit = (h) => h.kind === 'check' && /academia|treino|muscula/i.test(h.name);
const cups = (h, total, goal) => Math.min(+h.target, Math.floor((total / goal) * +h.target + 1e-6));

/** Mantém o hábito do dia (e o widget) igual ao que foi registrado nas telas de Água e Treino. */
export async function syncHabit(uid, day, test, value) {
  const { data } = await supabase.from('habits').select('*').eq('archived', false);
  const h = (data || []).find(test);
  if (h) await supabase.from('habit_logs').upsert({ user_id: uid, habit_id: h.id, day, value: value(h) }, { onConflict: 'habit_id,day' });
}

/** Água de um dia. onChange (opcional) atualiza o hábito que já está na tela. */
export function useWater(day, onChange) {
  const { user, profile, toast } = useApp();
  const [rows, W] = useRows('water_logs', { eq: { day }, order: 'created_at', asc: true });
  const goal = profile?.water_goal_ml || 2000;
  const total = (rows || []).reduce((a, r) => a + r.ml, 0);
  const sync = (t) => (onChange ? onChange((h) => cups(h, t, goal)) : syncHabit(user.id, day, isWaterHabit, (h) => cups(h, t, goal)));
  const add = async (ml) => { if (!(ml > 0)) return; if (await W.insert({ day, ml: Math.round(ml) })) sync(total + Math.round(ml)); };
  const remove = async (r) => { if (String(r.id).startsWith('tmp-')) return toast('Espere salvar e tente de novo.'); await W.remove(r.id); sync(total - r.ml); };
  return { rows: rows || [], ready: !!rows, total, goal, add, remove, undo: () => rows?.length && remove(rows[rows.length - 1]) };
}
export const liters = (ml) => (ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' L';

export { ACTS, actOf } from './acts';
export * from './hair';

/* ---------- alimentação ---------- */
export const FOODS = [['fastfood', 'Fast-food', '#ff8f5c'], ['doce', 'Doce', '#ff6f9a'], ['refri', 'Refrigerante', '#9b7bff'], ['fritura', 'Fritura', '#e0a92e'], ['salgadinho', 'Salgadinho', '#4fb0e8'], ['delivery', 'Delivery', '#3fbf95'], ['alcool', 'Bebida alcoólica', '#8a94a6'], ['outro', 'Outro', '#c9a0ff']];
export const foodOf = (k) => FOODS.find((f) => f[0] === k) || FOODS[FOODS.length - 1];
export const REASONS = ['Vontade', 'Fome', 'Pressa', 'Ansiedade', 'Tédio', 'Passeio', 'Comemoração', 'Sem comida em casa'];

/* ---------- bem-estar psicológico ---------- */
export const WELL = [['calma', 'Calma', 'Muito ansiosa', 'Muito calma'], ['leveza', 'Leveza', 'Muito estressada', 'Muito leve'], ['motivacao', 'Motivação', 'Nenhuma', 'Muita'], ['autoestima', 'Autoestima', 'Baixa', 'Alta'], ['foco', 'Foco', 'Disperso', 'Afiado'], ['conexao', 'Conexão com pessoas', 'Isolada', 'Acolhida']];
export const wellAvg = (d) => { const v = WELL.map(([k]) => d?.wellbeing?.[k]).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
