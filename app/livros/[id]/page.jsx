'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useApp, useRows } from '@/lib/hooks';
import { shortDate, today } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { STATUS } from '@/lib/constants';
import { removeFile } from '@/lib/storage';
import { syncHabit } from '@/lib/health';
import { TagPicker } from '@/components/Tags';
import CatalogSearch from '@/components/CatalogSearch';
import { AutoText, Bar, ConfirmButton, Cover, Icon, Seg, Sheet, Stars, UploadButton } from '@/components/ui';

export default function Livro() {
  const { id } = useParams();
  const router = useRouter();
  const { user, isPinned, togglePin } = useApp();
  const [rows, B] = useRows('books', { eq: { id } });
  const [cols] = useRows('book_collections', { order: 'name', asc: true });
  const [logs, L] = useRows('reading_logs', { eq: { book_id: id }, order: 'day' });
  const [pages, setPages] = useState('');
  const [find, setFind] = useState(false);
  const b = (rows || [])[0];

  if (!rows) return <p className="muted">Carregando…</p>;
  if (!b) return <p>Livro não encontrado. <Link href="/livros">Voltar</Link></p>;

  const up = (p) => B.update(b.id, p);
  const setStatus = (status) => up({ status, ...(status === 'lendo' && !b.started ? { started: today() } : {}), ...(status === 'lido' ? { finished: b.finished || today(), pages_read: b.total_pages || b.pages_read } : {}) });
  // hábito "Leitura" em páginas acompanha o que foi lido no dia, somando todos os livros
  const syncReading = async () => {
    const { data } = await supabase.from('reading_logs').select('pages').eq('day', today());
    syncHabit(user.id, today(), (h) => /^\s*(leitura|ler)\b/i.test(h.name), (h) => { const p = (data || []).reduce((a, r) => a + r.pages, 0); return h.kind === 'check' ? (p ? 1 : 0) : /p[aá]g/i.test(h.unit || '') ? p : p ? +h.target : 0; });
  };
  const logRead = (e) => {
    e.preventDefault();
    const n = parseInt(pages, 10); if (!n || n < 1) return;
    L.insert({ book_id: b.id, day: today(), pages: n }).then((r) => r && syncReading());
    const read = Math.min((b.pages_read || 0) + n, b.total_pages || Infinity);
    const finished = b.total_pages && read >= b.total_pages;
    up({ pages_read: read, ...(b.status === 'quero' ? { status: 'lendo', started: today() } : {}), ...(finished ? { status: 'lido', finished: today() } : {}) });
    setPages('');
  };

  return (
    <div className="stack">
      <Link href="/livros" className="link-btn" style={{ alignSelf: 'start', paddingLeft: 0 }}>← Estante</Link>
      <section className="detail-top">
        <div>
          <Cover path={b.cover_path} title={b.title} />
          <div className="row" style={{ marginTop: 10 }}>
            <UploadButton folder="livros" className="btn ghost sm" onDone={(p) => { const old = b.cover_path; up({ cover_path: p }); removeFile(old); }}><Icon name="camera" size={16} /> Trocar capa</UploadButton>
            <button className="btn ghost sm" onClick={() => setFind(true)}><Icon name="search" size={16} /> Buscar ficha</button>
          </div>
        </div>
        <div className="stack">
          <AutoText className="title-input" value={b.title} onSave={(title) => title.trim() && up({ title: title.trim() })} />
          <AutoText value={b.author} placeholder="Autor(a)" onSave={(author) => up({ author })} />
          <Seg value={b.status} onChange={setStatus} options={STATUS} />
          <div className="row">
            <Stars value={b.rating} onChange={(rating) => up({ rating })} />
          </div>
          <div className="row">
            <button className={'btn sm ' + (b.favorite ? '' : 'ghost')} onClick={() => up({ favorite: !b.favorite })}><Icon name="heart" size={16} fill={b.favorite} /> {b.favorite ? 'Favorito' : 'Favoritar'}</button>
            <button className="btn ghost sm" onClick={() => document.getElementById('comentarios')?.scrollIntoView()}><Icon name="pen" size={16} /> Comentar</button>
            <button className="btn ghost sm" onClick={() => togglePin('book', b.id)}><Icon name="pin" size={16} /> {isPinned('book', b.id) ? 'Desafixar do perfil' : 'Fixar no perfil'}</button>
          </div>
        </div>
      </section>

      {b.synopsis && <details className="card"><summary>Sinopse{b.year ? ` · publicado em ${b.year}` : ''}</summary><p style={{ marginTop: 10 }}>{b.synopsis}</p></details>}
      <Sheet open={find} onClose={() => setFind(false)} title="Buscar ficha do livro"><CatalogSearch type="livro" initial={b.title} onPick={(x) => { up({ author: b.author || x.author, total_pages: x.total_pages || b.total_pages, cover_path: b.cover_path || x.cover, year: x.year, synopsis: x.synopsis || b.synopsis, source_ref: x.ref }); setFind(false); }} /></Sheet>
      <section className="card" style={{ paddingTop: 4 }}><TagPicker value={b.tags || []} onChange={(tags) => up({ tags })} /></section>
      <Comments book={b} />
      <div className="grid2">
        <section className="card">
          <h2>Progresso</h2>
          <div className="row between" style={{ marginTop: 10 }}>
            <span><b>{b.pages_read || 0}</b> de </span>
            <input type="number" min="1" inputMode="numeric" value={b.total_pages || ''} onChange={(e) => up({ total_pages: +e.target.value || null })} placeholder="total" aria-label="Total de páginas" style={{ width: 110 }} />
            <span className="muted">páginas</span>
          </div>
          <div style={{ marginTop: 10 }}><Bar p={b.total_pages ? (b.pages_read || 0) / b.total_pages : 0} /></div>
          <form className="row nowrap" style={{ marginTop: 14 }} onSubmit={logRead}>
            <input type="number" min="1" inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="Páginas lidas hoje" aria-label="Páginas lidas hoje" />
            <button className="btn">Registrar</button>
          </form>
          <div className="row" style={{ marginTop: 12 }}>
            <label className="muted small" style={{ flex: 1 }}>Comecei<input type="date" value={b.started || ''} onChange={(e) => up({ started: e.target.value || null })} /></label>
            <label className="muted small" style={{ flex: 1 }}>Terminei<input type="date" value={b.finished || ''} onChange={(e) => up({ finished: e.target.value || null })} /></label>
          </div>
          {(logs || []).length > 0 && (
            <div style={{ marginTop: 14 }}>
              <span className="lbl">Registro de leitura</span>
              {(logs || []).slice(0, 12).map((l) => (
                <div key={l.id} className="todo"><span>{shortDate(l.day)} · <b>{l.pages}</b> páginas</span>
                  <button className="icon-btn" style={{ width: 34, minHeight: 34 }} aria-label="Apagar registro" onClick={() => { L.remove(l.id).then(() => l.day === today() && syncReading()); up({ pages_read: Math.max(0, (b.pages_read || 0) - l.pages) }); }}><Icon name="x" size={14} /></button></div>
              ))}
            </div>
          )}
        </section>
        <section className="card">
          <h2>Minha resenha</h2>
          <div style={{ marginTop: 10 }}><AutoText rows={9} value={b.review} placeholder="O que você sentiu? Frases marcantes, personagens, o final…" onSave={(review) => up({ review })} /></div>
          <label className="lbl" htmlFor="bc">Coleção / série</label>
          <div className="row nowrap">
            <select id="bc" value={b.collection_id || ''} onChange={(e) => up({ collection_id: e.target.value || null })}>
              <option value="">Nenhuma</option>{(cols || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {b.collection_id && <input type="number" min="1" style={{ width: 90 }} value={b.series_order || ''} onChange={(e) => up({ series_order: +e.target.value || null })} placeholder="nº" aria-label="Número na série" />}
          </div>
          <div style={{ marginTop: 18 }}><ConfirmButton onConfirm={() => { B.remove(b.id); removeFile(b.cover_path); router.push('/livros'); }}>Apagar livro</ConfirmButton></div>
        </section>
      </div>
    </div>
  );
}

const CK = [['comentario', 'Comentário'], ['frase', 'Frase marcante'], ['teoria', 'Teoria'], ['personagem', 'Personagem']];
function Comments({ book }) {
  const [rows, C] = useRows('book_comments', { eq: { book_id: book.id }, order: 'created_at' });
  const [f, setF] = useState({ kind: 'comentario', body: '', page: '' });
  const [show, setShow] = useState('');
  const list = (rows || []).filter((c) => !show || c.kind === show);
  const add = (e) => { e.preventDefault(); if (!f.body.trim()) return; C.insert({ book_id: book.id, day: today(), kind: f.kind, body: f.body.trim(), page: +f.page || null }); setF({ ...f, body: '', page: '' }); };
  return (
    <section className="card" id="comentarios"><h2>Comentários</h2>
      <form onSubmit={add} style={{ marginTop: 12 }}><div className="chips">{CK.map(([k, l]) => <button type="button" key={k} className={'chip' + (f.kind === k ? ' pink' : '')} aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{l}</button>)}</div>
        <textarea id="cb" rows={2} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="O que você quer guardar desta parte?" aria-label="Comentário" style={{ marginTop: 10 }} />
        <div className="row nowrap" style={{ marginTop: 8 }}><input type="number" min="1" inputMode="numeric" value={f.page} onChange={(e) => setF({ ...f, page: e.target.value })} placeholder="Página" aria-label="Página" style={{ width: 120 }} /><button className="btn">Comentar</button></div></form>
      {rows?.length > 3 && <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Mostrar" style={{ marginTop: 14 }}><option value="">Todos ({rows.length})</option>{CK.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
      {list.map((c) => <div key={c.id} className="todo" style={{ alignItems: 'flex-start' }}><span style={{ whiteSpace: 'pre-line' }}>{c.body}<br /><small className="muted">{[(CK.find((k) => k[0] === c.kind) || [])[1], c.page ? `p. ${c.page}` : null, shortDate(c.day)].filter(Boolean).join(' · ')}</small></span><ConfirmButton onConfirm={() => C.remove(c.id)}>Apagar</ConfirmButton></div>)}
    </section>
  );
}
