import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

const url = () => process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
export const json = (b, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'private, no-store' } });
/** Acesso de servidor: ignora as regras por pessoa, então todo filtro precisa do user_id. */
export function admin() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !url()) throw new Error('Faltam as chaves do Supabase na Vercel.');
  // sem cache: o Next guardaria as consultas do servidor
  return createClient(url(), key, { auth: { persistSession: false }, global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } });
}
export async function userOf(req) {
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!jwt) return null;
  const sb = createClient(url(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data } = await sb.auth.getUser(jwt);
  return data?.user || null;
}
/** Par de chaves dos avisos: criado uma única vez e guardado no banco. */
export async function vapid(db) {
  const read = async () => (await db.from('app_secrets').select('value').eq('key', 'vapid').maybeSingle()).data?.value;
  let v = await read();
  if (!v) {
    await db.from('app_secrets').insert({ key: 'vapid', value: JSON.stringify(webpush.generateVAPIDKeys()) }); // se dois criarem juntos, vale o primeiro
    v = await read();
  }
  if (!v) throw new Error('Não consegui preparar os avisos.');
  return JSON.parse(v);
}
export async function send(db, subs, msg) {
  const k = await vapid(db);
  webpush.setVapidDetails('https://meu-ano-murex.vercel.app', k.publicKey, k.privateKey);
  let ok = 0;
  await Promise.all(subs.map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 1800, urgency: 'high', timeout: 8000 }); ok++; }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint); // aparelho que saiu
      else console.error('aviso não enviado:', e.statusCode || e.message);
    }
  }));
  return ok;
}
