'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRows, useLocal } from '@/lib/hooks';
import { addMonth, avg, fmt, MESC, today } from '@/lib/dates';
import { COUNTRIES, KIND_MIN, KINDS, MSTATUS, MSTATUS_COLOR } from '@/lib/constants';
import { addEpisodes, episodesOf, epSeen, epTotal, hours, isMovie, minutesOf, progressOf } from '@/lib/watch';
import { Filter, match } from '@/components/Tags';
import CatalogSearch from '@/components/CatalogSearch';
import { CharAvatar, Cover, Empty, Icon, PageHead, Seg, Sheet, UploadButton } from '@/components/ui';

const kindLabel = (k) => (KINDS.find((x) => x[0] === k) || [, 'Outro'])[1];
const SORTS = [['recentes', 'Recentes'], ['titulo', 'A–Z'], ['nota', 'Nota'], ['progresso', 'Progresso'], ['horas', 'Mais horas']];

export default function Telas() {
  const [media, M] = useRows('media', { order: 'created_at' });
  const [logs, L] = useRows('watch_logs', { gte: { day: addMonth(today().slice(0, 7), -11) + '-01' }, order: 'day', asc: true });
  const [chars] = useRows('media_characters', { eq: { favorite: true }, order: 'created_at' });
  const [st, setSt] = useLocal('telas-status', 'assistindo');
  const [kind, setKind] = useState('todos');
  const [sort, setSort] = useLocal('telas-sort', 'recentes');
  const [view, setView] = useLocal('telas-view', 'lista');
  const [f, setF] = useState({ q: '', tag: '' });
  const [add, setAdd] = useState(false);
  const all = media || [];

  const counts = useMemo(() => { const c = { todos: all.length, fav: all.filter((m) => m.favorite).length }; MSTATUS.forEach(([s]) => { c[s] = all.filter((m) => m.status === s).length; }); return c; }, [all]);
  const list = useMemo(() => {
    const l = all.filter((m) => (kind === 'todos' || m.kind === kind) && (st === 'todos' || (st === 'fav' ? m.favorite : m.status === st))
      && match(f, m.tags, m.title, m.country, m.genres, m.platform));
    const by = { titulo: (a, b) => a.title.localeCompare(b.title), nota: (a, b) => (+b.rating || 0) - (+a.rating || 0), progresso: (a, b) => progressOf(b) - progressOf(a), horas: (a, b) => minutesOf(b) - minutesOf(a) };
    return by[sort] ? l.slice().sort(by[sort]) : l;
  }, [all, kind, st, f, sort]);

  return (
    <div className="stack">
      <PageHead title="Filmes, séries e animes" sub="Sua lista, progresso de episódios e horas assistidas">
        <button className="btn" onClick={() => setAdd(true)}><Icon name="plus" size={18} /> Adicionar</button>
      </PageHead>

      <Stats all={all} logs={logs || []} />

      <div className="seg scroll-x" role="tablist" aria-label="Situação">
        {[['todos', 'Todos'], ...MSTATUS, ['fav', 'Favoritos']].map(([v, l]) => (
          <button key={v} role="tab" aria-selected={st === v} className={st === v ? 'on' : ''} onClick={() => setSt(v)}>
            {MSTATUS_COLOR[v] && <i className="dot" style={{ background: MSTATUS_COLOR[v], marginRight: 6 }} />}{l} <span className="muted small">{counts[v] || 0}</span>
          </button>
        ))}
      </div>
      <div className="row">
        <div style={{ flex: '1 1 260px' }}><Filter f={f} onChange={setF} placeholder="Buscar título, país, gênero" /></div>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo" style={{ flex: '0 1 150px' }}><option value="todos">Todos os tipos</option>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar" style={{ flex: '0 1 150px' }}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <Seg value={view} onChange={setView} options={[['lista', 'Lista'], ['grade', 'Pôsteres']]} />
      </div>

      {media && list.length === 0 && <Empty icon="film">{all.length ? 'Nada nesta lista.' : 'Adicione o que você está assistindo para contar episódios e horas.'}</Empty>}

      {view === 'lista' ? (
        <section className="card" style={{ padding: 8 }}>
          {list.map((m) => <Row key={m.id} m={m} M={M} L={L} />)}
        </section>
      ) : (
        <div className="grid-covers">
          {list.map((m) => (
            <Link key={m.id} href={`/telas/${m.id}`} className="book">
              <div className="tile-badge"><Cover path={m.cover_path} title={m.title} />{m.favorite && <span className="fav"><Icon name="heart" size={16} fill /></span>}</div>
              <b>{m.title}</b>
              <span className="muted">{kindLabel(m.kind)}{m.year ? ` · ${m.year}` : ''}</span>
              {!isMovie(m) && <div className="bar"><span style={{ width: progressOf(m) * 100 + '%' }} /></div>}
            </Link>
          ))}
        </div>
      )}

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
      <MediaForm open={add} onClose={() => setAdd(false)} onSave={(v) => M.insert(v)} />
    </div>
  );
}

