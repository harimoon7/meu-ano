'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase, configured } from '@/lib/supabase';
import { AppCtx } from '@/lib/hooks';
import { Icon } from './ui';
import Onboarding from './Onboarding';

export const NAV_MAIN = [
  ['/', 'Hoje', 'sun'],
  ['/diario', 'Diário', 'pen'],
  ['/estudos', 'Estudos', 'cap'],
  ['/livros', 'Livros', 'book'],
  ['/telas', 'Telas', 'film'],
  ['/perfil', 'Perfil', 'user'],
];
export const NAV_DAY = [
  ['/habitos', 'Hábitos', 'leaf'],
  ['/humor', 'Humor', 'smile'],
  ['/metas', 'Metas do ano', 'target'],
  ['/vida', 'Áreas da vida', 'wheel'],
];

export default function Shell({ children }) {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [msg, setMsg] = useState('');
  const path = usePathname();

  const toast = useCallback((t) => { setMsg(t); clearTimeout(window.__toastT); window.__toastT = setTimeout(() => setMsg(''), 4000); }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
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

  useEffect(() => { if (profile?.theme) document.documentElement.dataset.theme = profile.theme; }, [profile?.theme]);
  const [redo, setRedo] = useState(false);

  if (!configured) return <Setup />;
  if (session === undefined) return <div className="splash"><div className="blob" /><p>Meu Ano</p></div>;
  if (!session) return <Login />;

  const active = (h) => (h === '/' ? path === '/' : path.startsWith(h));
  return (
    <AppCtx.Provider value={{ user: session.user, profile, updateProfile, toast, isPinned, togglePin, personalize: () => setRedo(true) }}>
      {profile && (!profile.onboarded || redo) && <Onboarding profile={profile} updateProfile={updateProfile} onDone={() => { setRedo(false); window.location.reload(); }} />}
      <div className="app">
        <aside className="side">
          <Link href="/" className="brand"><span className="brand-dot" />Meu Ano</Link>
          <nav>
            {NAV_MAIN.slice(0, 1).concat(NAV_DAY, NAV_MAIN.slice(1)).map(([h, l, i]) => (
              <Link key={h} href={h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}><Icon name={i} size={20} />{l}</Link>
            ))}
          </nav>
          <button className="side-out" onClick={() => supabase.auth.signOut()}><Icon name="logout" size={18} />Sair</button>
        </aside>
        <main className="main">{children}</main>
        <nav className="tabbar" aria-label="Navegação">
          {NAV_MAIN.map(([h, l, i]) => (
            <Link key={h} href={h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}><Icon name={i} size={22} /><span>{l}</span></Link>
          ))}
        </nav>
      </div>
      {msg && <div className="toast" role="status">{msg}</div>}
    </AppCtx.Provider>
  );
}

function Login() {
  const [mode, setMode] = useState('entrar');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const fn = mode === 'entrar' ? supabase.auth.signInWithPassword : supabase.auth.signUp;
    const { data, error } = await fn.call(supabase.auth, { email, password: pass });
    setBusy(false);
    if (error) setErr(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message);
    else if (mode === 'criar' && !data.session) setErr('Conta criada! Confirme pelo link que chegou no seu e-mail e depois entre aqui.');
  };
  return (
    <div className="login">
      <div className="login-art" aria-hidden="true">
        <div className="blob" /><div className="blob b2" /><div className="blob b3" />
      </div>
      <form className="login-card" onSubmit={submit}>
        <h1>Meu Ano</h1>
        <p className="muted">Seus hábitos, estudos, leituras, séries e memórias num lugar só.</p>
        <label className="lbl" htmlFor="em">E-mail</label>
        <input id="em" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="lbl" htmlFor="pw">Senha</label>
        <input id="pw" type="password" autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} minLength={6} required value={pass} onChange={(e) => setPass(e.target.value)} />
        {err && <p className="form-msg">{err}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Um momento…' : mode === 'entrar' ? 'Entrar' : 'Criar minha conta'}</button>
        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'entrar' ? 'criar' : 'entrar'); setErr(''); }}>
          {mode === 'entrar' ? 'Ainda não tenho conta' : 'Já tenho conta'}
        </button>
      </form>
    </div>
  );
}

function Setup() {
  return (
    <div className="login"><div className="login-card">
      <h1>Quase lá</h1>
      <p>Faltam as variáveis do Supabase. Na Vercel, abra o projeto, vá em <b>Settings → Environment Variables</b> e cadastre
        <code> NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> e <code>SUPABASE_SERVICE_ROLE_KEY</code>. Depois faça um novo deploy.</p>
    </div></div>
  );
}
