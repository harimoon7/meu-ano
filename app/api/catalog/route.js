import { createClient } from '@supabase/supabase-js';
import { details, searchBooks, searchScreens } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
const json = (b, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'private, no-store' } });

/** Busca automática de livros e telas. Só responde para quem está com a conta aberta. */
export async function GET(req) {
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!jwt) return json({ error: 'Entre na sua conta.' }, 401);
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.getUser(jwt);
  if (error || !data.user) return json({ error: 'Sua sessão expirou. Entre de novo.' }, 401);

  const p = new URL(req.url).searchParams, ref = p.get('ref'), q = (p.get('q') || '').trim().slice(0, 100);
  try {
    if (ref) { const item = await details(ref); return item ? json({ item }) : json({ error: 'Título não encontrado.' }, 404); }
    if (q.length < 2) return json({ results: [] });
    return json({ results: await (p.get('type') === 'livro' ? searchBooks(q) : searchScreens(q)) });
  } catch (e) {
    console.error('catálogo:', e.message);
    return json({ error: 'Os catálogos não responderam agora. Tente de novo ou preencha à mão.' }, 502);
  }
}
