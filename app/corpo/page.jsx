'use client';
import { useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { fmt, shortDate, today } from '@/lib/dates';
import { ReminderBox } from '@/components/Reminders';
import { LineChart } from '@/components/charts';
import { ConfirmButton, Empty, Icon, PageHead, Seg, Sheet } from '@/components/ui';

const F = [['weight', 'Peso', 'kg'], ['waist', 'Cintura', 'cm'], ['hip', 'Quadril', 'cm'], ['chest', 'Peito', 'cm'], ['arm', 'Braço', 'cm'], ['thigh', 'Coxa', 'cm']];
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return n > 0 ? n : null; };

export default function Corpo() {
  const { user, profile, updateProfile } = useApp();
  const [rows, B] = useRows('body_logs', { order: 'day', asc: true });
  const [m, setM] = useState('weight');
  const [open, setOpen] = useState(null);
  const list = (rows || []).slice().sort((a, b) => a.day.localeCompare(b.day));
  const [, label, unit] = F.find((f) => f[0] === m);
  const pts = list.filter((r) => r[m] != null).map((r) => ({ day: r.day, v: +r[m] }));
  const w = list.filter((r) => r.weight != null), last = w[w.length - 1], diff = w.length > 1 ? last.weight - w[0].weight : null;
  const h = +profile?.height_cm || null, goal = +profile?.weight_goal || null;
  const bmi = last && h ? last.weight / (h / 100) ** 2 : null;

  return (
    <div className="stack">
      <PageHead title="Peso e medidas" sub="Seu histórico em um gráfico só"><button className="btn" onClick={() => setOpen({ day: today() })}><Icon name="plus" size={18} /> Registrar</button></PageHead>
      <section className="card stat">
        <div><b>{last ? `${fmt(+last.weight)} kg` : '–'}</b>{last ? `peso em ${shortDate(last.day)}` : 'peso atual'}</div>
        <div><b>{h ? `${fmt(h / 100, 2)} m` : '–'}</b>altura</div>
        {diff != null && <div><b>{diff > 0 ? '+' : ''}{fmt(diff)} kg</b>desde {shortDate(w[0].day)}</div>}
        {bmi && <div><b>{fmt(bmi)}</b>IMC</div>}
      </section>
      <div className="grid2">
        <section className="card">
          <Seg value={m} onChange={setM} options={F.map(([v, l]) => [v, l])} />
          <div style={{ marginTop: 14 }}>{pts.length ? <LineChart points={pts} unit={unit} label={label} goal={m === 'weight' ? goal : null} /> : <Empty icon="scale">Sem registro de {label.toLowerCase()} ainda.</Empty>}</div>
        </section>
        <section className="card">
          <h3>Meus dados</h3>
          <Num id="hc" label="Altura (cm)" value={h} placeholder="165" onSave={(v) => updateProfile({ height_cm: v })} />
          <Num id="gw" label="Meta de peso (kg, opcional)" value={goal} onSave={(v) => updateProfile({ weight_goal: v })} />
          <p className="muted small" style={{ marginTop: 10 }}>O IMC só relaciona peso e altura. Ele não separa músculo de gordura.</p>
        </section>
      </div>
      {list.length > 0 && <section className="card"><h3>Registros</h3>{list.slice().reverse().map((r) => (
        <button key={r.id} className="entry" onClick={() => setOpen(r)}><b>{shortDate(r.day)} {r.day.slice(0, 4)}</b><span>{F.filter(([k]) => r[k] != null).map(([k, l, u]) => `${l} ${fmt(+r[k])} ${u}`).join(' · ')}{r.note ? ` · ${r.note}` : ''}</span></button>
      ))}</section>}
      <ReminderBox kind="corpo" />
      {open && <Form key={open.id || 'new'} init={open} onClose={() => setOpen(null)} onDelete={open.id ? () => { B.remove(open.id); setOpen(null); } : null}
        onSave={(v) => { const old = list.find((r) => r.day === v.day && r.id !== open.id); if (open.id && v.day !== open.day) B.remove(open.id);
          const vals = { user_id: user.id, day: v.day, note: v.note || old?.note || null }; F.forEach(([k]) => { vals[k] = v[k] ?? old?.[k] ?? null; });
          B.upsert(vals, 'user_id,day'); setOpen(null); }} />}
    </div>
  );
}
function Num({ id, label, value, onSave, placeholder }) {
  const [v, setV] = useState(null);
  return <form onSubmit={(e) => { e.preventDefault(); onSave(num(v ?? value)); setV(null); }}><label className="lbl" htmlFor={id}>{label}</label><div className="row nowrap"><input id={id} inputMode="decimal" value={v ?? value ?? ''} placeholder={placeholder} onChange={(e) => setV(e.target.value)} /><button className="btn ghost">Salvar</button></div></form>;
}
function Form({ init, onSave, onClose, onDelete }) {
  const [f, setF] = useState({ day: init.day, note: init.note || '', ...Object.fromEntries(F.map(([k]) => [k, init[k] ?? ''])) });
  const [err, setErr] = useState('');
  const submit = (e) => { e.preventDefault(); const v = { day: f.day, note: f.note.trim() }; F.forEach(([k]) => { v[k] = num(f[k]); }); if (!F.some(([k]) => v[k])) return setErr('Preencha pelo menos uma medida.'); onSave(v); };
  return (
    <Sheet open onClose={onClose} title="Peso e medidas">
      <form onSubmit={submit}>
        <label className="lbl" htmlFor="bd">Dia</label><input id="bd" type="date" required max={today()} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} />
        <div className="fields">{F.map(([k, l, u]) => <div key={k}><label className="lbl" htmlFor={'b' + k}>{l} ({u})</label><input id={'b' + k} inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>)}</div>
        <label className="lbl" htmlFor="bn">Observação</label><input id="bn" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        {err && <p className="form-msg">{err}</p>}
        <button className="btn full">Salvar</button>
        {onDelete && <div style={{ marginTop: 12 }}><ConfirmButton onConfirm={onDelete}>Apagar registro</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}
