'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useApp, useLocal, useRows } from '@/lib/hooks';
import { addDays, longDate, MES, today } from '@/lib/dates';
import { checkPin, isOpen, makeLock, setOpen } from '@/lib/lock';
import { AutoText, Empty, Face, Icon, MOODS, PageHead, Seg, Sheet } from '@/components/ui';

const PROMPTS = [
  'O que fez meu coração ficar quentinho hoje?',
  'Uma coisa que eu faria diferente:',
  'Do que eu preciso agora?',
  'Uma pessoa por quem sou grata e por quê:',
  'O que me deixou orgulhosa hoje?',
  'Como quero me sentir amanhã?',
];
const hasText = (d) => d.journal || d.gratitude || d.learned;

export default function Diario() {
  const { profile } = useApp();
  const lock = profile?.diary_lock || null;
  const [open, setOpenState] = useState(null);
  useEffect(() => { setOpenState(!lock || isOpen(lock)); }, [lock]);

  if (open === null) return null;
  if (!open) return <LockScreen lock={lock} onOpen={() => { setOpen(lock); setOpenState(true); }} />;
  return <Journal lock={lock} onLock={() => { setOpen(null); setOpenState(false); }} />;
}

function LockScreen({ lock, onOpen }) {
  const { user, updateProfile, toast } = useApp();
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [pass, setPass] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    if (await checkPin(lock, pin)) onOpen(); else { setErr('Senha incorreta.'); setPin(''); }
    setBusy(false);
  };
  const reset = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: pass });
    setBusy(false);
    if (error) return setErr('A senha da conta não confere.');
    await updateProfile({ diary_lock: null }); toast('Senha do diário removida. Crie uma nova quando quiser.');
  };
  return (
    <div className="lock-wrap">
      <form className="card lock-card" onSubmit={forgot ? reset : submit}>
        <div className="lock-ic"><Icon name="key" size={30} /></div>
        <h1>Diário trancado</h1>
        {!forgot ? (
          <>
            <p className="muted">Digite a senha do diário para ler e escrever.</p>
            <input type="password" autoComplete="off" autoFocus value={pin} onChange={(e) => setPin(e.target.value)} aria-label="Senha do diário" className="pin-input" />
            {lock.hint && <p className="muted small" style={{ marginTop: 8 }}>Dica: {lock.hint}</p>}
            {err && <p className="form-msg">{err}</p>}
            <button className="btn full" disabled={busy || !pin}>{busy ? 'Conferindo…' : 'Abrir diário'}</button>
            <button type="button" className="link-btn" style={{ marginTop: 12 }} onClick={() => { setForgot(true); setErr(''); }}>Esqueci a senha do diário</button>
          </>
        ) : (
          <>
            <p className="muted">Confirme a senha da sua conta (a do login) para tirar a senha do diário. Seus registros continuam lá.</p>
            <input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} aria-label="Senha da conta" />
            {err && <p className="form-msg">{err}</p>}
            <button className="btn full" disabled={busy || !pass}>{busy ? 'Conferindo…' : 'Tirar senha do diário'}</button>
            <button type="button" className="link-btn" style={{ marginTop: 12 }} onClick={() => { setForgot(false); setErr(''); }}>Voltar</button>
          </>
        )}
      </form>
    </div>
  );
}

