'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useApp, useRows } from '@/lib/hooks';
import { shortDate, today } from '@/lib/dates';
import { KINDS, MSTATUS } from '@/lib/constants';
import { removeFile } from '@/lib/storage';
import { AutoText, CharAvatar, ConfirmButton, Cover, Empty, Icon, Img, Lightbox, Seg, Sheet, Stars, UploadButton } from '@/components/ui';

export default function Tela() {
  const { id } = useParams();
  const router = useRouter();
  const { isPinned, togglePin } = useApp();
  const [rows, M] = useRows('media', { eq: { id } });
  const m = (rows || [])[0];
  const [tab, setTab] = useState('sobre');
  useEffect(() => { const h = window.location.hash.slice(1); if (['sobre', 'episodios', 'personagens', 'imagens'].includes(h)) setTab(h); }, []);

  if (!rows) return <p className="muted">Carregando…</p>;
  if (!m) return <p>Não encontrado. <Link href="/telas">Voltar</Link></p>;
  const up = (p) => M.update(m.id, p);
  const tabs = [['sobre', 'Sobre'], ...(m.kind === 'filme' ? [] : [['episodios', 'Episódios']]), ['personagens', 'Personagens'], ['imagens', 'Imagens e cenários']];

  return (
    <div className="stack">
      <Link href="/telas" className="link-btn" style={{ alignSelf: 'start', paddingLeft: 0 }}>← Filmes e séries</Link>
      <section className="detail-top">
        <div>
          <Cover path={m.cover_path} title={m.title} />
          <div style={{ marginTop: 10 }}><UploadButton folder="telas" className="btn ghost sm" onDone={(p) => { const old = m.cover_path; up({ cover_path: p }); removeFile(old); }}><Icon name="camera" size={16} /> Trocar pôster</UploadButton></div>
        </div>
        <div className="stack">
          <AutoText className="title-input" value={m.title} onSave={(title) => title.trim() && up({ title: title.trim() })} />
          <div className="row nowrap">
            <select value={m.kind} onChange={(e) => up({ kind: e.target.value })} aria-label="Tipo">{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <input type="number" inputMode="numeric" value={m.year || ''} onChange={(e) => up({ year: +e.target.value || null })} placeholder="Ano" aria-label="Ano" style={{ width: 100 }} />
          </div>
          <AutoText value={m.platform} placeholder="Onde assiste" onSave={(platform) => up({ platform })} />
          <Seg value={m.status} onChange={(status) => up({ status })} options={MSTATUS} />
          <Stars value={m.rating} onChange={(rating) => up({ rating })} />
          <div className="row">
            <button className={'btn sm ' + (m.favorite ? '' : 'ghost')} onClick={() => up({ favorite: !m.favorite })}><Icon name="heart" size={16} fill={m.favorite} /> {m.favorite ? 'Favorito' : 'Favoritar'}</button>
            <button className="btn ghost sm" onClick={() => togglePin('media', m.id)}><Icon name="pin" size={16} /> {isPinned('media', m.id) ? 'Desafixar do perfil' : 'Fixar no perfil'}</button>
          </div>
        </div>
      </section>

      <Seg value={tab} onChange={(t) => { setTab(t); history.replaceState(null, '', '#' + t); }} options={tabs} />

      {tab === 'sobre' && (
        <div className="grid2">
          <section className="card"><h2>Minha resenha</h2><div style={{ marginTop: 10 }}><AutoText rows={10} value={m.review} placeholder="O que achou? Roteiro, trilha, o que te marcou…" onSave={(review) => up({ review })} /></div></section>
          <section className="card"><h2>Cenários</h2><div style={{ marginTop: 10 }}><AutoText rows={6} value={m.scenery} placeholder="Lugares, ambientação, fotografia, aquele cenário que você amou…" onSave={(scenery) => up({ scenery })} /></div>
            <p className="muted small" style={{ marginTop: 10 }}>Fotos dos cenários ficam na aba Imagens e cenários.</p>
            <div style={{ marginTop: 18 }}><ConfirmButton onConfirm={() => { M.remove(m.id); removeFile(m.cover_path); router.push('/telas'); }}>Apagar da lista</ConfirmButton></div>
          </section>
        </div>
      )}
      {tab === 'episodios' && <Episodes mediaId={m.id} />}
      {tab === 'personagens' && <Characters mediaId={m.id} />}
      {tab === 'imagens' && <Images mediaId={m.id} />}
    </div>
  );
}

function Episodes({ mediaId }) {
  const [eps, E] = useRows('media_episodes', { eq: { media_id: mediaId }, order: 'number', asc: true });
  const [edit, setEdit] = useState(null);
  const seasons = useMemo(() => { const s = {}; (eps || []).forEach((e) => { (s[e.season] = s[e.season] || []).push(e); }); return Object.entries(s).sort((a, b) => a[0] - b[0]); }, [eps]);
  const next = () => { const l = (eps || []).slice().sort((a, b) => a.season - b.season || a.number - b.number).pop(); return { season: l?.season || 1, number: (l?.number || 0) + 1 }; };
  const cur = edit && edit !== 'new' ? (eps || []).find((e) => e.id === edit) : null;
  return (
    <section className="card">
      <div className="row between"><h2>Episódios</h2><button className="btn sm" onClick={() => setEdit('new')}><Icon name="plus" size={16} /> Episódio</button></div>
      {eps && eps.length === 0 && <Empty icon="film">Registre o episódio que acabou de ver, com nota e comentário.</Empty>}
      {seasons.map(([s, list]) => (
        <div key={s} style={{ marginTop: 14 }}>
          <span className="lbl">Temporada {s}</span>
          {list.map((e) => (
            <button key={e.id} className="entry" onClick={() => setEdit(e.id)}>
              <b style={{ textTransform: 'none' }}>Ep. {e.number}{e.title ? ` · ${e.title}` : ''}{e.rating ? ` · ${String(e.rating).replace('.', ',')}★` : ''}</b>
              {e.review ? <span>{e.review}</span> : <span>{e.watched_on ? `Visto em ${shortDate(e.watched_on)}` : 'Sem comentário'}</span>}
            </button>
          ))}
        </div>
      ))}
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={cur ? `T${cur.season} · Ep. ${cur.number}` : 'Novo episódio'}>
        {edit === 'new' ? <NewEp init={next()} onSave={(v) => { E.insert({ ...v, media_id: mediaId }); setEdit(null); }} /> : cur && (
          <div className="stack">
            <div className="row nowrap">
              <label className="muted small" style={{ flex: 1 }}>Temporada<input type="number" value={cur.season} onChange={(e) => E.update(cur.id, { season: +e.target.value || 1 })} /></label>
              <label className="muted small" style={{ flex: 1 }}>Episódio<input type="number" value={cur.number} onChange={(e) => E.update(cur.id, { number: +e.target.value || 1 })} /></label>
            </div>
            <AutoText value={cur.title} placeholder="Título do episódio" onSave={(title) => E.update(cur.id, { title })} />
            <Stars value={cur.rating} onChange={(rating) => E.update(cur.id, { rating })} />
            <AutoText rows={6} value={cur.review} placeholder="O que aconteceu, o que você sentiu…" onSave={(review) => E.update(cur.id, { review })} />
            <ConfirmButton onConfirm={() => { E.remove(cur.id); setEdit(null); }}>Apagar episódio</ConfirmButton>
          </div>
        )}
      </Sheet>
    </section>
  );
}

function NewEp({ init, onSave }) {
  const [f, setF] = useState({ ...init, title: '', rating: 0, review: '' });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ season: +f.season || 1, number: +f.number || 1, title: f.title.trim() || null, rating: f.rating || null, review: f.review.trim() || null, watched_on: today() }); }}>
      <div className="row nowrap">
        <label className="muted small" style={{ flex: 1 }}>Temporada<input type="number" inputMode="numeric" value={f.season} onChange={(e) => setF({ ...f, season: e.target.value })} /></label>
        <label className="muted small" style={{ flex: 1 }}>Episódio<input type="number" inputMode="numeric" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></label>
      </div>
      <label className="lbl" htmlFor="et">Título (opcional)</label>
      <input id="et" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <span className="lbl">Nota</span><Stars value={f.rating} onChange={(rating) => setF({ ...f, rating })} />
      <label className="lbl" htmlFor="er">Comentário</label>
      <textarea id="er" rows={4} value={f.review} onChange={(e) => setF({ ...f, review: e.target.value })} />
      <button className="btn full">Salvar episódio</button>
    </form>
  );
}

