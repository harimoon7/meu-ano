'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase, configured } from '@/lib/supabase';
import { AppCtx } from '@/lib/hooks';
import { applyStyle } from '@/lib/theme';
import { signGlyph, signOf, today } from '@/lib/dates';
import { Icon, Img } from './ui';
import Onboarding from './Onboarding';

export const NAV_GROUPS = [
  ['Meu dia', [['/', 'Hoje', 'sun'], ['/planner', 'Planner', 'cal'], ['/retrospectiva', 'Retrospectiva', 'sparkle'], ['/tarefas', 'Tarefas', 'check'], ['/habitos', 'Hábitos', 'leaf'], ['/humor', 'Humor e bem-estar', 'smile'], ['/diario', 'Diário', 'pen']]],
  ['Corpo e cuidado', [['/treino', 'Metas de atividade', 'dumbbell'], ['/agua', 'Água', 'drop'], ['/alimentacao', 'Alimentação', 'food'], ['/corpo', 'Peso e medidas', 'scale'], ['/cabelo', 'Cronograma capilar', 'hair']]],
  ['Objetivos', [['/metas', 'Metas do ano', 'target'], ['/desejos', 'Lista de desejos', 'heart'], ['/vida', 'Áreas da vida', 'wheel'], ['/estudos', 'Estudos', 'cap']]],
  ['Cultura', [['/livros', 'Livros', 'book'], ['/telas', 'Filmes e séries', 'film']]],
  ['Eu', [['/avisos', 'Avisos', 'bell'], ['/etiquetas', 'Etiquetas', 'tag'], ['/perfil', 'Perfil', 'user'], ['/conta', 'Conta e senha', 'lock'], ['/widget', 'Widget do iPhone', 'grid'], ['/personalizar', 'Cores e letras', 'palette']]],
];
export const NAV_DAY = [['/agua', 'Água', 'drop'], ['/treino', 'Atividades', 'dumbbell'], ['/alimentacao', 'Comida', 'food'], ['/cabelo', 'Cabelo', 'hair'], ['/tarefas', 'Tarefas', 'check'], ['/diario', 'Diário', 'pen'], ['/livros', 'Livros', 'book'], ['/telas', 'Séries', 'film']];
const TAB = [['/', 'Hoje', 'sun'], ['/planner', 'Planner', 'cal'], ['/habitos', 'Hábitos', 'leaf'], ['/humor', 'Humor', 'smile']];
const uid = (s) => s?.user?.id;

