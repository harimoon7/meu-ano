'use client';
import { useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { addDays, addMonth, daysInMonth, DOW, longDate, pad, parse, shortDate, today, ymLabel } from '@/lib/dates';
import { cyc, HAIR, HAIR_PRESETS, hairSchedule, TREAT } from '@/lib/health';
import { ReminderBox } from '@/components/Reminders';
import { TagList, TagPicker } from '@/components/Tags';
import { removeFile } from '@/lib/storage';
import { ConfirmButton, Empty, Icon, Img, PageHead, Sheet, Stars, UploadButton } from '@/components/ui';

export default function Cabelo() {
  const { user, profile, updateProfile } = useApp();
  const [rows, H] = useRows('hair_logs', { order: 'day' });
  const [ym, setYm] = useState(today().slice(0, 7));
  const [day, setDay] = useState(null);
  const [cfg, setCfg] = useState(false);
  const plan = profile?.hair_plan, t = today();
  const by = Object.fromEntries((rows || []).map((r) => [r.day, r]));
  const S = hairSchedule(plan, rows || [], t, 400), missed = new Set(S.missed), nd = Object.keys(S.next).sort()[0], next = rows && nd ? { day: nd, kind: S.next[nd] } : null;
  const first = (parse(ym + '-01').getDay() + 6) % 7;
  const month = (rows || []).filter((r) => r.day.startsWith(ym));

  return (
    <div className="stack">
      <PageHead title="Cronograma capilar" sub="Hidratação, nutrição e reconstrução nos seus dias de lavar">{plan && <button className="btn ghost" onClick={() => setCfg(true)}>Editar cronograma</button>}</PageHead>
      {!plan ? <section className="card"><Empty icon="hair">Escolha como está seu cabelo e os dias em que lava. O calendário se monta sozinho.</Empty><button className="btn full" onClick={() => setCfg(true)}>Montar meu cronograma</button></section>
        : next && (
          <section className="hair-next" style={{ '--hc': HAIR[next.kind][1] }}>
            <div><span>{next.day === t ? 'Hoje é dia de' : `Próximo: ${longDate(next.day)}`}</span><h2>{HAIR[next.kind][0]}</h2><p>{plan.products?.[next.kind] || 'Anote seus produtos em Editar cronograma.'}</p>{S.moved && <p className="small"><b>Remarcado:</b> o cuidado de {shortDate(S.moved.from)} não foi feito e passou para {S.moved.to === t ? 'hoje' : shortDate(S.moved.to)}. O resto do ciclo acompanha.</p>}</div>
            <button className="btn" onClick={() => setDay(next.day <= t ? next.day : t)}>{next.day === t ? 'Marcar como feito' : 'Registrar cuidado de hoje'}</button>
          </section>
        )}
      <section className="card">
        <div className="calh"><button className="icon-btn" onClick={() => setYm(addMonth(ym, -1))} aria-label="Mês anterior"><Icon name="left" /></button><h2>{ymLabel(ym)}</h2><button className="icon-btn" onClick={() => setYm(addMonth(ym, 1))} aria-label="Próximo mês"><Icon name="right" /></button></div>
        <div className="dows">{['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <span key={d}>{d}</span>)}</div>
        <div className="hcal">
          {Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}
          {Array.from({ length: daysInMonth(ym) }, (_, i) => {
            const k = `${ym}-${pad(i + 1)}`, log = by[k], kind = log?.kind || S.next[k], late = missed.has(k);
            return <button key={k} disabled={k > t} onClick={() => setDay(k)} className={(log ? 'done' : kind ? 'plan' : '') + (late ? ' late' : '') + (k === t ? ' tod' : '')} style={kind ? { '--hc': HAIR[kind][1] } : undefined} aria-label={`${longDate(k)}: ${kind ? HAIR[kind][0] + (log ? ', feito' : ', planejado') : late ? 'não feito, remarcado' : 'sem cuidado'}`}><small>{i + 1}</small>{kind && <b>{log ? <Icon name="check" size={15} /> : HAIR[kind][2]}</b>}{late && <b title="Não feito, remarcado">–</b>}</button>;
          })}
        </div>
        <div className="legend">{Object.values(HAIR).map(([l, c, s]) => <span key={l}><i className="sw" style={{ background: c }} />{s} = {l}</span>)}<span>– = não feito</span></div>
        {month.length > 0 && <p className="small" style={{ marginTop: 10 }}>Neste mês: {Object.entries(HAIR).map(([k, [l]]) => [l, month.filter((r) => r.kind === k).length]).filter((x) => x[1]).map(([l, n]) => `${n} ${l.toLowerCase()}`).join(', ')}.</p>}
      </section>
      {(rows || []).length > 0 && <section className="card"><h3>Histórico</h3>{(rows || []).slice().sort((a, b) => b.day.localeCompare(a.day)).slice(0, 20).map((r) => (
        <button key={r.id} className="entry" onClick={() => setDay(r.day)}><b>{shortDate(r.day)} · {HAIR[r.kind]?.[0] || r.kind}{r.rating ? ` · ${r.rating}★` : ''}</b><span>{[r.products, r.note].filter(Boolean).join(' · ') || 'Sem anotações'}</span><TagList value={r.tags} /></button>))}</section>}
      {plan && <ReminderBox kind="cabelo" />}
      {day && <Log key={day} day={day} log={by[day]} planned={S.next[day] || (day <= t ? plan?.cycle?.[0] && next?.kind : null)} products={plan?.products} onClose={() => setDay(null)}
        onSave={(v) => { H.upsert({ user_id: user.id, day, ...v }, 'user_id,day'); setDay(null); }} onDelete={by[day] ? () => { H.remove(by[day].id); removeFile(by[day].photo_path); setDay(null); } : null} />}
      {cfg && <Plan plan={plan} onClose={() => setCfg(false)} onSave={(p) => { updateProfile({ hair_plan: p }); setCfg(false); }} />}
    </div>
  );
}
function Log({ day, log, planned, products, onClose, onSave, onDelete }) {
  const k0 = log?.kind || planned || 'hidratacao';
  const [f, setF] = useState({ kind: k0, products: log ? log.products || '' : products?.[k0] || '', rating: log?.rating || 0, note: log?.note || '', photo_path: log?.photo_path || null, tags: log?.tags || [] });
  const set = (p) => setF({ ...f, ...p });
  return (
    <Sheet open onClose={onClose} title={longDate(day)}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, products: f.products.trim() || null, note: f.note.trim() || null, rating: Math.ceil(f.rating) || null }); }}>
        <div className="chips">{Object.entries(HAIR).map(([k, [l, c]]) => <button type="button" key={k} className={'chip' + (f.kind === k ? ' pink' : '')} aria-pressed={f.kind === k} onClick={() => set({ kind: k, products: !f.products || f.products === products?.[f.kind] ? products?.[k] || '' : f.products })}><i className="dot" style={{ background: c }} />{l}</button>)}</div>
        <label className="lbl" htmlFor="hp">Produtos usados</label><textarea id="hp" rows={2} value={f.products} onChange={(e) => set({ products: e.target.value })} />
        <span className="lbl">Como o cabelo ficou?</span><Stars value={f.rating} onChange={(r) => set({ rating: Math.ceil(r) })} />
        <label className="lbl" htmlFor="ho">Observações</label><textarea id="ho" rows={2} value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="Brilho, frizz, tempo de pausa…" />
        <div className="row" style={{ marginTop: 12 }}>{f.photo_path && <Img path={f.photo_path} alt="Foto do cabelo" style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 14 }} />}<UploadButton folder="cabelo" className="btn ghost sm" onDone={(p) => set({ photo_path: p })}><Icon name="camera" size={16} /> {f.photo_path ? 'Trocar foto' : 'Foto'}</UploadButton></div>
        <TagPicker value={f.tags} onChange={(tags) => set({ tags })} />
        <button className="btn full">{log ? 'Salvar' : 'Marcar como feito'}</button>{onDelete && <div style={{ marginTop: 12 }}><ConfirmButton onConfirm={onDelete}>Apagar registro</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}
