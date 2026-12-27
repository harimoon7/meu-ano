'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/lib/hooks';
import { today } from '@/lib/dates';
import { Icon, PageHead } from '@/components/ui';

const TABLES = ['habits', 'habit_logs', 'days', 'todos', 'tags', 'water_logs', 'activity_goals', 'activities', 'food_logs', 'hair_logs', 'body_logs', 'goals', 'wishlist', 'books', 'reading_logs', 'book_comments', 'book_collections', 'media', 'watch_logs', 'media_characters', 'media_episodes', 'media_images', 'subjects', 'study_sessions', 'study_goals', 'life_ratings', 'year_notes', 'posts', 'reminders'];
export default function Conta() {
  const { user, profile, toast, signOut } = useApp();
  const [f, setF] = useState({ cur: '', p1: '', p2: '' }), [show, setShow] = useState(false);
  const [err, setErr] = useState(''), [busy, setBusy] = useState('');
  const [file, setFile] = useState(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const change = async (e) => {
    e.preventDefault(); setErr('');
    if (f.p1.length < 8) return setErr('A senha nova precisa ter pelo menos 8 caracteres.');
    if (f.p1 !== f.p2) return setErr('As duas senhas novas não são iguais.');
    setBusy('senha');
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: user.email, password: f.cur });
    const { error: e2 } = e1 ? {} : await supabase.auth.updateUser({ password: f.p1 });
    setBusy('');
    if (e1) return setErr(e1.message === 'Invalid login credentials' ? 'A senha atual está incorreta.' : 'Não consegui conferir a senha. Tente de novo.');
    if (e2) return setErr(/different/.test(e2.message) ? 'A senha nova precisa ser diferente da atual.' : 'Não consegui trocar a senha: ' + e2.message);
    setF({ cur: '', p1: '', p2: '' }); toast('Senha alterada');
  };
  const backup = async () => {
    setBusy('copia');
    try {
      const { widget_token, diary_lock, ...perfil } = profile, out = { app: 'Meu Ano', gerado_em: new Date().toISOString(), perfil };
      for (const t of TABLES) {
        out[t] = [];
        for (let i = 0; ; i += 1000) {
          const { data, error } = await supabase.from(t).select('*').order('id').range(i, i + 999);
          if (error) { if (/exist|schema cache/i.test(error.message)) break; throw error; }
          out[t].push(...data); if (data.length < 1000) break;
        }
      }
      const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), total = TABLES.reduce((a, t) => a + out[t].length, 0);
      setFile({ url: URL.createObjectURL(blob), name: `meu-ano-${today()}.json`, total });
    } catch { toast('Não consegui montar a cópia. Tente de novo.'); } finally { setBusy(''); }
  };
  const inp = (k, l, ac) => <><label className="lbl" htmlFor={'c' + k}>{l}</label><input id={'c' + k} type={show ? 'text' : 'password'} autoComplete={ac} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></>;
  return (
    <div className="stack">
      <PageHead title="Minha conta" sub="Seu acesso e seus dados" />
      <section className="card"><h3>{profile?.nickname || profile?.name}</h3><p className="muted" style={{ overflowWrap: 'anywhere' }}>{user?.email}</p><p style={{ marginTop: 10 }}>Tudo o que você registra fica salvo nesta conta. Para continuar em outro celular ou no computador, entre com o mesmo e-mail e senha.</p></section>
      <div className="grid2">
        <form className="card" onSubmit={change}><h3>Trocar senha</h3>{inp('cur', 'Senha atual', 'current-password')}{inp('p1', 'Senha nova', 'new-password')}{inp('p2', 'Repita a senha nova', 'new-password')}
          <label className="row nowrap" style={{ marginTop: 10 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Mostrar senhas</label>{err && <p className="form-msg">{err}</p>}<button className="btn full" disabled={busy === 'senha'}>{busy === 'senha' ? 'Salvando…' : 'Trocar senha'}</button></form>
        <section className="card"><h3>Cópia dos seus dados</h3><p style={{ margin: '8px 0 12px' }}>Gera um arquivo com todos os seus registros. Ele inclui o diário e o humor, então guarde em um lugar seguro. As fotos não entram.</p>
          {file ? <a className="btn" href={file.url} download={file.name}>Baixar {file.total} registros</a> : <button className="btn" disabled={busy === 'copia'} onClick={backup}>{busy === 'copia' ? 'Juntando…' : 'Preparar cópia'}</button>}</section>
      </div>
      <button className="btn ghost" style={{ alignSelf: 'center' }} onClick={signOut}><Icon name="logout" size={18} /> Sair da conta</button>
    </div>
  );
}