function Characters({ mediaId }) {
  const { isPinned, togglePin } = useApp();
  const [chars, C] = useRows('media_characters', { eq: { media_id: mediaId }, order: 'created_at', asc: true });
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState('');
  const cur = (chars || []).find((c) => c.id === edit);
  return (
    <section className="card">
      <h2>Personagens</h2>
      <form className="row nowrap" style={{ marginTop: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!name.trim()) return; const c = await C.insert({ media_id: mediaId, name: name.trim() }); setName(''); if (c) setEdit(c.id); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do personagem" aria-label="Nome do personagem" />
        <button className="btn">Adicionar</button>
      </form>
      {(chars || []).map((c) => (
        <button key={c.id} className="char" style={{ width: '100%', textAlign: 'left', height: 'auto', padding: '12px 0' }} onClick={() => setEdit(c.id)}>
          <CharAvatar c={c} />
          <div>
            <b>{c.name}</b> {c.favorite && <Icon name="heart" size={14} fill style={{ color: 'var(--pink-d)', verticalAlign: '-2px' }} />}
            {c.rating ? <Stars value={c.rating} size={14} /> : null}
            {c.review && <p className="muted small" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.review}</p>}
          </div>
        </button>
      ))}
      <Sheet open={!!cur} onClose={() => setEdit(null)} title={cur?.name || ''}>
        {cur && (
          <div className="stack">
            <div className="row"><CharAvatar c={cur} size={88} />
              <UploadButton folder="personagens" className="btn ghost sm" onDone={(p) => { const old = cur.image_path; C.update(cur.id, { image_path: p }); removeFile(old); }}><Icon name="camera" size={16} /> Foto</UploadButton></div>
            <AutoText value={cur.name} onSave={(n) => n.trim() && C.update(cur.id, { name: n.trim() })} />
            <Stars value={cur.rating} onChange={(rating) => C.update(cur.id, { rating })} />
            <AutoText rows={6} value={cur.review} placeholder="Resenha do personagem: personalidade, arco, cenas marcantes…" onSave={(review) => C.update(cur.id, { review })} />
            <div className="row">
              <button className={'btn sm ' + (cur.favorite ? '' : 'ghost')} onClick={() => C.update(cur.id, { favorite: !cur.favorite })}><Icon name="heart" size={16} fill={cur.favorite} /> {cur.favorite ? 'Favorito' : 'Favoritar'}</button>
              <button className="btn ghost sm" onClick={() => togglePin('character', cur.id)}><Icon name="pin" size={16} /> {isPinned('character', cur.id) ? 'Desafixar' : 'Fixar no perfil'}</button>
            </div>
            <ConfirmButton onConfirm={() => { C.remove(cur.id); removeFile(cur.image_path); setEdit(null); }}>Apagar personagem</ConfirmButton>
          </div>
        )}
      </Sheet>
    </section>
  );
}