function Row({ m, M, L }) {
  const total = epTotal(m), seen = epSeen(m), movie = isMovie(m);
  return (
    <div className="mrow">
      <Link href={`/telas/${m.id}`} className="mrow-cover" aria-label={m.title}><Cover path={m.cover_path} title={m.title} /></Link>
      <div className="mrow-main">
        <Link href={`/telas/${m.id}`} className="mrow-title">{m.title}{m.favorite && <Icon name="heart" size={13} fill style={{ color: 'var(--pink-d)', marginLeft: 4, verticalAlign: '-1px' }} />}</Link>
        <div className="muted small">{[kindLabel(m.kind), m.country, m.year].filter(Boolean).join(' · ')}</div>
        <div className="row nowrap" style={{ gap: 8, marginTop: 6 }}>
          <span className="st-pill" style={{ '--sc': MSTATUS_COLOR[m.status] }}>{(MSTATUS.find((s) => s[0] === m.status) || [, m.status])[1]}</span>
          {m.rating ? <span className="small" style={{ fontWeight: 700 }}>★ {fmt(+m.rating)}</span> : null}
          <span className="muted small">{hours(minutesOf(m))}</span>
        </div>
        {!movie && (
          <div className="row nowrap" style={{ gap: 8, marginTop: 6 }}>
            <div className="bar" style={{ flex: 1 }}><span style={{ width: progressOf(m) * 100 + '%', background: MSTATUS_COLOR[m.status] }} /></div>
            <span className="small" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{seen}/{total || '?'} ep</span>
          </div>
        )}
      </div>
      <div className="mrow-act">
        {movie ? (
          seen ? <span className="chip" title="Visto"><Icon name="check" size={14} /></span>
            : <button className="btn sm" onClick={() => addEpisodes(m, 1, M, L)} aria-label={`Marcar ${m.title} como visto`}>Vi</button>
        ) : (
          <>
            <button className="icon-btn sm" onClick={() => addEpisodes(m, -1, M, L)} disabled={!seen} aria-label={`Tirar um episódio de ${m.title}`}><Icon name="minus" size={16} /></button>
            <button className="icon-btn sm plus" onClick={() => addEpisodes(m, 1, M, L)} disabled={total > 0 && seen >= total} aria-label={`Mais um episódio de ${m.title}`}><Icon name="plus" size={16} /></button>
          </>
        )}
      </div>
    </div>
  );
}

