'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRows } from '@/lib/hooks';
import { avg, fmt, today } from '@/lib/dates';
import { STATUS } from '@/lib/constants';
import { Filter, match, TagPicker } from '@/components/Tags';
import { ReminderBox } from '@/components/Reminders';
import CatalogSearch from '@/components/CatalogSearch';
import { AutoText, Cover, Empty, Icon, PageHead, Seg, Sheet, Stars, UploadButton, ConfirmButton, Bar } from '@/components/ui';


export default function Livros() {
  const [books, B] = useRows('books', { order: 'created_at' });
  const [cols, C] = useRows('book_collections', { order: 'created_at' });
  const [logs] = useRows('reading_logs', { gte: { day: `${new Date().getFullYear()}-01-01` }, order: 'day' });
  const [tab, setTab] = useState('lendo');
  const [add, setAdd] = useState(false);
  const [colOpen, setColOpen] = useState(null);
  const [f, setF] = useState({ q: '', tag: '' });
  const [min, setMin] = useState(0);
  const [sort, setSort] = useState('recentes');
  const y = String(new Date().getFullYear());

  const list = useMemo(() => (books || []).filter((b) => tab === 'todos' || (tab === 'fav' ? b.favorite : b.status === tab)).filter((b) => (+b.rating || 0) >= min && match(f, b.tags, b.title, b.author, b.review))
    .sort((a, b) => (sort === 'nota' ? (+b.rating || 0) - (+a.rating || 0) : sort === 'titulo' ? a.title.localeCompare(b.title) : 0)), [books, tab, f, min, sort]);
  const readYear = (books || []).filter((b) => b.status === 'lido' && (b.finished || '').startsWith(y)).length;
  const pagesYear = (logs || []).reduce((a, l) => a + l.pages, 0);
  const rated = (books || []).filter((b) => b.rating).map((b) => +b.rating);

  return (
    <div className="stack">
      <PageHead title="Livros" sub="Sua estante, suas notas e suas séries">
        <button className="btn" onClick={() => setAdd(true)}><Icon name="plus" size={18} /> Livro</button>
      </PageHead>
      <section className="card stat">
        <div><b>{readYear}</b>lidos em {y}</div>
        <div><b>{pagesYear.toLocaleString('pt-BR')}</b>páginas em {y}</div>
        <div><b>{(books || []).filter((b) => b.status === 'lendo').length}</b>lendo agora</div>
        <div><b>{fmt(avg(rated))}</b>nota média</div>
      </section>
      <Seg value={tab} onChange={setTab} options={[...STATUS.slice(0, 3), ['fav', 'Favoritos'], ['todos', 'Todos'], ['colecoes', 'Coleções']]} />

      {tab === 'colecoes' ? (
        <>
          <button className="btn ghost" style={{ alignSelf: 'start' }} onClick={() => setColOpen('new')}><Icon name="plus" size={18} /> Nova coleção</button>
          {cols && cols.length === 0 && <Empty icon="book">Agrupe livros de uma série ou tema, dê uma nota geral e escreva sobre a série inteira.</Empty>}
          <div className="grid-cards">
            {(cols || []).map((c) => {
              const bs = (books || []).filter((b) => b.collection_id === c.id);
              const done = bs.filter((b) => b.status === 'lido').length;
              return (
                <button key={c.id} className="card" style={{ textAlign: 'left', height: 'auto' }} onClick={() => setColOpen(c.id)}>
                  <div className="row nowrap" style={{ gap: 6 }}>{bs.slice(0, 4).map((b) => <div key={b.id} style={{ width: 54 }}><Cover path={b.cover_path} title={b.title} /></div>)}</div>
                  <h3 style={{ marginTop: 12 }}>{c.name}</h3>
                  <p className="muted small">{bs.length} livros · {done} lidos{c.rating ? ` · nota ${fmt(c.rating)}` : ''}</p>
                  <div style={{ marginTop: 8 }}><Bar p={bs.length ? done / bs.length : 0} /></div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <Filter f={f} onChange={setF} placeholder="Título, autor ou resenha"><select value={min} onChange={(e) => setMin(+e.target.value)} aria-label="Avaliação"><option value={0}>Qualquer nota</option>{[5, 4, 3].map((n) => <option key={n} value={n}>{n === 5 ? '5 estrelas' : `${n} estrelas ou mais`}</option>)}</select><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordem"><option value="recentes">Mais recentes</option><option value="nota">Melhor nota</option><option value="titulo">Título</option></select></Filter>
          {books && list.length === 0 && <Empty icon="book">Nenhum livro aqui.</Empty>}
          <div className="grid-covers">
            {list.map((b) => (
              <Link key={b.id} href={`/livros/${b.id}`} className="book">
                <div className="tile-badge"><Cover path={b.cover_path} title={b.title} /><button type="button" className={'fav' + (b.favorite ? '' : ' off')} aria-pressed={!!b.favorite} aria-label={`${b.favorite ? 'Tirar dos favoritos' : 'Favoritar'}: ${b.title}`} onClick={(e) => { e.preventDefault(); B.update(b.id, { favorite: !b.favorite }); }}><Icon name="heart" size={16} fill={b.favorite} /></button></div>
                <b>{b.title}</b>
                <span className="muted">{b.author || ' '}</span>
                {b.status === 'lendo' && b.total_pages ? <Bar p={b.pages_read / b.total_pages} /> : null}
                {b.rating ? <Stars value={b.rating} size={14} /> : null}
              </Link>
            ))}
          </div>
        </>
      )}

      <ReminderBox kind="leitura" />
      <BookForm open={add} onClose={() => setAdd(false)} cols={cols || []} onSave={(v) => B.insert(v)} defaultStatus={STATUS.some((s) => s[0] === tab) ? tab : 'lendo'} />
      <CollectionSheet value={colOpen === 'new' ? 'new' : (cols || []).find((c) => c.id === colOpen) || null} onClose={() => setColOpen(null)} C={C} books={books || []} />
    </div>
  );
}

function BookForm({ open, onClose, cols, onSave, defaultStatus }) {
  const blank = { title: '', author: '', total_pages: '', status: '', collection_id: '', cover_path: null, tags: [], year: null, synopsis: null, source_ref: null };
  const [f, setF] = useState(blank);
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    const status = f.status || defaultStatus;
    onSave({ title: f.title.trim(), author: f.author.trim() || null, total_pages: +f.total_pages || null, status, collection_id: f.collection_id || null, cover_path: f.cover_path, tags: f.tags, year: f.year, synopsis: f.synopsis, source_ref: f.source_ref,
      started: status === 'lendo' ? today() : null, finished: status === 'lido' ? today() : null, pages_read: status === 'lido' ? +f.total_pages || 0 : 0 });
    setF(blank); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Novo livro">
      <form onSubmit={submit}>
        <CatalogSearch type="livro" onPick={(x) => setF((o) => ({ ...o, title: x.title, author: x.author || '', total_pages: x.total_pages || '', cover_path: x.cover, year: x.year, synopsis: x.synopsis, source_ref: x.ref }))} />
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <div style={{ width: 96, flex: 'none' }}><Cover path={f.cover_path} title={f.title || 'Capa'} /></div>
          <div style={{ flex: 1 }}>
            <label className="lbl" htmlFor="bt" style={{ marginTop: 0 }}>Título</label>
            <input id="bt" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <div style={{ marginTop: 10 }}><UploadButton folder="livros" onDone={(p) => setF({ ...f, cover_path: p })}><Icon name="camera" size={18} /> Capa</UploadButton></div>
          </div>
        </div>
        <label className="lbl" htmlFor="ba">Autor(a)</label>
        <input id="ba" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="bp">Páginas</label><input id="bp" type="number" min="1" inputMode="numeric" value={f.total_pages} onChange={(e) => setF({ ...f, total_pages: e.target.value })} /></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="bs">Situação</label><select id="bs" value={f.status || defaultStatus} onChange={(e) => setF({ ...f, status: e.target.value })}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        </div>
        {cols.length > 0 && <><label className="lbl" htmlFor="bc">Coleção / série</label><select id="bc" value={f.collection_id} onChange={(e) => setF({ ...f, collection_id: e.target.value })}><option value="">Nenhuma</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>}
        <TagPicker value={f.tags} onChange={(tags) => setF({ ...f, tags })} />
        <button className="btn full">Adicionar à estante</button>
      </form>
    </Sheet>
  );
}

function CollectionSheet({ value, onClose, C, books }) {
  const c = value && value !== 'new' ? value : null;
  const [name, setName] = useState('');
  const bs = c ? books.filter((b) => b.collection_id === c.id).sort((a, b) => (a.series_order || 99) - (b.series_order || 99)) : [];
  const avgBooks = avg(bs.filter((b) => b.rating).map((b) => +b.rating));
  return (
    <Sheet open={!!value} onClose={onClose} title={c ? c.name : 'Nova coleção'} wide={!!c}>
      {!c ? (
        <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; C.insert({ name: name.trim() }); setName(''); onClose(); }}>
          <label className="lbl" htmlFor="cn">Nome da coleção ou série</label>
          <input id="cn" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Corte de Espinhos e Rosas" />
          <p className="muted small" style={{ marginTop: 8 }}>Depois, abra cada livro e escolha esta coleção.</p>
          <button className="btn full">Criar coleção</button>
        </form>
      ) : (
        <div className="stack">
          <div className="row" style={{ gap: 10 }}>
            {bs.map((b) => <Link key={b.id} href={`/livros/${b.id}`} style={{ width: 86, textDecoration: 'none' }} onClick={onClose}><Cover path={b.cover_path} title={b.title} /><span className="small">{b.series_order ? `#${b.series_order} ` : ''}{b.title}</span></Link>)}
            {bs.length === 0 && <p className="muted small">Nenhum livro nesta coleção ainda.</p>}
          </div>
          <p className="muted small">Média das notas dos livros: <b>{fmt(avgBooks)}</b></p>
          <div><span className="lbl">Nota geral da série</span><Stars value={c.rating} onChange={(rating) => C.update(c.id, { rating })} /></div>
          <div><label className="lbl" htmlFor="cr">Comentário geral da série</label>
            <AutoText id="cr" rows={6} value={c.review} placeholder="O que você achou da série como um todo? Personagens, final, evolução…" onSave={(review) => C.update(c.id, { review })} /></div>
          <ConfirmButton onConfirm={() => { C.remove(c.id); onClose(); }}>Apagar coleção (os livros ficam)</ConfirmButton>
        </div>
      )}
    </Sheet>
  );
}
