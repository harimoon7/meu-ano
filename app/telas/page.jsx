'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRows } from '@/lib/hooks';
import { avg, fmt } from '@/lib/dates';
import { KINDS, MSTATUS } from '@/lib/constants';
import { CharAvatar, Cover, Empty, Icon, PageHead, Seg, Sheet, Stars, UploadButton } from '@/components/ui';

export default function Telas() {
  const [media, M] = useRows('media', { order: 'created_at' });
  const [chars] = useRows('media_characters', { eq: { favorite: true }, order: 'created_at' });
  const [kind, setKind] = useState('todos');
  const [st, setSt] = useState('todos');
  const [add, setAdd] = useState(false);

  const list = useMemo(() => (media || []).filter((m) => (kind === 'todos' || m.kind === kind) && (st === 'todos' || (st === 'fav' ? m.favorite : m.status === st))), [media, kind, st]);
  const all = media || [];

  return (
    <div className="stack">
      <PageHead title="Filmes, séries e animes" sub="Notas, resenhas, episódios, personagens e cenários">
        <button className="btn" onClick={() => setAdd(true)}><Icon name="plus" size={18} /> Adicionar</button>
      </PageHead>
      <section className="card stat">
        <div><b>{all.filter((m) => m.status === 'visto').length}</b>vistos</div>
        <div><b>{all.filter((m) => m.status === 'assistindo').length}</b>assistindo</div>
        <div><b>{all.filter((m) => m.favorite).length}</b>favoritos</div>
        <div><b>{fmt(avg(all.filter((m) => m.rating).map((m) => +m.rating)))}</b>nota média</div>
      </section>
      <Seg value={kind} onChange={setKind} options={[['todos', 'Tudo'], ...KINDS]} />
      <Seg value={st} onChange={setSt} options={[['todos', 'Todos'], ['fav', 'Favoritos'], ...MSTATUS.slice(0, 3)]} />

      {(chars || []).length > 0 && (
        <section className="card">
          <h3>Personagens favoritos</h3>
          <div className="pinned" style={{ marginTop: 12 }}>
            {chars.map((c) => (
              <Link key={c.id} href={`/telas/${c.media_id}#personagens`} style={{ textDecoration: 'none', textAlign: 'center' }}>
                <CharAvatar c={c} size={96} /><div className="small" style={{ fontWeight: 700, marginTop: 6 }}>{c.name}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {media && list.length === 0 && <Empty icon="film">Nada por aqui ainda. Adicione o que você está assistindo.</Empty>}
      <div className="grid-covers">
        {list.map((m) => (
          <Link key={m.id} href={`/telas/${m.id}`} className="book">
            <div className="tile-badge"><Cover path={m.cover_path} title={m.title} />{m.favorite && <span className="fav"><Icon name="heart" size={16} fill /></span>}</div>
            <b>{m.title}</b>
            <span className="muted">{(KINDS.find((k) => k[0] === m.kind) || [, 'Outro'])[1]}{m.year ? ` · ${m.year}` : ''}</span>
            {m.rating ? <Stars value={m.rating} size={14} /> : null}
          </Link>
        ))}
      </div>
      <MediaForm open={add} onClose={() => setAdd(false)} onSave={(v) => M.insert(v)} />
    </div>
  );
}

function MediaForm({ open, onClose, onSave }) {
  const blank = { title: '', kind: 'serie', status: 'assistindo', year: '', platform: '', cover_path: null };
  const [f, setF] = useState(blank);
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    onSave({ title: f.title.trim(), kind: f.kind, status: f.status, year: +f.year || null, platform: f.platform.trim() || null, cover_path: f.cover_path });
    setF(blank); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Adicionar">
      <form onSubmit={submit}>
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <div style={{ width: 96, flex: 'none' }}><Cover path={f.cover_path} title={f.title || 'Capa'} /></div>
          <div style={{ flex: 1 }}>
            <label className="lbl" htmlFor="mt" style={{ marginTop: 0 }}>Título</label>
            <input id="mt" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <div style={{ marginTop: 10 }}><UploadButton folder="telas" onDone={(p) => setF({ ...f, cover_path: p })}><Icon name="camera" size={18} /> Pôster</UploadButton></div>
          </div>
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mk">Tipo</label><select id="mk" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="ms">Situação</label><select id="ms" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{MSTATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="my">Ano</label><input id="my" type="number" inputMode="numeric" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} /></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mp">Onde assiste</label><input id="mp" value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })} placeholder="Netflix, Crunchyroll…" /></div>
        </div>
        <button className="btn full">Adicionar</button>
      </form>
    </Sheet>
  );
}
