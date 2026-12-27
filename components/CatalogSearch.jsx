'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { KINDS } from '@/lib/constants';
import { Cover, Icon } from './ui';

async function call(params) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch('/api/catalog?' + new URLSearchParams(params), { headers: { authorization: 'Bearer ' + data.session?.access_token } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'A busca falhou. Tente de novo.');
  return j;
}
const facts = (x, book) => (book
  ? [x.author, x.year, x.total_pages ? `${x.total_pages} páginas` : 'sem nº de páginas']
  : [(KINDS.find((k) => k[0] === x.kind) || [])[1], x.year, x.country, x.kind !== 'filme' && x.episodes_total ? `${x.episodes_total} ep` : null, x.ep_minutes ? `${x.ep_minutes} min` : null]).filter(Boolean).join(' · ');

/** Busca pelo título e devolve a ficha pronta (capa, páginas, episódios, minutos). */
export default function CatalogSearch({ type, onPick, initial = '' }) {
  const book = type === 'livro';
  const [q, setQ] = useState(initial);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState('');
  const turn = useRef(0);

  useEffect(() => {
    const n = ++turn.current, t = q.trim();
    setErr('');
    if (t.length < 2) { setRes(null); setBusy(null); return; }
    const timer = setTimeout(async () => {
      setBusy('q');
      try { const r = await call({ type, q: t }); if (n === turn.current) setRes(r.results); }
      catch (e) { if (n === turn.current) { setErr(e.message); setRes(null); } }
      finally { if (n === turn.current) setBusy(null); }
    }, 450);
    return () => clearTimeout(timer);
  }, [q, type]);

  const pick = async (x) => {
    const n = ++turn.current;
    let full = x;
    if (x.more) {
      setBusy(x.ref);
      try { full = { ...x, ...(await call({ ref: x.ref })).item }; } catch (e) { if (n === turn.current) setErr('Trouxe só o básico: ' + e.message); }
      if (n !== turn.current) return;
      setBusy(null);
    }
    setRes(null); onPick(full);
  };

  return (
    <div className="cat">
      <label className="lbl" htmlFor="catq" style={{ marginTop: 0 }}>Buscar pelo título</label>
      <div className="cat-in"><Icon name="search" size={18} /><input id="catq" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder={book ? 'Título, autor ou ISBN' : 'Filme, série, anime ou dorama'} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} /></div>
      <div aria-live="polite">
        {busy === 'q' && <p className="muted small" style={{ marginTop: 8 }}>Buscando…</p>}
        {err && <p className="form-msg">{err}</p>}
        {res && res.length === 0 && !busy && <p className="muted small" style={{ marginTop: 8 }}>Não achei esse título. Tente o nome original ou preencha abaixo.</p>}
      </div>
      {res && res.length > 0 && (
        <div className="cat-list">
          {res.map((x) => (
            <button type="button" key={x.ref} onClick={() => pick(x)} disabled={!!busy && busy !== 'q'}>
              <span className="cat-cover"><Cover path={x.cover} title={x.title} /></span>
              <span><b>{x.title}</b><small className="muted">{busy === x.ref ? 'Trazendo a ficha…' : facts(x, book)}</small></span>
            </button>
          ))}
        </div>
      )}
      <p className="muted small cat-src">{book ? 'Fontes: Open Library e Google Books.' : 'Fontes: TMDB, TVmaze, AniList e Wikidata. Este app usa a API do TMDB, mas não é endossado pelo TMDB.'}</p>
    </div>
  );
}