function Journal({ lock, onLock }) {
  const { user } = useApp();
  const [tab, setTab] = useLocal('diario-tab', 'escrever');
  const [sel, setSel] = useState(today());
  const [cfg, setCfg] = useState(false);
  const [days, D] = useRows('days', { order: 'day', asc: false });
  const save = (patch) => D.upsert({ user_id: user.id, day: sel, ...patch, updated_at: new Date().toISOString() }, 'user_id,day');
  const entries = useMemo(() => (days || []).filter(hasText), [days]);

  return (
    <div className="stack">
      <PageHead title="Diário" sub={lock ? 'Protegido com senha' : 'Só você lê estas páginas'}>
        <div className="row nowrap" style={{ gap: 6 }}>
          <button className="btn ghost sm" onClick={() => setCfg(true)}><Icon name="key" size={16} /> {lock ? 'Senha' : 'Criar senha'}</button>
          {lock && <button className="btn sm" onClick={onLock}><Icon name="key" size={16} /> Trancar</button>}
        </div>
      </PageHead>
      <Seg value={tab} onChange={setTab} options={[['escrever', 'Escrever'], ['ler', `Ler registros (${entries.length})`]]} />
      {tab === 'escrever'
        ? <Write sel={sel} setSel={setSel} days={days} save={save} />
        : <Read entries={entries} loading={!days} onEdit={(k) => { setSel(k); setTab('escrever'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
      <LockSettings open={cfg} onClose={() => setCfg(false)} lock={lock} />
    </div>
  );
}

function Write({ sel, setSel, days, save }) {
  const dd = (days || []).find((d) => d.day === sel) || {};
  const prompt = PROMPTS[Math.abs([...sel].reduce((a, c) => a + c.charCodeAt(0), 0)) % PROMPTS.length];
  return (
    <section className="card paper">
      <div className="calh">
        <button className="icon-btn" onClick={() => setSel(addDays(sel, -1))} aria-label="Dia anterior"><Icon name="left" /></button>
        <div style={{ textAlign: 'center' }}><h2>{longDate(sel)}</h2><span className="muted small">{sel.slice(0, 4)}</span></div>
        <button className="icon-btn" onClick={() => setSel(addDays(sel, 1))} aria-label="Próximo dia"><Icon name="right" /></button>
      </div>
      {dd.mood ? <p className="row muted small"><Face v={dd.mood} size={28} /> {MOODS[dd.mood]}{(dd.emotions || []).length ? ` · ${dd.emotions.join(', ')}` : ''}{dd.note ? ` · ${dd.note}` : ''}</p> : null}
      <label className="lbl" htmlFor="jg">Sou grata por…</label>
      <AutoText key={'g' + sel} id="jg" rows={3} value={dd.gratitude} placeholder="Três coisas boas de hoje" onSave={(gratitude) => save({ gratitude })} />
      <label className="lbl" htmlFor="jt">Querido diário</label>
      <AutoText key={'j' + sel} id="jt" rows={14} value={dd.journal} placeholder={prompt} onSave={(journal) => save({ journal })} />
      <label className="lbl" htmlFor="jl">O que aprendi / levo para amanhã</label>
      <AutoText key={'l' + sel} id="jl" rows={3} value={dd.learned} onSave={(learned) => save({ learned })} />
      {sel !== today() && <button className="btn ghost full" onClick={() => setSel(today())}>Ir para hoje</button>}
    </section>
  );
}

function Read({ entries, loading, onEdit }) {
  const [q, setQ] = useState('');
  const [ym, setYm] = useState('todos');
  const [view, setView] = useState(null);
  const months = [...new Set(entries.map((d) => d.day.slice(0, 7)))];
  const k = q.trim().toLowerCase();
  const list = entries.filter((d) => (ym === 'todos' || d.day.startsWith(ym)) && (!k || [d.journal, d.gratitude, d.learned, d.note].join(' ').toLowerCase().includes(k)));
  const groups = {}; list.forEach((d) => { (groups[d.day.slice(0, 7)] ||= []).push(d); });
  const md = today().slice(5);
  const memories = entries.filter((d) => d.day.slice(5) === md && d.day !== today());
  const idx = view ? list.findIndex((d) => d.day === view) : -1;
  const cur = idx >= 0 ? list[idx] : null;

  return (
    <>
      {memories.length > 0 && !k && ym === 'todos' && (
        <section className="card soft">
          <h3>Neste dia, em outros anos</h3>
          {memories.map((d) => <button key={d.day} className="entry" onClick={() => setView(d.day)}><b>{d.day.slice(0, 4)}</b><span>{d.journal || d.gratitude || d.learned}</span></button>)}
        </section>
      )}
      <div className="row">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar palavras no diário" aria-label="Buscar no diário" style={{ flex: '1 1 220px' }} />
        <select value={ym} onChange={(e) => setYm(e.target.value)} aria-label="Mês" style={{ flex: '0 1 200px' }}>
          <option value="todos">Todos os meses</option>
          {months.map((m) => <option key={m} value={m}>{MES[+m.slice(5) - 1]} de {m.slice(0, 4)}</option>)}
        </select>
      </div>
      {!loading && list.length === 0 && <Empty icon="pen">{q ? 'Nada encontrado com essa palavra.' : 'Suas páginas aparecem aqui quando você escrever.'}</Empty>}
      {Object.entries(groups).map(([m, ds]) => (
        <section key={m} className="stack">
          <h3 style={{ textTransform: 'capitalize' }}>{MES[+m.slice(5) - 1]} de {m.slice(0, 4)} <span className="muted small">· {ds.length} {ds.length === 1 ? 'página' : 'páginas'}</span></h3>
          <div className="read-grid">
            {ds.map((d) => (
              <button key={d.day} className="card read-card" onClick={() => setView(d.day)}>
                <div className="row between nowrap"><b style={{ textTransform: 'capitalize' }}>{longDate(d.day)}</b>{d.mood ? <Face v={d.mood} size={26} /> : null}</div>
                <p>{d.journal || d.gratitude || d.learned}</p>
              </button>
            ))}
          </div>
        </section>
      ))}
      <Sheet open={!!cur} onClose={() => setView(null)} title={cur ? `${longDate(cur.day)} de ${cur.day.slice(0, 4)}` : ''} wide>
        {cur && (
          <article className="reading">
            {cur.mood ? <p className="row muted"><Face v={cur.mood} size={30} /> {MOODS[cur.mood]}{(cur.emotions || []).length ? ` · ${cur.emotions.join(', ')}` : ''}</p> : null}
            {cur.note && <p className="quote">“{cur.note}”</p>}
            {cur.gratitude && <><h4>Sou grata por</h4><p>{cur.gratitude}</p></>}
            {cur.journal && <><h4>Querido diário</h4><p>{cur.journal}</p></>}
            {cur.learned && <><h4>O que aprendi</h4><p>{cur.learned}</p></>}
            <div className="row between" style={{ marginTop: 20 }}>
              <button className="btn ghost sm" disabled={idx >= list.length - 1} onClick={() => setView(list[idx + 1].day)}><Icon name="left" size={16} /> Anterior</button>
              <button className="btn sm" onClick={() => { setView(null); onEdit(cur.day); }}><Icon name="pen" size={16} /> Editar</button>
              <button className="btn ghost sm" disabled={idx <= 0} onClick={() => setView(list[idx - 1].day)}>Próxima <Icon name="right" size={16} /></button>
            </div>
          </article>
        )}
      </Sheet>
    </>
  );
}

function LockSettings({ open, onClose, lock }) {
  const { updateProfile, toast } = useApp();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [hint, setHint] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const done = () => { setP1(''); setP2(''); setHint(''); setErr(''); onClose(); };
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (p1.length < 4) return setErr('Use pelo menos 4 caracteres.');
    if (p1 !== p2) return setErr('As duas senhas não são iguais.');
    if (hint && hint.toLowerCase().includes(p1.toLowerCase())) return setErr('A dica não pode conter a senha.');
    setBusy(true);
    const l = await makeLock(p1, hint.trim());
    setOpen(l);
    await updateProfile({ diary_lock: l });
    setBusy(false);
    toast(lock ? 'Senha do diário trocada' : 'Diário protegido com senha'); done();
  };
  return (
    <Sheet open={open} onClose={done} title={lock ? 'Senha do diário' : 'Criar senha do diário'}>
      <form onSubmit={submit}>
        <p className="muted small">O diário passa a pedir esta senha sempre que você abrir o app de novo. Pode ser um PIN de números ou uma palavra.</p>
        <label className="lbl" htmlFor="dp1">{lock ? 'Nova senha' : 'Senha'}</label>
        <input id="dp1" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} />
        <label className="lbl" htmlFor="dp2">Repita a senha</label>
        <input id="dp2" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} />
        <label className="lbl" htmlFor="dph">Dica para lembrar (opcional)</label>
        <input id="dph" value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Ex.: aniversário da vovó" />
        {err && <p className="form-msg">{err}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Salvando…' : lock ? 'Trocar senha' : 'Proteger diário'}</button>
        {lock && <button type="button" className="link-btn danger" style={{ marginTop: 14 }} onClick={async () => { setOpen(null); await updateProfile({ diary_lock: null }); toast('Senha do diário removida'); done(); }}>Tirar a senha do diário</button>}
        <p className="muted small" style={{ marginTop: 14 }}>Se esquecer, dá para tirar a senha confirmando a senha da sua conta.</p>
      </form>
    </Sheet>
  );
}
