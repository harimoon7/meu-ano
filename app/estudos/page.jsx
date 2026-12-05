'use client';
import { useEffect, useMemo, useState } from 'react';
import { useLocal, useRows } from '@/lib/hooks';
import { addDays, DOW, hm, pad, parse, shortDate, today, weekStart } from '@/lib/dates';
import { Bar, ConfirmButton, Empty, Icon, PageHead, Sheet } from '@/components/ui';

const COLORS = ['#ff8fb1', '#b59cff', '#7fd6b6', '#ffc76b', '#8cc4ff', '#ff9f8f', '#f7a8e0', '#9ad0a5'];
const fmtClock = (ms) => { const s = Math.floor(ms / 1000); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`; };

export default function Estudos() {
  const t = today(), ws = weekStart(t);
  const [subjects, S] = useRows('subjects', { order: 'created_at', asc: true });
  const [sessions, SS] = useRows('study_sessions', { gte: { day: addDays(t, -120) }, order: 'created_at' });
  const [goals, G] = useRows('study_goals', { order: 'created_at', asc: true });
  const [subOpen, setSubOpen] = useState(null); // null | 'new' | subject
  const [manual, setManual] = useState(false);
  const [goal, setGoal] = useState('');
  const [goalSub, setGoalSub] = useState('');

  const subs = subjects || [], sess = sessions || [];
  const subOf = (id) => subs.find((s) => s.id === id);
  const sumWhere = (fn) => sess.filter(fn).reduce((a, s) => a + +s.minutes, 0);
  const todayMin = sumWhere((s) => s.day === t);
  const weekMin = sumWhere((s) => s.day >= ws);
  const monthMin = sumWhere((s) => s.day.startsWith(t.slice(0, 7)));
  const last7 = Array.from({ length: 7 }, (_, i) => { const k = addDays(t, i - 6); return [k, sumWhere((s) => s.day === k)]; });
  const max7 = Math.max(60, ...last7.map((x) => x[1]));

  return (
    <div className="stack">
      <PageHead title="Estudos" sub="Disciplinas, horas estudadas e objetivos">
        <button className="btn ghost" onClick={() => setManual(true)}>Registrar manualmente</button>
        <button className="btn" onClick={() => setSubOpen('new')}><Icon name="plus" size={18} /> Disciplina</button>
      </PageHead>

      <div className="grid2">
        <Timer subs={subs} onFinish={(v) => SS.insert(v)} onNewSubject={() => setSubOpen('new')} />
        <section className="card">
          <div className="stat"><div><b>{hm(todayMin)}</b>hoje</div><div><b>{hm(weekMin)}</b>nesta semana</div><div><b>{hm(monthMin)}</b>neste mês</div></div>
          <div className="mbars" style={{ gridTemplateColumns: 'repeat(7, minmax(0,1fr))', height: 140, marginTop: 18 }}>
            {last7.map(([k, m]) => <div key={k}><span>{m ? hm(m) : ''}</span><i style={{ height: `${Math.max(3, (m / max7) * 100)}%`, background: m ? 'linear-gradient(180deg, var(--pink), var(--lilac))' : 'var(--card2)' }} />{DOW[parse(k).getDay()]}</div>)}
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Meta da semana por disciplina</h2>
        {subjects && subs.length === 0 && <Empty icon="cap">Cadastre suas disciplinas para começar.</Empty>}
        <div className="grid-cards" style={{ marginTop: 12 }}>
          {subs.map((s) => {
            const m = sumWhere((x) => x.subject_id === s.id && x.day >= ws);
            return (
              <button key={s.id} className="card soft" style={{ textAlign: 'left', height: 'auto', padding: 16 }} onClick={() => setSubOpen(s)}>
                <div className="row nowrap"><i className="dot" style={{ background: s.color }} /><b style={{ flex: 1 }}>{s.name}</b><span className="muted small">{hm(m)} / {hm(s.week_goal_min)}</span></div>
                <div style={{ marginTop: 10 }}><Bar p={m / (s.week_goal_min || 1)} color={s.color} /></div>
                <p className="muted small" style={{ marginTop: 6 }}>{hm(sumWhere((x) => x.subject_id === s.id))} nos últimos 4 meses</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h2>Objetivos de estudo</h2>
          <form className="stack" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (!goal.trim()) return; G.insert({ title: goal.trim(), subject_id: goalSub || null }); setGoal(''); }}>
            <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ex.: Terminar o módulo 3 até sexta" aria-label="Novo objetivo" />
            <div className="row nowrap">
              <select value={goalSub} onChange={(e) => setGoalSub(e.target.value)} aria-label="Disciplina"><option value="">Geral</option>{subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <button className="btn">Adicionar</button>
            </div>
          </form>
          <div style={{ marginTop: 10 }}>
            {(goals || []).map((g) => (
              <div key={g.id} className={'todo' + (g.done ? ' done' : '')}>
                <input type="checkbox" checked={g.done} onChange={() => G.update(g.id, { done: !g.done })} aria-label={`Concluir ${g.title}`} />
                <span>{g.title}{subOf(g.subject_id) && <span className="chip" style={{ marginLeft: 8 }}><i className="dot" style={{ background: subOf(g.subject_id).color, width: 8, height: 8 }} />{subOf(g.subject_id).name}</span>}</span>
                <button className="icon-btn" style={{ width: 36, minHeight: 36 }} onClick={() => G.remove(g.id)} aria-label="Remover"><Icon name="x" size={16} /></button>
              </div>
            ))}
            {goals && goals.length === 0 && <p className="muted small">Nenhum objetivo ainda.</p>}
          </div>
        </section>
        <section className="card">
          <h2>Sessões recentes</h2>
          {sess.length === 0 && <p className="muted small" style={{ marginTop: 10 }}>Use o cronômetro e suas sessões aparecem aqui.</p>}
          <div style={{ marginTop: 8 }}>
            {sess.slice(0, 15).map((s) => (
              <div key={s.id} className="todo">
                <i className="dot" style={{ background: subOf(s.subject_id)?.color || 'var(--mute)' }} />
                <span><b>{subOf(s.subject_id)?.name || 'Sem disciplina'}</b> · {hm(s.minutes)}<br /><span className="muted small">{shortDate(s.day)}{s.note ? ` · ${s.note}` : ''}</span></span>
                <ConfirmButton onConfirm={() => SS.remove(s.id)}>Apagar</ConfirmButton>
              </div>
            ))}
          </div>
        </section>
      </div>

      <SubjectForm value={subOpen} onClose={() => setSubOpen(null)} S={S} />
      <ManualForm open={manual} onClose={() => setManual(false)} subs={subs} onSave={(v) => SS.insert(v)} />
    </div>
  );
}

function Timer({ subs, onFinish, onNewSubject }) {
  const [tm, setTm] = useLocal('meuano-timer', null); // { subject_id, start, acc, running }
  const [, tick] = useState(0);
  const [sub, setSub] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { if (!tm?.running) return; const i = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(i); }, [tm?.running]);
  const elapsed = tm ? tm.acc + (tm.running ? Date.now() - tm.start : 0) : 0;
  const cur = tm?.subject_id ?? sub;

  const start = () => setTm({ subject_id: sub || subs[0]?.id || null, start: Date.now(), acc: 0, running: true });
  const pause = () => setTm({ ...tm, acc: elapsed, running: false });
  const resume = () => setTm({ ...tm, start: Date.now(), running: true });
  const finish = () => {
    const minutes = Math.round((elapsed / 60000) * 10) / 10;
    if (minutes >= 1) onFinish({ subject_id: tm.subject_id, day: today(), minutes, note: note.trim() || null });
    setTm(null); setNote('');
  };

  return (
    <section className="timer">
      <h2>Cronômetro</h2>
      {subs.length === 0 ? (
        <p style={{ marginTop: 12 }}>Crie uma disciplina para usar o cronômetro. <button className="btn sm" onClick={onNewSubject}>Criar</button></p>
      ) : (
        <>
          <select style={{ marginTop: 12 }} value={cur || ''} disabled={!!tm} onChange={(e) => setSub(e.target.value)} aria-label="Disciplina">
            {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="clock" aria-live="off">{fmtClock(elapsed)}</div>
          <div className="row" style={{ justifyContent: 'center' }}>
            {!tm && <button className="btn" onClick={start}><Icon name="play" size={18} fill /> Começar</button>}
            {tm?.running && <button className="btn ghost" onClick={pause}><Icon name="pause" size={18} fill /> Pausar</button>}
            {tm && !tm.running && <button className="btn ghost" onClick={resume}><Icon name="play" size={18} fill /> Continuar</button>}
            {tm && <button className="btn" onClick={finish}><Icon name="stop" size={16} fill /> Concluir</button>}
          </div>
          {tm && <input style={{ marginTop: 14 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que você estudou? (opcional)" aria-label="Anotação da sessão" />}
          <p className="small" style={{ marginTop: 12, opacity: 0.75 }}>Pode fechar o app: o tempo continua contando.{tm && elapsed < 60000 ? ' Sessões com menos de 1 minuto não são salvas.' : ''}</p>
        </>
      )}
    </section>
  );
}

function SubjectForm({ value, onClose, S }) {
  const s = value && value !== 'new' ? value : null;
  const [f, setF] = useState(null);
  const cur = f && f._k === (s?.id || 'new') ? f : { _k: s?.id || 'new', name: s?.name || '', color: s?.color || COLORS[0], hours: s ? s.week_goal_min / 60 : 5 };
  const set = (p) => setF({ ...cur, ...p });
  const save = (e) => {
    e.preventDefault(); if (!cur.name.trim()) return;
    const v = { name: cur.name.trim(), color: cur.color, week_goal_min: Math.round((+cur.hours || 0) * 60) };
    if (s) S.update(s.id, v); else S.insert(v);
    setF(null); onClose();
  };
  return (
    <Sheet open={!!value} onClose={() => { setF(null); onClose(); }} title={s ? 'Editar disciplina' : 'Nova disciplina'}>
      <form onSubmit={save}>
        <label className="lbl" htmlFor="sn">Nome</label>
        <input id="sn" value={cur.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Cálculo, Inglês, Direito Tributário" />
        <label className="lbl">Cor</label>
        <div className="row">{COLORS.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={cur.color === c} onClick={() => set({ color: c })} style={{ width: 40, minHeight: 40, padding: 0, borderRadius: '50%', background: c, outline: cur.color === c ? '3px solid var(--ink)' : 'none', outlineOffset: 2 }} />)}</div>
        <label className="lbl" htmlFor="sh">Meta semanal (horas)</label>
        <input id="sh" type="number" min="0" step="0.5" inputMode="decimal" value={cur.hours} onChange={(e) => set({ hours: e.target.value })} />
        <button className="btn full">{s ? 'Salvar' : 'Criar disciplina'}</button>
        {s && <div style={{ marginTop: 12, textAlign: 'center' }}><ConfirmButton onConfirm={() => { S.remove(s.id); onClose(); }}>Apagar disciplina e suas sessões</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}

function ManualForm({ open, onClose, subs, onSave }) {
  const [f, setF] = useState({ subject_id: '', day: today(), h: 0, m: 30, note: '' });
  const submit = (e) => {
    e.preventDefault();
    const minutes = (+f.h || 0) * 60 + (+f.m || 0); if (minutes <= 0) return;
    onSave({ subject_id: f.subject_id || subs[0]?.id || null, day: f.day, minutes, note: f.note.trim() || null });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Registrar estudo">
      <form onSubmit={submit}>
        <label className="lbl" htmlFor="ms">Disciplina</label>
        <select id="ms" value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })}>{subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <label className="lbl" htmlFor="md">Dia</label>
        <input id="md" type="date" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} />
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mh">Horas</label><input id="mh" type="number" min="0" inputMode="numeric" value={f.h} onChange={(e) => setF({ ...f, h: e.target.value })} /></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="mm">Minutos</label><input id="mm" type="number" min="0" max="59" inputMode="numeric" value={f.m} onChange={(e) => setF({ ...f, m: e.target.value })} /></div>
        </div>
        <label className="lbl" htmlFor="mn">Anotação</label>
        <input id="mn" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        <button className="btn full">Salvar</button>
      </form>
    </Sheet>
  );
}