function Stats({ all, logs }) {
  const [open, setOpen] = useState(false);
  const total = all.reduce((a, m) => a + minutesOf(m), 0);
  const eps = all.filter((m) => !isMovie(m)).reduce((a, m) => a + episodesOf(m), 0);
  const movies = all.filter((m) => isMovie(m)).reduce((a, m) => a + episodesOf(m), 0);
  const ym = today().slice(0, 7);
  const monthMin = logs.filter((l) => l.day.startsWith(ym)).reduce((a, l) => a + l.minutes, 0);
  const byKind = KINDS.map(([k, l]) => [l, all.filter((m) => m.kind === k).reduce((a, m) => a + minutesOf(m), 0)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const maxK = Math.max(1, ...byKind.map((x) => x[1]));
  const months = Array.from({ length: 12 }, (_, i) => addMonth(ym, i - 11));
  const perMonth = months.map((mm) => logs.filter((l) => l.day.startsWith(mm)).reduce((a, l) => a + l.minutes, 0));
  const maxM = Math.max(60, ...perMonth);
  const countries = {}; all.forEach((m) => { if (m.country && episodesOf(m)) countries[m.country] = (countries[m.country] || 0) + 1; });
  const genres = {}; all.forEach((m) => (m.genres || '').split(',').map((g) => g.trim()).filter(Boolean).forEach((g) => { genres[g] = (genres[g] || 0) + 1; }));
  const done = all.filter((m) => m.status === 'visto');

  return (
    <section className="card">
      <div className="stat">
        <div><b>{hours(total)}</b>tempo assistido</div>
        <div><b>{fmt(total / 60 / 24, 1)}</b>dias</div>
        <div><b>{eps}</b>episódios</div>
        <div><b>{movies}</b>filmes</div>
        <div><b>{hours(monthMin)}</b>neste mês</div>
        <div><b>{fmt(avg(all.filter((m) => m.rating).map((m) => +m.rating)))}</b>nota média</div>
      </div>
      <button className="link-btn" style={{ marginTop: 10, paddingLeft: 0 }} onClick={() => setOpen(!open)}>{open ? 'Esconder estatísticas' : 'Ver estatísticas'}</button>
      {open && (
        <div className="grid2" style={{ marginTop: 10 }}>
          <div>
            <span className="lbl" style={{ marginTop: 0 }}>Horas por mês (o que você marcou como visto)</span>
            <div className="mbars" style={{ height: 130 }}>
              {months.map((mm, i) => <div key={mm}><span>{perMonth[i] ? Math.round(perMonth[i] / 60) + 'h' : ''}</span><i style={{ height: `${Math.max(3, (perMonth[i] / maxM) * 100)}%`, background: perMonth[i] ? 'var(--pink)' : 'var(--card2)' }} />{MESC[+mm.slice(5) - 1]}</div>)}
            </div>
          </div>
          <div>
            <span className="lbl" style={{ marginTop: 0 }}>Tempo por tipo</span>
            {byKind.length === 0 && <p className="muted small">Ainda sem horas registradas.</p>}
            {byKind.map(([l, v]) => <div key={l} className="kbar"><span>{l}</span><div className="bar"><span style={{ width: (v / maxK) * 100 + '%' }} /></div><b>{hours(v)}</b></div>)}
            <span className="lbl">Concluídos</span>
            <p className="small">{done.length} títulos · {done.filter((m) => m.finished_on?.startsWith(today().slice(0, 4))).length} em {today().slice(0, 4)}</p>
            {Object.keys(countries).length > 0 && <><span className="lbl">Países</span><div className="chips">{Object.entries(countries).sort((a, b) => b[1] - a[1]).map(([c, n]) => <span key={c} className="chip">{c} · {n}</span>)}</div></>}
            {Object.keys(genres).length > 0 && <><span className="lbl">Gêneros</span><div className="chips">{Object.entries(genres).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, n]) => <span key={g} className="chip">{g} · {n}</span>)}</div></>}
          </div>
        </div>
      )}
    </section>
  );
}

