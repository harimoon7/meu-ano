'use client';
import { useState } from 'react';
import { useRows } from '@/lib/hooks';
import { addDays, addMonth, daysInMonth, longDate, monthEnd, pad, parse, shortDate, today, weekStart, ymLabel } from '@/lib/dates';
import { foodOf, FOODS, REASONS } from '@/lib/health';
import { Bars } from '@/components/charts';
import { ReminderBox } from '@/components/Reminders';
import { Filter, match, TagList, TagPicker } from '@/components/Tags';
import { ConfirmButton, Empty, Icon, PageHead, Sheet } from '@/components/ui';

const hhmm = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export default function Alimentacao() {
  const [rows, F] = useRows('food_logs', { order: 'day' });
  const [ym, setYm] = useState(today().slice(0, 7));
  const [form, setForm] = useState(null);
  const [f, setF] = useState({ q: '', tag: '' });
  const [kind, setKind] = useState('');
  const t = today(), all = rows || [], ws = weekStart(t), month = all.filter((r) => r.day.startsWith(ym));
  const count = (key) => { const c = {}; month.forEach((r) => [].concat(r[key] || []).forEach((k) => { c[k] = (c[k] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const kinds = count('kind'), reasons = count('reasons'), max = kinds[0]?.[1] || 1;
  const list = all.filter((r) => (!kind || r.kind === kind) && match(f, r.tags, r.title, r.note, foodOf(r.kind)[1], ...(r.reasons || []))).sort((a, b) => (b.day + (b.time || '')).localeCompare(a.day + (a.time || '')));
  return (
    <div className="stack">
      <PageHead title="Alimentação" sub="Registre quando comer besteira e veja o que costuma levar a isso" />
      <section className="card"><h3>O que foi?</h3><div className="foods">{FOODS.map(([k, l, c]) => <button key={k} style={{ '--fc': c }} onClick={() => setForm({ kind: k, day: t, time: hhmm() })}><i />{l}</button>)}</div></section>
      <section className="card stat"><div><b>{all.filter((r) => r.day >= ws && r.day <= t).length}</b>nesta semana</div><div><b>{all.filter((r) => r.day >= addDays(ws, -7) && r.day < ws).length}</b>na semana passada</div><div><b>{month.length}</b>em {ymLabel(ym)}</div><div><b>{new Set(month.map((r) => r.day)).size}</b>dias com registro</div></section>
      <div className="grid2">
        <section className="card">
          <div className="calh"><button className="icon-btn" onClick={() => setYm(addMonth(ym, -1))} aria-label="Mês anterior"><Icon name="left" /></button><h2>{ymLabel(ym)}</h2><button className="icon-btn" disabled={ym >= t.slice(0, 7)} onClick={() => setYm(addMonth(ym, 1))} aria-label="Próximo mês"><Icon name="right" /></button></div>
          <div className="dows">{['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <span key={d}>{d}</span>)}</div>
          <div className="hcal">{Array.from({ length: (parse(ym + '-01').getDay() + 6) % 7 }, (_, i) => <span key={'e' + i} />)}{Array.from({ length: daysInMonth(ym) }, (_, i) => { const k = `${ym}-${pad(i + 1)}`, l = month.filter((r) => r.day === k); return <button key={k} disabled={k > t} className={k === t ? 'tod' : ''} onClick={() => setForm({ kind: 'fastfood', day: k, time: k === t ? hhmm() : '' })} aria-label={`${longDate(k)}: ${l.map((r) => foodOf(r.kind)[1]).join(', ') || 'sem registro'}`}><small>{i + 1}</small><span className="fdots">{l.slice(0, 4).map((r) => <i key={r.id} style={{ background: foodOf(r.kind)[2] }} />)}</span></button>; })}</div>
        </section>
        <section className="card">
          <h3>Tipos no mês</h3>{!kinds.length && <p className="muted small" style={{ marginTop: 8 }}>Sem registros em {ymLabel(ym)}.</p>}{kinds.map(([k, n]) => <div key={k} className="kbar"><span>{foodOf(k)[1]}</span><div className="bar"><span style={{ width: (n / max) * 100 + '%', background: foodOf(k)[2] }} /></div><b>{n}</b></div>)}
          {reasons.length > 0 && <><span className="lbl">O que levou a isso</span><div className="chips">{reasons.map(([r, n]) => <span key={r} className="chip">{r} · {n}</span>)}</div></>}
          <span className="lbl">Por semana</span><Bars height={130} items={Array.from({ length: 8 }, (_, i) => { const w = addDays(ws, (i - 7) * 7), n = all.filter((r) => r.day >= w && r.day <= addDays(w, 6)).length; return [`${+w.slice(8)}/${+w.slice(5, 7)}`, n, n]; })} />
        </section>
      </div>
      {all.length > 0 && <section className="card"><h3 style={{ marginBottom: 12 }}>Histórico</h3><Filter f={f} onChange={setF}><select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo"><option value="">Todos os tipos</option>{FOODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Filter>
        {!list.length && <Empty icon="food">Nada com esse filtro.</Empty>}{list.slice(0, 60).map((r) => <button key={r.id} className="entry" onClick={() => setForm(r)}><b style={{ textTransform: 'none' }}><i className="dot" style={{ background: foodOf(r.kind)[2] }} /> {r.title || foodOf(r.kind)[1]}</b><span>{[shortDate(r.day), r.time, r.title ? foodOf(r.kind)[1] : null, (r.reasons || []).join(', '), r.note].filter(Boolean).join(' · ')}</span><TagList value={r.tags} /></button>)}</section>}
      <ReminderBox kind="alimentacao" />
      {form && <Form key={form.id || form.kind + form.day} r={form} onClose={() => setForm(null)} onSave={(v) => { if (form.id) F.update(form.id, v); else F.insert(v); setForm(null); }} onDelete={form.id ? () => { F.remove(form.id); setForm(null); } : null} />}
    </div>
  );
}
function Form({ r, onClose, onSave, onDelete }) {
  const [f, setF] = useState({ kind: r.kind, day: r.day, time: r.time || '', title: r.title || '', reasons: r.reasons || [], note: r.note || '', tags: r.tags || [] });
  const set = (p) => setF({ ...f, ...p });
  return <Sheet open onClose={onClose} title={r.id ? 'Editar registro' : 'Novo registro'}><form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, time: f.time || null, title: f.title.trim() || null, note: f.note.trim() || null }); }}>
    <div className="chips">{FOODS.map(([k, l, c]) => <button type="button" key={k} className={'chip' + (f.kind === k ? ' pink' : '')} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}><i className="dot" style={{ background: c }} />{l}</button>)}</div>
    <label className="lbl" htmlFor="ft">O que você comeu? (opcional)</label><input id="ft" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Hambúrguer com batata" />
    <div className="fields"><div><label className="lbl" htmlFor="fd">Dia</label><input id="fd" type="date" required max={today()} value={f.day} onChange={(e) => set({ day: e.target.value })} /></div><div><label className="lbl" htmlFor="fh">Hora</label><input id="fh" type="time" value={f.time} onChange={(e) => set({ time: e.target.value })} /></div></div>
    <span className="lbl">O que levou a isso?</span><div className="chips">{REASONS.map((x) => { const on = f.reasons.includes(x); return <button type="button" key={x} className={'chip' + (on ? ' pink' : '')} aria-pressed={on} onClick={() => set({ reasons: on ? f.reasons.filter((y) => y !== x) : [...f.reasons, x] })}>{x}</button>; })}</div>
    <label className="lbl" htmlFor="fn">Observação</label><input id="fn" value={f.note} onChange={(e) => set({ note: e.target.value })} /><TagPicker value={f.tags} onChange={(tags) => set({ tags })} /><button className="btn full">Salvar</button>{onDelete && <div style={{ marginTop: 12 }}><ConfirmButton onConfirm={onDelete}>Apagar</ConfirmButton></div>}</form></Sheet>;
}
