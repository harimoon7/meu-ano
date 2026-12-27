import { admin, json, userOf, vapid } from '@/lib/server';
export const dynamic = 'force-dynamic';
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

export async function GET(req) {
  if (!(await userOf(req))) return json({ error: 'Entre na sua conta.' }, 401);
  try { return json({ key: (await vapid(admin())).publicKey }); } catch (e) { console.error(e.message); return json({ error: 'Os avisos ainda não estão configurados.' }, 500); }
}
export async function POST(req) {
  const user = await userOf(req);
  if (!user) return json({ error: 'Entre na sua conta.' }, 401);
  const b = await req.json().catch(() => ({}));
  let host = ''; try { const u = new URL(b.endpoint); if (u.protocol === 'https:') host = u.hostname; } catch {}
  if (!HOSTS.test(host) || !b.keys?.p256dh || !b.keys?.auth) return json({ error: 'Este navegador não é compatível com os avisos.' }, 400);
  const { error } = await admin().from('push_subscriptions').upsert({ endpoint: b.endpoint, user_id: user.id, p256dh: b.keys.p256dh, auth: b.keys.auth }, { onConflict: 'endpoint' });
  return error ? json({ error: 'Não consegui ativar os avisos.' }, 500) : json({ ok: true });
}
export async function DELETE(req) {
  const user = await userOf(req);
  if (!user) return json({ error: 'Entre na sua conta.' }, 401);
  const b = await req.json().catch(() => ({}));
  await admin().from('push_subscriptions').delete().eq('user_id', user.id).eq('endpoint', String(b.endpoint || ''));
  return json({ ok: true });
}
