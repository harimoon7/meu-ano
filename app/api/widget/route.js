import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

/** Dados de hoje para o widget do iPhone (Scriptable). Acesso só com o token secreto do perfil. */
export async function GET(req) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token') || '';
  if (!/^[a-f0-9]{24,64}$/.test(token)) return json({ error: 'Endereço do widget inválido.' }, 401);
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sbUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !sbUrl) return json({ error: 'Faltam as chaves do Supabase na Vercel.' }, 500);

  let tz = url.searchParams.get('tz') || 'America/Sao_Paulo';
  let day;
  try { day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  catch { tz = 'America/Sao_Paulo'; day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }

  const sb = createClient(sbUrl, secret, { auth: { persistSession: false } });
  const { data: p } = await sb.from('profiles').select('id,name').eq('widget_token', token).maybeSingle();
  if (!p) return json({ error: 'Endereço do widget não encontrado. Gere um novo no perfil.' }, 401);

  // A chave de serviço ignora as regras de segurança, por isso todo filtro usa o id da pessoa.
  const uid = p.id;
  const [habits, logs, days, todos, study] = await Promise.all([
    sb.from('habits').select('id,name,kind,target,unit').eq('user_id', uid).eq('archived', false).order('position'),
    sb.from('habit_logs').select('habit_id,value').eq('user_id', uid).eq('day', day),
    sb.from('days').select('mood,note').eq('user_id', uid).eq('day', day).maybeSingle(),
    sb.from('todos').select('title,done').eq('user_id', uid).eq('day', day).order('created_at'),
    sb.from('study_sessions').select('minutes').eq('user_id', uid).eq('day', day),
  ]);

  const val = {};
  (logs.data || []).forEach((l) => { val[l.habit_id] = +l.value; });
  const hs = (habits.data || []).map((h) => {
    const v = val[h.id] || 0;
    return { name: h.name, kind: h.kind, target: +h.target, unit: h.unit, value: v, done: h.kind === 'check' ? v > 0 : v >= +h.target };
  });

  return json({
    name: p.name,
    date: day,
    habits: hs,
    done: hs.filter((h) => h.done).length,
    total: hs.length,
    mood: days.data?.mood || null,
    note: days.data?.note || null,
    todos: todos.data || [],
    study_min: Math.round((study.data || []).reduce((a, s) => a + +s.minutes, 0)),
  });
}