function Plan({ plan, onClose, onSave }) {
  const [f, setF] = useState({ start: plan?.start || today(), weekdays: plan?.weekdays || [1, 3, 6], cycle: plan?.cycle || cyc(HAIR_PRESETS[0][1]), products: plan?.products || {} });
  const set = (p) => setF({ ...f, ...p });
  const turn = (i) => set({ cycle: f.cycle.map((c, j) => (j === i ? TREAT[(TREAT.indexOf(c) + 1) % 3] : c)) });
  return (
    <Sheet open onClose={onClose} title="Meu cronograma" wide>
      <form onSubmit={(e) => { e.preventDefault(); if (f.weekdays.length && f.start) onSave(f); }}>
        <span className="lbl" style={{ marginTop: 0 }}>Como está seu cabelo?</span>
        <div className="chips">{HAIR_PRESETS.map(([l, s]) => { const on = cyc(s).join() === f.cycle.join(); return <button type="button" key={l} className={'chip' + (on ? ' pink' : '')} aria-pressed={on} onClick={() => set({ cycle: cyc(s) })}>{l}</button>; })}</div>
        <span className="lbl">Dias de cuidar</span>
        <div className="chips">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const on = f.weekdays.includes(d); return <button type="button" key={d} className={'chip' + (on ? ' pink' : '')} aria-pressed={on} onClick={() => set({ weekdays: on ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] })}>{DOW[d]}</button>; })}</div>
        {!f.weekdays.length && <p className="form-msg">Escolha pelo menos um dia.</p>}
        <label className="lbl" htmlFor="hs">Começar em</label><input id="hs" type="date" required value={f.start} onChange={(e) => set({ start: e.target.value })} />
        <span className="lbl">Ciclo de 12 cuidados (toque para trocar)</span>
        <div className="cycle">{f.cycle.map((c, i) => <button type="button" key={i} style={{ '--hc': HAIR[c][1] }} onClick={() => turn(i)} aria-label={`Cuidado ${i + 1}: ${HAIR[c][0]}`}>{HAIR[c][2]}</button>)}</div>
        <p className="muted small" style={{ marginTop: 8 }}>É um ponto de partida. Se o cabelo ficar rígido, diminua a reconstrução; se pesar, diminua a nutrição.</p>
        {TREAT.map((k) => <div key={k}><label className="lbl" htmlFor={'p' + k}>Produtos de {HAIR[k][0].toLowerCase()}</label><input id={'p' + k} value={f.products[k] || ''} onChange={(e) => set({ products: { ...f.products, [k]: e.target.value } })} /></div>)}
        <button className="btn full" disabled={!f.weekdays.length}>Salvar cronograma</button>
      </form>
    </Sheet>
  );
}
