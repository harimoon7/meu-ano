import { admin, json, send, userOf } from '@/lib/server';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  const user = await userOf(req);
  if (!user) return json({ error: 'Entre na sua conta.' }, 401);
  const db = admin(), { data } = await db.from('push_subscriptions').select('*').eq('user_id', user.id);
  if (!data?.length) return json({ error: 'Nenhum aparelho ativado.' }, 400);
  const sent = await send(db, data, { title: 'Meu Ano', body: 'Os avisos estão funcionando neste aparelho.', url: '/avisos', tag: 'teste' });
  return sent ? json({ sent }) : json({ error: 'O aviso não saiu. Desative e ative de novo.' }, 502);
}
