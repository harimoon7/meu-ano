'use client';
import { useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { addDays, dayParam, DOW, longDate, parse, today } from '@/lib/dates';
import { liters, useWater } from '@/lib/health';
import { ReminderBox } from '@/components/Reminders';
import { Bars } from '@/components/charts';
import { Empty, Icon, PageHead } from '@/components/ui';

export default function Agua() {
  const [day, setDay] = useState(() => dayParam() || today());
  return (
    <div className="stack">
      <PageHead title="Água" sub="Cada toque soma no total do dia e no hábito Água" />
      <div className="calh" style={{ marginBottom: 0 }}>
        <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="Dia anterior"><Icon name="left" /></button>
        <h2 style={{ fontSize: 'calc(18px * var(--fs, 1))' }}>{day === today() ? 'Hoje' : longDate(day)}</h2>
        <button className="icon-btn" disabled={day >= today()} onClick={() => setDay(addDays(day, 1))} aria-label="Próximo dia"><Icon name="right" /></button>
      </div>
      <Day key={day} day={day} />
      <ReminderBox kind="agua" />
    </div>
  );
}

function Day({ day }) {
  const { profile, updateProfile } = useApp();
  const W = useWater(day);
  const from = addDays(today(), -13);
  const [hist] = useRows('water_logs', { gte: { day: from }, order: 'day', asc: true });
  const [ml, setMl] = useState('');
  const [goal, setGoal] = useState('');
  const p = Math.min(W.total / W.goal, 1), left = W.goal - W.total;
  const totals = Array.from({ length: 14 }, (_, i) => { const k = addDays(from, i); return [k, k === day ? W.total : (hist || []).filter((r) => r.day === k).reduce((a, r) => a + r.ml, 0)]; });
  const hit = totals.filter((t) => t[1] >= W.goal).length;
  return (
    <div className="grid2">
      <section className="card water">
        <div className="glass" role="img" aria-label={`${liters(W.total)} de ${liters(W.goal)}`}><span style={{ height: p * 100 + '%' }} /><b>{Math.round((W.total / W.goal) * 100)}%</b></div>
        <div className="stack">
          <div><strong className="bignum">{liters(W.total)}</strong><p className="muted">{left > 0 ? `faltam ${liters(left)} para a meta de ${liters(W.goal)}` : `meta de ${liters(W.goal)} batida`}</p></div>
          <div className="water-btns">{[200, 300, 500, 1000].map((v) => <button key={v} className="btn" disabled={!W.ready} onClick={() => W.add(v)}>+{v === 1000 ? '1 L' : `${v} ml`}</button>)}</div>
          <form className="row nowrap" onSubmit={(e) => { e.preventDefault(); W.add(+ml); setMl(''); }}>
            <input id="wml" type="number" min="1" max="5000" inputMode="numeric" value={ml} onChange={(e) => setMl(e.target.value)} placeholder="Outra quantidade (ml)" aria-label="Outra quantidade em ml" /><button className="btn ghost">Somar</button>
          </form>
        </div>
      </section>
      <section className="card">
        <h3>Registros do dia</h3>
        {W.ready && W.rows.length === 0 && <Empty icon="drop">Nenhum copo registrado neste dia.</Empty>}
        {W.rows.slice().reverse().map((r) => <div key={r.id} className="todo"><span><b>{r.ml} ml</b>{r.day === today() && <span className="muted small"> às {new Date(r.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>}</span><button className="icon-btn" onClick={() => W.remove(r)} aria-label={`Remover ${r.ml} ml`}><Icon name="x" size={16} /></button></div>)}
        <form onSubmit={(e) => { e.preventDefault(); const v = Math.round(+goal); if (v >= 500 && v <= 8000) { updateProfile({ water_goal_ml: v }); setGoal(''); } }}>
          <label className="lbl" htmlFor="wg">Meta diária (ml)</label>
          <div className="row nowrap"><input id="wg" type="number" min="500" max="8000" step="50" inputMode="numeric" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={String(profile?.water_goal_ml || 2000)} /><button className="btn ghost">Salvar</button></div>
        </form>
      </section>
      <section className="card" style={{ gridColumn: '1 / -1' }}>
        <div className="row between"><h3>Últimos 14 dias</h3><span className="chip">{hit} {hit === 1 ? 'dia' : 'dias'} na meta</span></div>
        <div style={{ marginTop: 12 }}><Bars goal={W.goal} items={totals.map(([k, v]) => [DOW[parse(k).getDay()].slice(0, 1).toUpperCase(), v, (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })])} /></div>
      </section>
    </div>
  );
}