function Images({ mediaId }) {
  const [imgs, I] = useRows('media_images', { eq: { media_id: mediaId }, order: 'created_at' });
  const [view, setView] = useState(null);
  return (
    <section className="card">
      <div className="row between"><h2>Imagens e cenários</h2>
        <UploadButton folder="telas" multiple className="btn sm" onDone={(paths) => paths.forEach((path) => I.insert({ media_id: mediaId, path }))}><Icon name="plus" size={16} /> Fotos ou GIFs</UploadButton></div>
      {imgs && imgs.length === 0 && <Empty icon="image">Guarde prints, cenários e GIFs favoritos.</Empty>}
      <div className="pics" style={{ marginTop: 14 }}>
        {(imgs || []).map((i) => (
          <figure key={i.id} style={{ margin: 0 }}>
            <Img path={i.path} onClick={() => setView(i.path)} alt={i.caption || ''} />
            <div className="row between nowrap" style={{ gap: 4 }}>
              <AutoText value={i.caption} placeholder="Legenda" onSave={(caption) => I.update(i.id, { caption })} />
              <ConfirmButton onConfirm={() => { I.remove(i.id); removeFile(i.path); }}>×</ConfirmButton>
            </div>
          </figure>
        ))}
      </div>
      <Lightbox path={view} onClose={() => setView(null)} />
    </section>
  );
}
