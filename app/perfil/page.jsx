'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useApp, useRows } from '@/lib/hooks';
import { hm, shortDate, signGlyph, signOf, SIGNS } from '@/lib/dates';
import { removeFile } from '@/lib/storage';
import { THEMES } from '@/lib/constants';
import { AutoText, CharAvatar, ConfirmButton, Cover, Empty, Icon, Img, Lightbox, Seg, Sheet, UploadButton } from '@/components/ui';

const PIN_TABLE = { book: 'books', media: 'media', character: 'media_characters', goal: 'goals', post: 'posts' };

export default function Perfil() {
  const { profile, updateProfile, isPinned, togglePin, toast, personalize } = useApp();
  const [posts, P] = useRows('posts', { order: 'created_at' });
  const [mimgs] = useRows('media_images', { order: 'created_at' });
  const [books] = useRows('books', { select: 'id,status', order: null });
  const [media] = useRows('media', { select: 'id,status', order: null });
  const [study] = useRows('study_sessions', { select: 'id,minutes', order: null });
  const [tab, setTab] = useState('posts');
  const [edit, setEdit] = useState(false);
  const [view, setView] = useState(null);
  const [widget, setWidget] = useState(false);

  const gallery = useMemo(() => [
    ...(posts || []).flatMap((p) => (p.images || []).map((path) => ({ path, at: p.created_at }))),
    ...(mimgs || []).map((i) => ({ path: i.path, at: i.created_at })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1)), [posts, mimgs]);

  if (!profile) return <p className="muted">Carregando…</p>;
  const sign = profile.sign || signOf(profile.birthday);

  return (
    <div className="stack">
      <section>
        <div className="profile-cover">
          <Img path={profile.cover_path} alt="" />
          <div className="edit"><UploadButton folder="perfil" className="btn ghost sm" onDone={(p) => { const old = profile.cover_path; updateProfile({ cover_path: p }); removeFile(old); }}><Icon name="camera" size={16} /> Capa</UploadButton></div>
        </div>
        <div className="profile-id">
          <div className="avatar"><Img path={profile.avatar_path} alt="" fallback={<Icon name="user" size={46} />} /></div>
          <div style={{ paddingBottom: 6, flex: 1 }}>
            <h1 style={{ fontSize: 'clamp(24px,5vw,32px)' }}>{profile.nickname || profile.name || 'Seu nome'}</h1>
            {profile.nickname && profile.name && <p className="muted small">{profile.name}</p>}
            <div className="row" style={{ gap: 6, marginTop: 4 }}>
              {profile.username && <span className="muted">@{profile.username}</span>}
              {sign && <span className="chip pink">{signGlyph(sign)} {sign}</span>}
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn ghost sm" onClick={() => setEdit(true)}>Editar perfil</button>
            <button className="btn ghost sm" onClick={personalize}><Icon name="sparkle" size={16} /> Personalizar</button>
          </div>
        </div>
        {profile.bio && <p style={{ marginTop: 14, whiteSpace: 'pre-wrap' }}>{profile.bio}</p>}
        <div className="stat" style={{ marginTop: 16 }}>
          <div><b>{(books || []).filter((b) => b.status === 'lido').length}</b>livros lidos</div>
          <div><b>{(media || []).filter((m) => m.status === 'visto').length}</b>filmes e séries</div>
          <div><b>{hm((study || []).reduce((a, s) => a + +s.minutes, 0))}</b>de estudo</div>
          <div><b>{(posts || []).length}</b>postagens</div>
        </div>
      </section>

      <Pinned pins={profile.pins || []} onUnpin={togglePin} />

      <Seg value={tab} onChange={setTab} options={[['posts', 'Postagens'], ['galeria', 'Galeria']]} />

      {tab === 'posts' ? (
        <section className="card">
          <Composer onPost={(v) => P.insert(v)} />
          {posts && posts.length === 0 && <Empty icon="sparkle">Seu mural está vazio. Escreva algo, cole uma foto ou um GIF.</Empty>}
          {(posts || []).map((p) => (
            <article key={p.id} className="post">
              <div className="row between nowrap"><span className="muted small">{new Date(p.created_at).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                <div className="row" style={{ gap: 0 }}>
                  <button className="link-btn" onClick={() => togglePin('post', p.id)}>{isPinned('post', p.id) ? 'Desafixar' : 'Fixar'}</button>
                  <ConfirmButton onConfirm={() => { P.remove(p.id); (p.images || []).forEach(removeFile); }}>Apagar</ConfirmButton>
                </div>
              </div>
              {p.body && <p style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{p.body}</p>}
              {(p.images || []).length > 0 && <div className="post-pics">{p.images.map((path) => <Img key={path} path={path} onClick={() => setView(path)} />)}</div>}
            </article>
          ))}
        </section>
      ) : (
        <section className="card">
          {gallery.length === 0 ? <Empty icon="image">Fotos e GIFs das postagens e das suas séries aparecem aqui.</Empty> : (
            <div className="pics">{gallery.map((g) => <Img key={g.path} path={g.path} onClick={() => setView(g.path)} />)}</div>
          )}
        </section>
      )}

      <section className="card soft">
        <div className="row between">
          <div><h3>Widget do iPhone</h3><p className="muted small">Hábitos e tarefas de hoje na tela inicial.</p></div>
          <button className="btn sm" onClick={() => setWidget(true)}>Configurar</button>
        </div>
      </section>
      <button className="btn ghost" style={{ alignSelf: 'center' }} onClick={() => supabase.auth.signOut()}><Icon name="logout" size={18} /> Sair da conta</button>

      <EditProfile open={edit} onClose={() => setEdit(false)} profile={profile} updateProfile={updateProfile} />
      <WidgetSetup open={widget} onClose={() => setWidget(false)} profile={profile} updateProfile={updateProfile} toast={toast} />
      <Lightbox path={view} onClose={() => setView(null)} />
    </div>
  );
}

function Pinned({ pins, onUnpin }) {
  const [items, setItems] = useState({});
  const key = JSON.stringify(pins);
  useEffect(() => {
    let on = true;
    (async () => {
      const out = {};
      for (const [type, table] of Object.entries(PIN_TABLE)) {
        const ids = pins.filter((p) => p.type === type).map((p) => p.id);
        if (!ids.length) continue;
        const { data } = await supabase.from(table).select('*').in('id', ids);
        (data || []).forEach((r) => { out[type + r.id] = r; });
      }
      if (on) setItems(out);
    })();
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const list = pins.map((p) => [p, items[p.type + p.id]]).filter(([, r]) => r);
  if (!pins.length) return <p className="muted small">Dica: fixe livros, séries, personagens, metas e postagens no seu perfil pelo botão “Fixar no perfil”.</p>;
  return (
    <section>
      <h3 className="row" style={{ gap: 6 }}><Icon name="pin" size={18} /> Fixados</h3>
      <div className="pinned" style={{ marginTop: 10 }}>
        {list.map(([p, r]) => {
          const href = p.type === 'book' ? `/livros/${r.id}` : p.type === 'media' ? `/telas/${r.id}` : p.type === 'character' ? `/telas/${r.media_id}#personagens` : p.type === 'goal' ? '/metas' : null;
          const body = p.type === 'book' || p.type === 'media' ? <><Cover path={r.cover_path} title={r.title} /><b className="small">{r.title}</b></>
            : p.type === 'character' ? <><div style={{ padding: '10px 0' }}><CharAvatar c={r} size={96} /></div><b className="small">{r.name}</b></>
            : p.type === 'goal' ? <div className="card" style={{ aspectRatio: '2/3', display: 'grid', alignContent: 'center', gap: 6, padding: 12, background: 'linear-gradient(160deg,#ffe0ea,#ece2ff)', color: '#4a2a3f' }}><Icon name="target" /><b>{r.title}</b><span className="small">{r.done ? 'Concluída!' : `${r.progress || 0}%`}</span></div>
            : <div className="card" style={{ aspectRatio: '2/3', overflow: 'hidden', padding: 12 }}>{r.images?.[0] && <Img path={r.images[0]} style={{ width: '100%', aspectRatio: 1, objectFit: 'cover', borderRadius: 12 }} />}<p className="small" style={{ marginTop: 6 }}>{(r.body || '').slice(0, 90)}</p></div>;
          return (
            <div key={p.type + p.id} style={{ display: 'grid', gap: 6, textAlign: 'center' }}>
              {href ? <Link href={href} style={{ textDecoration: 'none', display: 'grid', gap: 6 }}>{body}</Link> : body}
              <button className="link-btn" style={{ minHeight: 30 }} onClick={() => onUnpin(p.type, p.id)}>Desafixar</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Composer({ onPost }) {
  const [body, setBody] = useState('');
  const [imgs, setImgs] = useState([]);
  const submit = (e) => {
    e.preventDefault();
    if (!body.trim() && !imgs.length) return;
    onPost({ body: body.trim() || null, images: imgs });
    setBody(''); setImgs([]);
  };
  return (
    <form onSubmit={submit} style={{ marginBottom: 8 }}>
      <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="O que está no seu coração hoje?" aria-label="Nova postagem" />
      {imgs.length > 0 && (
        <div className="post-pics">
          {imgs.map((p) => <div key={p} style={{ position: 'relative' }}><Img path={p} /><button type="button" className="icon-btn" style={{ position: 'absolute', top: 6, right: 6, width: 32, minHeight: 32 }} aria-label="Tirar imagem" onClick={() => { setImgs(imgs.filter((x) => x !== p)); removeFile(p); }}><Icon name="x" size={14} /></button></div>)}
        </div>
      )}
      <div className="row between" style={{ marginTop: 10 }}>
        <UploadButton folder="posts" multiple onDone={(paths) => setImgs([...imgs, ...paths])}><Icon name="image" size={18} /> Foto ou GIF</UploadButton>
        <button className="btn">Publicar</button>
      </div>
    </form>
  );
}

function EditProfile({ open, onClose, profile, updateProfile }) {
  return (
    <Sheet open={open} onClose={onClose} title="Editar perfil">
      <div className="row"><div className="avatar" style={{ width: 84, height: 84, border: 0 }}><Img path={profile.avatar_path} fallback={<Icon name="user" size={36} />} /></div>
        <UploadButton folder="perfil" className="btn ghost sm" onDone={(p) => { const old = profile.avatar_path; updateProfile({ avatar_path: p }); removeFile(old); }}><Icon name="camera" size={16} /> Foto de perfil</UploadButton></div>
      <label className="lbl" htmlFor="pn">Nome</label>
      <AutoText id="pn" value={profile.name} onSave={(name) => updateProfile({ name })} />
      <label className="lbl" htmlFor="pnk">Como quer ser chamada</label>
      <AutoText id="pnk" value={profile.nickname} placeholder="Apelido" onSave={(nickname) => updateProfile({ nickname })} />
      <label className="lbl" htmlFor="pu">Nome de usuário</label>
      <AutoText id="pu" value={profile.username} placeholder="sem @" onSave={(u) => updateProfile({ username: u.replace(/[^a-zA-Z0-9_.]/g, '').toLowerCase() })} />
      <label className="lbl" htmlFor="pb">Bio</label>
      <AutoText id="pb" rows={3} value={profile.bio} placeholder="Uma frase sobre você" onSave={(bio) => updateProfile({ bio })} />
      <div className="row nowrap">
        <div style={{ flex: 1 }}><label className="lbl" htmlFor="pd">Aniversário</label><input id="pd" type="date" value={profile.birthday || ''} onChange={(e) => updateProfile({ birthday: e.target.value || null, sign: e.target.value ? signOf(e.target.value) : profile.sign })} /></div>
        <div style={{ flex: 1 }}><label className="lbl" htmlFor="ps">Signo</label><select id="ps" value={profile.sign || ''} onChange={(e) => updateProfile({ sign: e.target.value || null })}><option value="">Escolher</option>{SIGNS.map(([n, g]) => <option key={n} value={n}>{g} {n}</option>)}</select></div>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>O signo é preenchido sozinho quando você informa o aniversário.</p>
      <span className="lbl">Cor do app</span>
      <div className="theme-grid" style={{ marginTop: 0 }}>
        {THEMES.map(([id, label, c1, c2]) => (
          <button key={id} type="button" className={(profile.theme || 'rosa') === id ? 'on' : ''} aria-pressed={(profile.theme || 'rosa') === id} onClick={() => updateProfile({ theme: id })}>
            <i style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }} />{label}
          </button>
        ))}
      </div>
      <button className="btn full" onClick={onClose}>Pronto</button>
    </Sheet>
  );
}

function WidgetSetup({ open, onClose, profile, updateProfile, toast }) {
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/api/widget?token=${profile.widget_token || ''}`;
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copiado!'); } catch { toast('Não consegui copiar. Selecione e copie manualmente.'); } };
  const regen = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); updateProfile({ widget_token: [...a].map((b) => b.toString(16).padStart(2, '0')).join('') }); toast('Novo endereço criado. Atualize no Scriptable.'); };
  return (
    <Sheet open={open} onClose={onClose} title="Widget do iPhone">
      <ol style={{ paddingLeft: 20, margin: 0, display: 'grid', gap: 8 }}>
        <li>Instale o app gratuito <b>Scriptable</b> na App Store.</li>
        <li>No Scriptable, toque em <b>+</b>, cole o script <code>MeuAnoWidget.js</code> (está na pasta <code>scriptable</code> do projeto) e troque o endereço na primeira linha pelo seu, abaixo.</li>
        <li>Na tela inicial, segure num espaço vazio, toque em <b>Editar → Adicionar widget</b>, escolha <b>Scriptable</b> e o tamanho.</li>
        <li>Segure o widget, toque em <b>Editar widget</b> e escolha o script <b>Meu Ano</b>.</li>
      </ol>
      <label className="lbl" htmlFor="wu">Seu endereço do widget</label>
      <input id="wu" readOnly value={url} onFocus={(e) => e.target.select()} />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn" onClick={() => copy(url)}>Copiar endereço</button>
        <ConfirmButton onConfirm={regen}>Gerar novo endereço</ConfirmButton>
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>Esse endereço mostra só os hábitos, tarefas, humor e estudo de hoje. Não compartilhe; se vazar, gere um novo.</p>
    </Sheet>
  );
}
