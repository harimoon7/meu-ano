'use client';
import { useMemo, useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { addDays, DOW, fmt, hm, parse, shortDate, today, weekStart } from '@/lib/dates';
import { ACTS, actOf, isGymHabit, syncHabit } from '@/lib/health';
import { ReminderBox } from '@/components/Reminders';
import { Filter, match, TagList, TagPicker } from '@/components/Tags';
import { ConfirmButton, Empty, Icon, PageHead, Sheet } from '@/components/ui';

export default function Atividades() {
  const { user } = useApp();
  const [goals, G] = useRows('activity_goals', { order: 'created_at', asc: true });
  const [acts, A] = useRows('activities', { order: 'day' });
  const [ws, setWs] = useState(weekStart(today()));
  const [form, setForm] = useState(null);
  const [goal, setGoal] = useState(null);
  const [f, setF] = useState({ q: '', tag: '' });
  const [lim, setLim] = useState(30);
  const t = today(), thisWeek = ws === weekStart(t), all = useMemo(() => (acts || []).slice().sort((a, b) => b.day.localeCompare(a.day) || (b.created_at || '').localeCompare(a.created_at || '')), [acts]);
  const inWeek = (w, k) => all.filter((a) => a.day >= w && a.day <= addDays(w, 6) && (!k || a.kind === k));
  const gym = (day, on) => syncHabit(user.id, day, isGymHabit, () => (on ? 1 : 0));
  const add = async (v) => { if (await A.insert(v)) if (v.kind === 'academia') gym(v.day, true); };
  const drop = async (a) => { await A.remove(a.id); if (a.kind === 'academia' && !all.some((x) => x.id !== a.id && x.kind === 'academia' && x.day === a.day)) gym(a.day, false); };
  const met = (goals || []).filter((g) => inWeek(ws, g.kind).length >= g.per_week).length;
  const list = all.filter((a) => match(f, a.tags, actOf(a.kind)[1], a.note));
  return (
    <div className="stack">
      <PageHead title="Metas de atividade" sub="Quantas vezes por semana você quer se movimentar"><button className="btn" onClick={() => setGoal({ kind: 'academia', per_week: 3 })}><Icon name="plus" size={18} /> Meta</button></PageHead>
      <div className="calh" style={{ marginBottom: 0 }}><button className="icon-btn" onClick={() => setWs(addDays(ws, -7))} aria-label="Semana anterior"><Icon name="left" /></button><h2 style={{ fontSize: 'calc(18px * var(--fs, 1))', textTransform: 'none' }}>{thisWeek ? 'Esta semana' : `${shortDate(ws)} a ${shortDate(addDays(ws, 6))}`}{goals?.length ? ` · ${met} de ${goals.length} ${goals.length === 1 ? 'meta' : 'metas'}` : ''}</h2><button className="icon-btn" disabled={thisWeek} onClick={() => setWs(addDays(ws, 7))} aria-label="Próxima semana"><Icon name="right" /></button></div>
      {goals?.length === 0 && <section className="card"><Empty icon="target">Comece com uma meta, como academia 3 vezes ou corrida 2 vezes por semana.</Empty></section>}
      <div className="grid-cards">{(goals || []).map((g) => {
        const [, l, icon] = actOf(g.kind), w = inWeek(ws, g.kind), ok = w.length >= g.per_week;
        return (
          <section key={g.id} className={'card goalw' + (ok ? ' ok' : '')}>
            <div className="row between nowrap"><h3 className="row nowrap" style={{ gap: 8 }}><Icon name={icon} />{l}</h3><button className="link-btn" onClick={() => setGoal(g)}>Editar</button></div>
            <p><strong className="bignum">{w.length}</strong> <span className="muted">de {g.per_week} {ok ? '· meta cumprida' : ''}</span></p>
            <div className="dots" aria-hidden="true">{Array.from({ length: Math.max(g.per_week, w.length) }, (_, i) => <i key={i} className={i < w.length ? 'on' : ''}>{i < w.length ? DOW[parse(w[w.length - 1 - i].day).getDay()] : ''}</i>)}</div>
            <div className="hist" role="img" aria-label={`Últimas 8 semanas: ${Array.from({ length: 8 }, (_, i) => inWeek(addDays(ws, (i - 7) * 7), g.kind).length).join(', ')}`}>{Array.from({ length: 8 }, (_, i) => { const n = inWeek(addDays(ws, (i - 7) * 7), g.kind).length; return <span key={i}><i style={{ height: Math.min(1, n / g.per_week) * 100 + '%' }} className={n >= g.per_week ? 'ok' : ''} />{n || ''}</span>; })}</div><small className="muted">últimas 8 semanas</small>
            {thisWeek && <button className="btn full" style={{ marginTop: 12 }} onClick={() => add({ day: t, kind: g.kind })}><Icon name="check" size={18} /> Fiz hoje</button>}
          </section>);
      })}</div>
      <button className="btn ghost" onClick={() => setForm({ day: t, kind: goals?.[0]?.kind || 'academia' })}><Icon name="plus" size={18} /> Registrar com detalhes ou em outro dia</button>
      <ReminderBox kind="atividade" />
      {all.length > 0 && <section className="card"><h3 style={{ marginBottom: 12 }}>Histórico</h3><Filter f={f} onChange={setF} />
        {list.length === 0 && <p className="muted" style={{ marginTop: 12 }}>Nada com esse filtro.</p>}
        {list.slice(0, lim).map((a) => { const [, l, i] = actOf(a.kind); return <div key={a.id} className="act"><span className="bub"><Icon name={i} size={18} /></span><button className="todo-t" onClick={() => setForm(a)}><span><b>{l}</b></span><small className="muted">{[shortDate(a.day), a.minutes ? hm(a.minutes) : null, a.distance_km ? `${fmt(+a.distance_km)} km` : null, a.note].filter(Boolean).join(' · ')}</small><TagList value={a.tags} /></button><ConfirmButton onConfirm={() => drop(a)}>Apagar</ConfirmButton></div>; })}
        {list.length > lim && <button className="btn ghost full" onClick={() => setLim(lim + 30)}>Mostrar mais</button>}</section>}
      {form && <ActForm key={form.id || 'n'} a={form} onClose={() => setForm(null)} onSave={async (v) => { setForm(null); if (form.id) { await A.update(form.id, v); if (form.kind === 'academia' && (v.kind !== 'academia' || v.day !== form.day) && !all.some((x) => x.id !== form.id && x.kind === 'academia' && x.day === form.day)) gym(form.day, false); if (v.kind === 'academia') gym(v.day, true); } else add(v); }} />}
      {goal && <GoalForm key={goal.id || 'n'} g={goal} used={(goals || []).filter((x) => x.id !== goal.id).map((x) => x.kind)} onClose={() => setGoal(null)} onSave={(v) => { if (goal.id) G.update(goal.id, v); else G.insert(v); setGoal(null); }} onDelete={goal.id ? () => { G.remove(goal.id); setGoal(null); } : null} />}
    </div>
  );
}
function GoalForm({ g, used, onClose, onSave, onDelete }) {
  const free = ACTS.filter((a) => !used.includes(a[0]));
  const [kind, setKind] = useState(used.includes(g.kind) ? free[0]?.[0] : g.kind), [n, setN] = useState(g.per_week);
  return <Sheet open onClose={onClose} title={g.id ? 'Editar meta' : 'Nova meta semanal'}><form onSubmit={(e) => { e.preventDefault(); if (kind) onSave({ kind, per_week: n }); }}>
    <span className="lbl" style={{ marginTop: 0 }}>Atividade</span><div className="chips">{free.map(([k, l, i]) => <button type="button" key={k} className={'chip' + (kind === k ? ' pink' : '')} aria-pressed={kind === k} onClick={() => setKind(k)}><Icon name={i} size={14} />{l}</button>)}</div>
    <span className="lbl">Vezes por semana</span><div className="chips">{[1, 2, 3, 4, 5, 6, 7].map((x) => <button type="button" key={x} className={'chip num' + (n === x ? ' pink' : '')} aria-pressed={n === x} onClick={() => setN(x)}>{x}×</button>)}</div>
    <button className="btn full">Salvar meta</button>{onDelete && <div style={{ marginTop: 12 }}><ConfirmButton onConfirm={onDelete}>Apagar meta (o histórico fica)</ConfirmButton></div>}</form></Sheet>;
}
const num = (v) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 ? x : null; };
function ActForm({ a, onClose, onSave }) {
  const [f, setF] = useState({ day: a.day, kind: a.kind, minutes: a.minutes ?? '', distance_km: a.distance_km ?? '', note: a.note || '', tags: a.tags || [] });
  const set = (p) => setF({ ...f, ...p });
  return <Sheet open onClose={onClose} title="Atividade"><form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, minutes: num(f.minutes), distance_km: num(f.distance_km), note: f.note.trim() || null }); }}>
    <div className="chips">{ACTS.map(([k, l, i]) => <button type="button" key={k} className={'chip' + (f.kind === k ? ' pink' : '')} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}><Icon name={i} size={14} />{l}</button>)}</div>
    <label className="lbl" htmlFor="ad">Dia</label><input id="ad" type="date" required max={today()} value={f.day} onChange={(e) => set({ day: e.target.value })} />
    <div className="fields"><div><label className="lbl" htmlFor="am">Minutos (opcional)</label><input id="am" inputMode="numeric" value={f.minutes} onChange={(e) => set({ minutes: e.target.value })} /></div><div><label className="lbl" htmlFor="ak">Km (opcional)</label><input id="ak" inputMode="decimal" value={f.distance_km} onChange={(e) => set({ distance_km: e.target.value })} /></div></div>
    <label className="lbl" htmlFor="an">Observação</label><input id="an" value={f.note} onChange={(e) => set({ note: e.target.value })} /><TagPicker value={f.tags} onChange={(tags) => set({ tags })} /><button className="btn full">Salvar</button></form></Sheet>;
}
