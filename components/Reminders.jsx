'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useApp, useRows } from '@/lib/hooks';
import { DOW } from '@/lib/dates';
import { slots, toMin, toTime } from '@/lib/due';
import { ConfirmButton, Icon, Seg, Sheet } from './ui';

export const RK = {
  agua: ['Beber água', 'drop', { mode: 'intervalo', every_min: 60, start_time: '08:00', end_time: '20:00' }, 'Para quando você bate a meta do dia'],
  cabelo: ['Cuidar do cabelo', 'hair', { times: ['18:00'] }, 'Só nos dias do cronograma, enquanto não estiver feito'],
  atividade: ['Atividade física', 'dumbbell', { times: ['17:30'] }, 'Diz o que falta na semana e para quando você cumpre'],
  humor: ['Como foi seu dia?', 'smile', { times: ['21:00'] }, 'Só se você ainda não registrou'],
  habitos: ['Hábitos do dia', 'leaf', { times: ['20:00'] }, 'Lista os que faltam'],
  tarefas: ['Tarefas de hoje', 'check', { times: ['08:00'] }, 'Resumo do que está marcado para o dia'],
  leitura: ['Hora de ler', 'book', { times: ['21:30'] }, 'Só se você ainda não leu no dia'],
  alimentacao: ['Alimentação', 'food', { times: ['20:30'] }, 'Para registrar o que comeu'],
  corpo: ['Peso e medidas', 'scale', { times: ['07:00'], weekdays: [1] }, 'Uma vez por semana'],
  estudo: ['Hora de estudar', 'cap', { times: ['19:00'], weekdays: [1, 2, 3, 4, 5] }, ''],
  diario: ['Escrever no diário', 'pen', { times: ['22:00'] }, ''],
  outro: ['Meu lembrete', 'bell', { times: ['09:00'] }, ''],
};
export const describe = (r) => {
  const d = r.weekdays?.length && r.weekdays.length < 7 ? ' · ' + [1, 2, 3, 4, 5, 6, 0].filter((x) => r.weekdays.includes(x)).map((x) => DOW[x]).join(', ') : ' · todo dia';
  return (r.mode === 'intervalo' ? `A cada ${r.every_min} min, das ${r.start_time} às ${r.end_time}` : (r.times || []).join(', ')) + d;
};
const api = async (path, method = 'GET', body) => {
  const { data } = await supabase.auth.getSession();
  const r = await fetch('/api/push' + path, { method, headers: { authorization: 'Bearer ' + data.session?.access_token, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Não deu certo. Tente de novo.'); return j;
};
const b64 = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Situação dos avisos neste aparelho: carregando | instalar | incompativel | bloqueado | desligado | ligado */
export function usePush() {
  const { updateProfile, toast } = useApp();
  const [st, setSt] = useState('carregando');
  const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => {
    const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setSt(ios ? 'instalar' : 'incompativel');
    if (Notification.permission === 'denied') return setSt('bloqueado');
    try { const reg = await navigator.serviceWorker.getRegistration(); const s = await reg?.pushManager.getSubscription(); setSt(s && Notification.permission === 'granted' ? 'ligado' : 'desligado'); } catch { setSt('desligado'); }
  })(); }, []);
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { toast(e.message || 'Não deu certo.'); } finally { setBusy(false); } };
  const on = () => run(async () => {
    const perm = await Notification.requestPermission(); // precisa vir do toque da pessoa
    if (perm !== 'granted') { setSt(perm === 'denied' ? 'bloqueado' : 'desligado'); return; }
    await navigator.serviceWorker.register('/sw.js'); const reg = await navigator.serviceWorker.ready;
    const { key } = await api(''); let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    await api('', 'POST', s.toJSON());
    updateProfile({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Fortaleza' });
    setSt('ligado'); toast('Avisos ativados neste aparelho');
  });
  const off = () => run(async () => { const reg = await navigator.serviceWorker.getRegistration(), s = await reg?.pushManager.getSubscription(); if (s) { await api('', 'DELETE', { endpoint: s.endpoint }); await s.unsubscribe(); } setSt('desligado'); });
  const test = () => run(async () => { await api('/test', 'POST'); toast('Enviado. Deve chegar em alguns segundos.'); });
  return { st, busy, on, off, test };
}

/** Avisos de uma área, para colocar dentro da própria tela. */
export function ReminderBox({ kind }) {
  const [rows, R] = useRows('reminders', { eq: { kind }, order: 'created_at', asc: true });
  const [edit, setEdit] = useState(null);
  const { st } = usePush();
  const [name, icon, , hint] = RK[kind];
  return (
    <section className="card">
      <div className="row between nowrap"><h3 className="row nowrap" style={{ gap: 8 }}><Icon name="bell" size={18} />Avisos</h3><button className="btn ghost sm" onClick={() => setEdit('new')}><Icon name="plus" size={16} /> Programar</button></div>
      {rows?.length === 0 && <p className="muted small" style={{ marginTop: 8 }}>Nenhum aviso programado. {hint}</p>}
      {(rows || []).map((r) => <ReminderRow key={r.id} r={r} R={R} onEdit={() => setEdit(r.id)} />)}
      {rows?.length > 0 && st !== 'ligado' && st !== 'carregando' && <p className="form-msg"><Link href="/avisos">Ative as notificações neste aparelho</Link> para receber.</p>}
      {edit && <ReminderForm key={edit} r={edit === 'new' ? { kind, title: name, ...RK[kind][2] } : rows.find((x) => x.id === edit)} onClose={() => setEdit(null)} onSave={(v) => { if (edit === 'new') R.insert({ kind, ...v }); else R.update(edit, v); setEdit(null); }} onDelete={edit === 'new' ? null : () => { R.remove(edit); setEdit(null); }} />}
    </section>
  );
}
export function ReminderRow({ r, R, onEdit }) {
  return (
    <div className="remind"><span className="bub"><Icon name={RK[r.kind]?.[1] || 'bell'} size={18} /></span>
      <button className="todo-t" onClick={onEdit}><span>{r.title}</span><small className="muted">{describe(r)}</small></button>
      <button className={'switch' + (r.enabled ? ' on' : '')} role="switch" aria-checked={r.enabled} aria-label={`Aviso ${r.title}`} onClick={() => R.update(r.id, { enabled: !r.enabled })}><i /></button></div>
  );
}
export function ReminderForm({ r, onClose, onSave, onDelete }) {
  const [f, setF] = useState({ title: r.title, mode: r.mode || 'horarios', times: r.times?.length ? r.times : ['09:00'], every_min: r.every_min || 60, start_time: r.start_time || '08:00', end_time: r.end_time || '20:00', weekdays: r.weekdays || [] });
  const [err, setErr] = useState('');
  const set = (p) => setF({ ...f, ...p }), n = slots({ ...f, every_min: +f.every_min }).length;
  const submit = (e) => { e.preventDefault(); if (!f.title.trim()) return setErr('Dê um nome ao aviso.');
    if (f.mode === 'intervalo') { if (!(+f.every_min >= 15 && +f.every_min <= 720)) return setErr('O intervalo vai de 15 a 720 minutos.'); if (!(toMin(f.end_time) > toMin(f.start_time))) return setErr('O fim precisa ser depois do início.'); }
    else if (!f.times.some((t) => toMin(t) != null)) return setErr('Escolha pelo menos um horário.');
    onSave({ title: f.title.trim(), mode: f.mode, times: [...new Set(f.times.filter((t) => toMin(t) != null))].sort(), every_min: f.mode === 'intervalo' ? Math.round(+f.every_min) : null, start_time: f.start_time, end_time: f.end_time, weekdays: f.weekdays }); };
  return (
    <Sheet open onClose={onClose} title={onDelete ? 'Editar aviso' : 'Novo aviso'}>
      <form onSubmit={submit}>
        <label className="lbl" htmlFor="rmt">Texto</label><input id="rmt" value={f.title} onChange={(e) => set({ title: e.target.value })} />
        <span className="lbl">Quando avisar</span><Seg value={f.mode} onChange={(mode) => set({ mode })} options={[['intervalo', 'De tempos em tempos'], ['horarios', 'Em horários']]} />
        {f.mode === 'intervalo' ? <>
          <label className="lbl" htmlFor="rme">A cada quantos minutos</label>
          <div className="chips" style={{ marginBottom: 8 }}>{[30, 45, 60, 90, 120].map((m) => <button type="button" key={m} className={'chip' + (+f.every_min === m ? ' pink' : '')} onClick={() => set({ every_min: m })}>{m} min</button>)}</div>
          <input id="rme" type="number" min="15" max="720" inputMode="numeric" value={f.every_min} onChange={(e) => set({ every_min: e.target.value })} />
          <div className="fields"><div><label className="lbl" htmlFor="rms">Das</label><input id="rms" type="time" value={f.start_time} onChange={(e) => set({ start_time: e.target.value })} /></div><div><label className="lbl" htmlFor="rmf">Até</label><input id="rmf" type="time" value={f.end_time} onChange={(e) => set({ end_time: e.target.value })} /></div></div>
          {n > 0 && <p className="muted small" style={{ marginTop: 8 }}>Até {n} {n === 1 ? 'aviso' : 'avisos'} por dia.</p>}
        </> : <><span className="lbl">Horários</span>{f.times.map((t, i) => <div key={i} className="row nowrap" style={{ marginBottom: 6 }}><input type="time" value={t} aria-label={`Horário ${i + 1}`} onChange={(e) => set({ times: f.times.map((x, j) => (j === i ? e.target.value : x)) })} />{f.times.length > 1 && <button type="button" className="icon-btn" onClick={() => set({ times: f.times.filter((_, j) => j !== i) })} aria-label="Tirar horário"><Icon name="x" size={16} /></button>}</div>)}<button type="button" className="link-btn" onClick={() => set({ times: [...f.times, toTime(((toMin(f.times[f.times.length - 1]) ?? 540) + 180) % 1440)] })}>+ horário</button></>}
        <span className="lbl">Dias (nenhum marcado = todos)</span><div className="chips">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const on = f.weekdays.includes(d); return <button type="button" key={d} className={'chip' + (on ? ' pink' : '')} aria-pressed={on} onClick={() => set({ weekdays: on ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] })}>{DOW[d]}</button>; })}</div>
        {err && <p className="form-msg">{err}</p>}<button className="btn full">Salvar aviso</button>{onDelete && <div style={{ marginTop: 12 }}><ConfirmButton onConfirm={onDelete}>Apagar aviso</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}
