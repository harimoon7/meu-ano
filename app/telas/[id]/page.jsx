'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useApp, useRows } from '@/lib/hooks';
import { fmt, shortDate, today } from '@/lib/dates';
import { COUNTRIES, KIND_MIN, KINDS, MSTATUS, MSTATUS_COLOR, PRIORITY } from '@/lib/constants';
import { addEpisodes, addMinutes, epMin, episodesOf, epSeen, epTotal, hours, isMovie, minutesOf, progressOf, startRewatch } from '@/lib/watch';
import { removeFile } from '@/lib/storage';
import { TagPicker } from '@/components/Tags';
import CatalogSearch from '@/components/CatalogSearch';
import { AutoText, CharAvatar, ConfirmButton, Cover, Empty, Icon, Img, Lightbox, Seg, Sheet, Stars, UploadButton } from '@/components/ui';

export default function Tela() {
  const { id } = useParams();
  const router = useRouter();
  const { isPinned, togglePin } = useApp();
  const [rows, M] = useRows('media', { eq: { id } });
  const m = (rows || [])[0];
  const [logs, L] = useRows('watch_logs', { eq: { media_id: id }, order: 'day' });
  const [tab, setTab] = useState('sobre');
  const [find, setFind] = useState(false);
  useEffect(() => { const h = window.location.hash.slice(1); if (['sobre', 'episodios', 'personagens', 'imagens', 'historico'].includes(h)) setTab(h); }, []);

  if (!rows) return <p className="muted">Carregando…</p>;
  if (!m) return <p>Não encontrado. <Link href="/telas">Voltar</Link></p>;
  const up = (p) => M.update(m.id, p);
  const tabs = [['sobre', 'Sobre'], ...(m.kind === 'filme' ? [] : [['episodios', 'Episódios']]), ['personagens', 'Personagens'], ['imagens', 'Imagens e cenários'], ['historico', 'Histórico']];

  return (
    <div className="stack">
      <Link href="/telas" className="link-btn" style={{ alignSelf: 'start', paddingLeft: 0 }}>← Filmes e séries</Link>
      <section className="detail-top">
        <div>
          <Cover path={m.cover_path} title={m.title} />
          <div style={{ marginTop: 10 }}><UploadButton folder="telas" className="btn ghost sm" onDone={(p) => { const old = m.cover_path; up({ cover_path: p }); removeFile(old); }}><Icon name="camera" size={16} /> Trocar pôster</UploadButton> <button className="btn ghost sm" onClick={() => setFind(true)}><Icon name="search" size={16} /> Buscar ficha</button></div>
        </div>
        <div className="stack">
          <AutoText className="title-input" value={m.title} onSave={(title) => title.trim() && up({ title: title.trim() })} />
          <div className="row nowrap">
            <select value={m.kind} onChange={(e) => up({ kind: e.target.value })} aria-label="Tipo">{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <input type="number" inputMode="numeric" value={m.year || ''} onChange={(e) => up({ year: +e.target.value || null })} placeholder="Ano" aria-label="Ano" style={{ width: 100 }} />
          </div>
          <div className="row nowrap">
            <select value={m.status} onChange={(e) => setStatus(m, e.target.value, up)} aria-label="Situação" style={{ borderLeft: `6px solid ${MSTATUS_COLOR[m.status] || 'transparent'}` }}>{MSTATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <select value={m.priority || ''} onChange={(e) => up({ priority: e.target.value || null })} aria-label="Prioridade" style={{ width: 150 }}><option value="">Prioridade</option>{PRIORITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
          <Progress m={m} M={M} L={L} />
          <div className="row"><span className="muted small">Minha nota</span><Stars value={m.rating} onChange={(rating) => up({ rating })} /></div>
          <div className="row">
            <button className={'btn sm ' + (m.favorite ? '' : 'ghost')} onClick={() => up({ favorite: !m.favorite })}><Icon name="heart" size={16} fill={m.favorite} /> {m.favorite ? 'Favorito' : 'Favoritar'}</button>
            <button className="btn ghost sm" onClick={() => togglePin('media', m.id)}><Icon name="pin" size={16} /> {isPinned('media', m.id) ? 'Desafixar do perfil' : 'Fixar no perfil'}</button>
          </div>
        </div>
      </section>

      {m.synopsis && <details className="card"><summary>Sinopse{m.seasons ? ` · ${m.seasons} ${m.seasons === 1 ? 'temporada' : 'temporadas'}` : ''}</summary><p style={{ marginTop: 10 }}>{m.synopsis}</p></details>}
      <Sheet open={find} onClose={() => setFind(false)} title="Buscar ficha"><CatalogSearch type="tela" initial={m.title} onPick={(x) => { up({ kind: x.kind, year: x.year || m.year, country: x.country || m.country, episodes_total: x.episodes_total || m.episodes_total, ep_minutes: x.ep_minutes || m.ep_minutes, genres: m.genres || x.genres, platform: m.platform || x.platform, cover_path: m.cover_path || x.cover, seasons: x.seasons, synopsis: x.synopsis || m.synopsis, source_ref: x.ref }); setFind(false); }} /></Sheet>
      <Seg value={tab} onChange={(t) => { setTab(t); history.replaceState(null, '', '#' + t); }} options={tabs} />

      {tab === 'sobre' && (
        <div className="grid2">
          <section className="card">
            <h2>Ficha</h2>
            <div className="row nowrap">
              <div style={{ flex: 1 }}><label className="lbl">País</label><select value={m.country || ''} onChange={(e) => up({ country: e.target.value || null })}><option value="">—</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div style={{ flex: 1 }}><label className="lbl">Onde assiste</label><AutoText value={m.platform} placeholder="Netflix, Viki…" onSave={(platform) => up({ platform })} /></div>
            </div>
            <TagPicker value={m.tags || []} onChange={(tags) => up({ tags })} />
            <label className="lbl">Gêneros (separe por vírgula)</label>
            <AutoText value={m.genres} placeholder="Romance, Comédia, Fantasia" onSave={(genres) => up({ genres })} />
            <div className="row nowrap">
              <div style={{ flex: 1 }}><label className="lbl">Comecei em</label><input type="date" value={m.started_on || ''} onChange={(e) => up({ started_on: e.target.value || null })} /></div>
              <div style={{ flex: 1 }}><label className="lbl">Terminei em</label><input type="date" value={m.finished_on || ''} onChange={(e) => up({ finished_on: e.target.value || null })} /></div>
            </div>
            <label className="lbl">Anotações</label>
            <AutoText rows={3} value={m.notes} placeholder="Onde parei, quem indicou, lembretes…" onSave={(notes) => up({ notes })} />
          </section>
          <section className="card"><h2>Minha resenha</h2><div style={{ marginTop: 10 }}><AutoText rows={10} value={m.review} placeholder="O que achou? Roteiro, trilha, o que te marcou…" onSave={(review) => up({ review })} /></div></section>
          <section className="card"><h2>Cenários</h2><div style={{ marginTop: 10 }}><AutoText rows={6} value={m.scenery} placeholder="Lugares, ambientação, fotografia, aquele cenário que você amou…" onSave={(scenery) => up({ scenery })} /></div>
            <p className="muted small" style={{ marginTop: 10 }}>Fotos dos cenários ficam na aba Imagens e cenários.</p>
            <div style={{ marginTop: 18 }}><ConfirmButton onConfirm={() => { M.remove(m.id); removeFile(m.cover_path); router.push('/telas'); }}>Apagar da lista</ConfirmButton></div>
          </section>
        </div>
      )}
      {tab === 'episodios' && <Episodes mediaId={m.id} m={m} M={M} L={L} />}
      {tab === 'personagens' && <Characters mediaId={m.id} />}
      {tab === 'imagens' && <Images mediaId={m.id} />}
      {tab === 'historico' && <History m={m} logs={logs} L={L} />}
    </div>
  );
}

function Episodes({ mediaId, m, M, L }) {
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
        {edit === 'new' ? <NewEp init={next()} onSave={(v, count) => { E.insert({ ...v, media_id: mediaId }); if (count) addEpisodes(m, 1, M, L); setEdit(null); }} /> : cur && (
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
  const [f, setF] = useState({ ...init, title: '', rating: 0, review: '', count: true });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ season: +f.season || 1, number: +f.number || 1, title: f.title.trim() || null, rating: f.rating || null, review: f.review.trim() || null, watched_on: today() }, f.count); }}>
      <div className="row nowrap">
        <label className="muted small" style={{ flex: 1 }}>Temporada<input type="number" inputMode="numeric" value={f.season} onChange={(e) => setF({ ...f, season: e.target.value })} /></label>
        <label className="muted small" style={{ flex: 1 }}>Episódio<input type="number" inputMode="numeric" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></label>
      </div>
      <label className="lbl" htmlFor="et">Título (opcional)</label>
      <input id="et" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <span className="lbl">Nota</span><Stars value={f.rating} onChange={(rating) => setF({ ...f, rating })} />
      <label className="lbl" htmlFor="er">Comentário</label>
      <textarea id="er" rows={4} value={f.review} onChange={(e) => setF({ ...f, review: e.target.value })} />
      <label className="row" style={{ gap: 8, marginTop: 12 }}><input type="checkbox" checked={f.count} onChange={(e) => setF({ ...f, count: e.target.checked })} /> Somar 1 episódio ao progresso e às horas</label>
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

function setStatus(m, status, up) {
  const p = { status };
  if (status === 'reassistindo') p.episodes_watched = 0;
  if (status === 'visto') { p.finished_on = m.finished_on || today(); if (epTotal(m)) p.episodes_watched = epTotal(m); }
  if (status === 'assistindo' && !m.started_on) p.started_on = today();
  up(p);
}

function Progress({ m, M, L }) {
  const movie = isMovie(m), total = epTotal(m), seen = epSeen(m);
  const up = (p) => M.update(m.id, p);
  return (
    <div className="card soft" style={{ padding: 14 }}>
      {!movie && (
        <>
          <div className="row between nowrap">
            <b>{m.status === 'reassistindo' ? 'Reassistindo: ' : ''}{seen} de {total || '?'} episódios</b>
            <div className="row nowrap" style={{ gap: 6 }}>
              <button className="icon-btn sm" onClick={() => addEpisodes(m, -1, M, L)} disabled={!seen} aria-label="Menos um episódio"><Icon name="minus" size={16} /></button>
              <button className="icon-btn sm plus" onClick={() => addEpisodes(m, 1, M, L)} disabled={total > 0 && seen >= total} aria-label="Mais um episódio"><Icon name="plus" size={16} /></button>
            </div>
          </div>
          <div className="bar" style={{ marginTop: 8 }}><span style={{ width: progressOf(m) * 100 + '%', background: MSTATUS_COLOR[m.status] }} /></div>
        </>
      )}
      <div className="row nowrap" style={{ marginTop: movie ? 0 : 10 }}>
        {!movie && <label className="muted small" style={{ flex: 1 }}>Total de episódios<input type="number" min="0" inputMode="numeric" value={m.episodes_total || ''} onChange={(e) => up({ episodes_total: +e.target.value || null })} /></label>}
        <label className="muted small" style={{ flex: 1 }}>{movie ? 'Duração (min)' : 'Min. por episódio'}<input type="number" min="1" inputMode="numeric" value={m.ep_minutes || ''} placeholder={String(KIND_MIN[m.kind] || 40)} onChange={(e) => up({ ep_minutes: +e.target.value || null })} /></label>
      </div>
      {!(movie && seen && m.status !== 'reassistindo') && <Partial m={m} M={M} L={L} />}
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="small"><b>{hours(minutesOf(m))}</b> <span className="muted">assistidas{m.rewatches ? ` · reassistiu ${m.rewatches}×` : ''}</span></span>
        {movie && !seen && m.status !== 'visto' && <button className="btn sm" onClick={() => addEpisodes(m, 1, M, L)}>Marcar como visto</button>}
        {(m.status === 'visto') && <button className="btn ghost sm" onClick={() => startRewatch(m, M, L)}>{movie ? 'Vi de novo' : 'Reassistir'}</button>}
      </div>
    </div>
  );
}

/** Parou no meio: guarda quantos minutos já viu deste filme ou episódio. */
function Partial({ m, M, L }) {
  const [n, setN] = useState('');
  return <form className="row nowrap" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (+n > 0) addMinutes(m, Math.round(+n), M, L); setN(''); }}><input type="number" min="1" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} placeholder={m.minutes_in ? `Já viu ${m.minutes_in} de ${epMin(m)} min` : 'Parou no meio? Minutos vistos'} aria-label="Minutos vistos" /><button className="btn ghost">Somar</button></form>;
}