function MediaForm({ open, onClose, onSave }) {
  const blank = { title: '', kind: 'dorama', status: 'assistindo', year: '', country: '', episodes_total: '', episodes_watched: '', ep_minutes: '', platform: '', cover_path: null, genres: null, seasons: null, synopsis: null, source_ref: null };
  const [f, setF] = useState(blank);
  const set = (p) => setF({ ...f, ...p });
  const movie = f.kind === 'filme';
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    const total = movie ? 1 : +f.episodes_total || null;
    let watched = movie ? (f.status === 'visto' ? 1 : 0) : +f.episodes_watched || 0;
    if (!movie && f.status === 'visto' && total) watched = total;
    onSave({
      title: f.title.trim(), kind: f.kind, status: f.status, year: +f.year || null, country: f.country || null, platform: f.platform.trim() || null, cover_path: f.cover_path, genres: f.genres, seasons: movie ? null : f.seasons, synopsis: f.synopsis, source_ref: f.source_ref,
      episodes_total: total, episodes_watched: watched, ep_minutes: +f.ep_minutes || null,
      started_on: f.status === 'quero' ? null : today(), finished_on: f.status === 'visto' ? today() : null,
    });
    setF(blank); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Adicionar à lista">
      <form onSubmit={submit}>
        <CatalogSearch type="tela" onPick={(x) => setF((o) => ({ ...o, title: x.title, kind: x.kind, year: x.year || '', country: x.country || '', episodes_total: x.episodes_total || '', ep_minutes: x.ep_minutes || '', platform: x.platform || '', cover_path: x.cover, genres: x.genres, seasons: x.seasons, synopsis: x.synopsis, source_ref: x.ref }))} />
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <div style={{ width: 96, flex: 'none' }}><Cover path={f.cover_path} title={f.title || 'Capa'} /></div>
          <div style={{ flex: 1 }}>
            <label className="lbl" htmlFor="mt" style={{ marginTop: 0 }}>Título</label>
            <input id="mt" value={f.title} onChange={(e) => set({ title: e.target.value })} />
            <div style={{ marginTop: 10 }}><UploadButton folder="telas" onDone={(p) => set({ cover_path: p })}><Icon name="camera" size={18} /> Pôster</UploadButton></div>
          </div>
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mk">Tipo</label><select id="mk" value={f.kind} onChange={(e) => set({ kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="ms">Situação</label><select id="ms" value={f.status} onChange={(e) => set({ status: e.target.value })}>{MSTATUS.filter((s) => s[0] !== 'reassistindo').map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        </div>
        {!movie && (
          <div className="row nowrap">
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="me">Episódios no total</label><input id="me" type="number" min="0" inputMode="numeric" value={f.episodes_total} onChange={(e) => set({ episodes_total: e.target.value })} placeholder="16" /></div>
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="mw">Já vi</label><input id="mw" type="number" min="0" inputMode="numeric" value={f.episodes_watched} onChange={(e) => set({ episodes_watched: e.target.value })} placeholder="0" disabled={f.status === 'visto' || f.status === 'quero'} /></div>
          </div>
        )}
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="md">{movie ? 'Duração (min)' : 'Minutos por episódio'}</label><input id="md" type="number" min="1" inputMode="numeric" value={f.ep_minutes} onChange={(e) => set({ ep_minutes: e.target.value })} placeholder={String(KIND_MIN[f.kind])} /></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="my">Ano</label><input id="my" type="number" inputMode="numeric" value={f.year} onChange={(e) => set({ year: e.target.value })} /></div>
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mc">País</label><select id="mc" value={f.country} onChange={(e) => set({ country: e.target.value })}><option value="">—</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mp">Onde assiste</label><input id="mp" value={f.platform} onChange={(e) => set({ platform: e.target.value })} placeholder="Netflix, Viki…" /></div>
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>Sem a duração, uso {KIND_MIN[f.kind]} min{movie ? '' : ' por episódio'} para calcular as horas.</p>
        <button className="btn full">Adicionar</button>
      </form>
    </Sheet>
  );
}