export default function Shell({ children }) {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [msg, setMsg] = useState('');
  const [menu, setMenu] = useState(false);
  const [redo, setRedo] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [ready, setReady] = useState(false);
  const path = usePathname();

  const toast = useCallback((t) => { setMsg(t); clearTimeout(window.__toastT); window.__toastT = setTimeout(() => setMsg(''), 4000); }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle().then(async ({ data }) => {
      if (data) return setProfile(data);
      const { data: created } = await supabase.from('profiles').insert({ id: session.user.id, name: session.user.email.split('@')[0] }).select().single();
      setProfile(created);
    });
  }, [session]);

  useEffect(() => { if (profile) applyStyle(profile.style); }, [profile?.style]); // eslint-disable-line react-hooks/exhaustive-deps
  // o que não foi feito é remarcado para hoje antes de as telas abrirem
  useEffect(() => {
    if (!uid(session)) { setReady(false); return; }
    (async () => {
      try {
        const t = today();
        const { data: p } = await supabase.from('profiles').select('auto_move').eq('id', uid(session)).maybeSingle();
        if (p && p.auto_move) {
          const { data } = await supabase.from('todos').select('id,day,orig_day,moved').eq('done', false).eq('kind', 'tarefa').lt('day', t);
          await Promise.all((data || []).map((x) => supabase.from('todos').update({ day: t, orig_day: x.orig_day || x.day, moved: (x.moved || 0) + 1 }).eq('id', x.id).eq('day', x.day)));
        }
      } finally { setReady(true); }
    })();
  }, [uid(session)]); // eslint-disable-line react-hooks/exhaustive-deps
  // app deixado aberto de um dia para o outro: recarrega ao voltar
  useEffect(() => {
    const d = today(), f = () => { if (document.visibilityState === 'visible' && today() !== d) window.location.reload(); };
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => { setMenu(false); }, [path]);

  const updateProfile = useCallback(async (patch) => {
    setProfile((p) => ({ ...p, ...patch }));
    const { error } = await supabase.from('profiles').update(patch).eq('id', session.user.id);
    if (error) toast('Não salvou o perfil: ' + error.message);
  }, [session, toast]);

  const isPinned = useCallback((type, id) => (profile?.pins || []).some((p) => p.type === type && p.id === id), [profile]);
  const togglePin = useCallback((type, id) => {
    const pins = profile?.pins || [];
    const next = isPinned(type, id) ? pins.filter((p) => !(p.type === type && p.id === id)) : [{ type, id }, ...pins].slice(0, 12);
    updateProfile({ pins: next });
    toast(isPinned(type, id) ? 'Removido do perfil' : 'Fixado no seu perfil');
  }, [profile, isPinned, updateProfile, toast]);

  const signOut = async () => {
    // quem sai da conta deixa de receber os avisos neste aparelho
    try { const reg = await navigator.serviceWorker?.getRegistration(), s = await reg?.pushManager?.getSubscription(); if (s) { await fetch('/api/push', { method: 'DELETE', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: s.endpoint }) }); await s.unsubscribe(); } } catch {}
    supabase.auth.signOut();
  };

  if (!configured) return <Setup />;
  if (session === undefined) return <div className="splash"><div className="blob" /><p>Meu Ano</p></div>;
  if (recovering) return <NewPassword onDone={() => { setRecovering(false); toast('Senha alterada!'); }} />;
  if (!session) return <Login />;

  const active = (h) => (h === '/' ? path === '/' : path.startsWith(h));
  const title = NAV_GROUPS.flatMap((g) => g[1]).find(([h]) => active(h))?.[1] || 'Meu Ano';
  const sign = profile?.sign || signOf(profile?.birthday);

  return (
    <AppCtx.Provider value={{ signOut, user: session.user, profile, updateProfile, toast, isPinned, togglePin, personalize: () => setRedo(true) }}>
      {profile && (!profile.onboarded || redo) && <Onboarding profile={profile} updateProfile={updateProfile} onDone={() => { setRedo(false); window.location.reload(); }} />}
      <div className="app">
        <aside className={'side' + (menu ? ' open' : '')} aria-label="Menu">
          <div className="side-top">
            <Link href="/perfil" className="me">
              <span className="me-av"><Img path={profile?.avatar_path} fallback={<Icon name="user" size={22} />} /></span>
              <span><b>{profile?.nickname || profile?.name || 'Você'}</b><small>{sign ? `${signGlyph(sign)} ${sign}` : 'Ver perfil'}</small></span>
            </Link>
            <button className="icon-btn side-x" onClick={() => setMenu(false)} aria-label="Fechar menu"><Icon name="close" /></button>
          </div>
          <nav className="side-nav">
            {NAV_GROUPS.map(([g, items]) => (
              <div key={g} className="side-group">
                <span className="side-label">{g}</span>
                {items.map(([h, l, i]) => (
                  <Link key={h} href={h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}><Icon name={i} size={20} />{l}</Link>
                ))}
              </div>
            ))}
          </nav>
          <button className="side-out" onClick={signOut}><Icon name="logout" size={18} />Sair</button>
        </aside>
        {menu && <div className="scrim" onClick={() => setMenu(false)} />}

        <header className="topbar">
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Abrir menu"><Icon name="menu" /></button>
          <b>{title}</b>
          <Link href="/perfil" className="top-av" aria-label="Perfil"><Img path={profile?.avatar_path} fallback={<Icon name="user" size={20} />} /></Link>
        </header>

        <main className="main"><div key={path} className="page">{ready ? children : <p className="muted">Carregando…</p>}</div></main>

        <nav className="tabbar" aria-label="Atalhos">
          {TAB.map(([h, l, i]) => (
            <Link key={h} href={h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}><Icon name={i} size={22} /><span>{l}</span></Link>
          ))}
          <button onClick={() => setMenu(true)} className={menu ? 'on' : ''}><Icon name="grid" size={22} /><span>Mais</span></button>
        </nav>
      </div>
      {msg && <div className="toast" role="status">{msg}</div>}
    </AppCtx.Provider>
  );
}