function History({ m, logs, L }) {
  const list = (logs || []).slice().sort((a, b) => (a.day < b.day ? 1 : -1));
  const byMonth = {};
  list.forEach((l) => { const k = l.day.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + l.minutes; });
  return (
    <section className="card">
      <h2>Histórico</h2>
      <p className="muted small" style={{ marginTop: 4 }}>Cada vez que você soma episódios fica registrado aqui, com a data. É isso que forma as horas por mês.</p>
      {Object.keys(byMonth).length > 0 && <div className="chips" style={{ marginTop: 10 }}>{Object.entries(byMonth).map(([k, v]) => <span key={k} className="chip">{k.slice(5)}/{k.slice(0, 4)} · {hours(v)}</span>)}</div>}
      {logs && list.length === 0 && <Empty icon="timer">Nada registrado ainda. Use o botão + para marcar episódios.</Empty>}
      {list.map((l) => (
        <div key={l.id} className="row between nowrap" style={{ padding: '10px 0', borderTop: '1px dashed var(--line)' }}>
          <span><b>{shortDate(l.day)}</b> <span className="muted small">{l.day.slice(0, 4)}</span></span>
          <span className="small">{isMovie(m) ? (l.episodes ? 'filme' : 'parte do filme') : !l.episodes ? 'parte do episódio' : `${l.episodes > 0 ? '+' : ''}${l.episodes} ep`} · {hours(l.minutes)}</span>
          <ConfirmButton onConfirm={() => L.remove(l.id)}>×</ConfirmButton>
        </div>
      ))}
    </section>
  );
}