function Login() {
  const [mode, setMode] = useState('entrar'); // entrar | criar | esqueci
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [name, setName] = useState('');
  const [see, setSee] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setOk('');
    if (mode === 'esqueci') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setBusy(false);
      if (error) setErr(error.message.includes('rate') ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : error.message);
      else setOk('Se esse e-mail tiver conta, chega um link para criar uma senha nova. Veja também a caixa de spam.');
      return;
    }
    if (mode === 'criar' && pass.length < 8) { setBusy(false); return setErr('Use uma senha com pelo menos 8 caracteres.'); }
    const fn = mode === 'entrar' ? supabase.auth.signInWithPassword : supabase.auth.signUp;
    const { data, error } = await fn.call(supabase.auth, { email, password: pass, ...(mode === 'criar' ? { options: { data: { name: name.trim() } } } : {}) });
    setBusy(false);
    if (error) setErr(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : /already registered/i.test(error.message) ? 'Esse e-mail já tem conta. Volte e entre com a sua senha.' : /weak|at least/i.test(error.message) ? 'Escolha uma senha mais forte.' : error.message);
    else if (mode === 'criar' && !data.session) setOk('Conta criada! Entre com seu e-mail e senha.');
  };
  const titles = { entrar: 'Entrar', criar: 'Criar meu perfil', esqueci: 'Enviar link' };
  return (
    <div className="login">
      <div className="login-art" aria-hidden="true"><div className="blob" /><div className="blob b2" /><div className="blob b3" /></div>
      <form className="login-card" onSubmit={submit}>
        <h1>{mode === 'criar' ? 'Criar meu perfil' : 'Meu Ano'}</h1>
        <p className="muted">{mode === 'criar' ? 'Seu progresso fica salvo e protegido por senha, em qualquer aparelho.' : mode === 'esqueci' ? 'Digite seu e-mail para receber o link de nova senha.' : 'Seus hábitos, estudos, leituras, séries e memórias num lugar só.'}</p>
        {mode === 'criar' && <><label className="lbl" htmlFor="nm">Seu nome</label><input id="nm" autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} /></>}
        <label className="lbl" htmlFor="em">E-mail</label>
        <input id="em" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== 'esqueci' && <>
          <label className="lbl" htmlFor="pw">Senha</label>
          <div className="pwr"><input id="pw" type={see ? 'text' : 'password'} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} minLength={6} required value={pass} onChange={(e) => setPass(e.target.value)} /><button type="button" onClick={() => setSee(!see)} aria-label={see ? 'Esconder senha' : 'Mostrar senha'}>{see ? 'Esconder' : 'Mostrar'}</button></div>
        </>}
        {err && <p className="form-msg">{err}</p>}
        {ok && <p className="form-ok">{ok}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Um momento…' : titles[mode]}</button>
        <div className="login-links">
          {mode === 'entrar' && <button type="button" className="link-btn" onClick={() => { setMode('esqueci'); setErr(''); setOk(''); }}>Esqueci minha senha</button>}
          <button type="button" className="link-btn" onClick={() => { setMode(mode === 'entrar' ? 'criar' : 'entrar'); setErr(''); setOk(''); }}>
            {mode === 'entrar' ? 'Criar meu perfil' : 'Voltar para entrar'}
          </button>
        </div>
      </form>
    </div>
  );
}

function NewPassword({ onDone }) {
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (p1.length < 6) return setErr('A senha precisa ter pelo menos 6 caracteres.');
    if (p1 !== p2) return setErr('As duas senhas não são iguais.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) setErr(error.message); else onDone();
  };
  return (
    <div className="login">
      <div className="login-art" aria-hidden="true"><div className="blob" /><div className="blob b2" /></div>
      <form className="login-card" onSubmit={submit}>
        <h1>Nova senha</h1>
        <p className="muted">Escolha uma senha nova para a sua conta.</p>
        <label className="lbl" htmlFor="np1">Nova senha</label>
        <input id="np1" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} />
        <label className="lbl" htmlFor="np2">Repita a senha</label>
        <input id="np2" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} />
        {err && <p className="form-msg">{err}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
    </div>
  );
}

function Setup() {
  return (
    <div className="login"><div className="login-card">
      <h1>Quase lá</h1>
      <p>Faltam as variáveis do Supabase na Vercel. Conecte a integração Supabase ao projeto e faça um novo deploy.</p>
    </div></div>
  );
}
