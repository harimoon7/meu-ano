'use client';
import { useState } from 'react';
import { PRIORITY } from '@/lib/constants';
import { REPEAT, TKIND } from '@/lib/todos';
import { TagPicker } from './Tags';
import { ConfirmButton, Seg, Sheet } from './ui';

export default function TodoForm({ t = {}, lists = [], onClose, onSave, onDelete }) {
  const [f, setF] = useState({ title: t.title || '', kind: t.kind || 'tarefa', day: t.day || '', time: t.time || '', remind: !!t.remind, remind_before: t.remind_before || 0, repeat: t.repeat || '', priority: t.priority || 'media', list: t.list || '', note: t.note || '', tags: t.tags || [] });
  const [err, setErr] = useState('');
  const set = (p) => setF({ ...f, ...p }), nota = f.kind === 'nota';
  const submit = (e) => { e.preventDefault(); if (!f.title.trim()) return setErr('Escreva um título.'); if (!f.day && (f.kind !== 'tarefa' || f.repeat || f.time)) return setErr('Escolha o dia.');
    onSave({ title: f.title.trim(), kind: f.kind, day: f.day || null, time: f.time || null, remind: !!(f.time && f.remind && !nota), remind_before: +f.remind_before, last_slot: '', repeat: nota ? null : f.repeat || null, priority: f.priority, list: f.list.trim() || null, note: f.note.trim() || null, tags: f.tags, ...(f.day !== (t.day || '') ? { orig_day: null, moved: 0 } : {}) }); };
  return (
    <Sheet open onClose={onClose} title={t.id ? 'Editar' : 'Novo registro'}>
      <form onSubmit={submit}>
        <Seg value={f.kind} onChange={(kind) => set({ kind })} options={TKIND} />
        <label className="lbl" htmlFor="et">Título</label><input id="et" value={f.title} onChange={(e) => set({ title: e.target.value })} />
        <div className="fields"><div><label className="lbl" htmlFor="ed">Dia</label><input id="ed" type="date" value={f.day} onChange={(e) => set({ day: e.target.value })} /></div><div><label className="lbl" htmlFor="eh">Hora (opcional)</label><input id="eh" type="time" value={f.time} onChange={(e) => set({ time: e.target.value })} /></div></div>
        {!nota && f.time && <div className="row" style={{ marginTop: 12 }}><label className="row nowrap" style={{ fontWeight: 700 }}><input id="er" type="checkbox" checked={f.remind} onChange={(e) => set({ remind: e.target.checked })} /> Avisar</label>{f.remind && <select value={f.remind_before} onChange={(e) => set({ remind_before: e.target.value })} aria-label="Antecedência" style={{ width: 190 }}>{[[0, 'na hora'], [10, '10 min antes'], [30, '30 min antes'], [60, '1 hora antes'], [180, '3 horas antes']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</div>}
        {!nota && <div className="fields"><div><label className="lbl" htmlFor="erp">Repetir</label><select id="erp" value={f.repeat} onChange={(e) => set({ repeat: e.target.value })}>{REPEAT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div><div><label className="lbl" htmlFor="ep">Prioridade</label><select id="ep" value={f.priority} onChange={(e) => set({ priority: e.target.value })}>{PRIORITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div></div>}
        <label className="lbl" htmlFor="el">Lista</label><input id="el" list="tlists" value={f.list} onChange={(e) => set({ list: e.target.value })} placeholder="Casa, Faculdade, Trabalho…" /><datalist id="tlists">{lists.map((l) => <option key={l} value={l} />)}</datalist>
        <label className="lbl" htmlFor="en">Detalhes</label><textarea id="en" rows={3} value={f.note} onChange={(e) => set({ note: e.target.value })} />
        <TagPicker value={f.tags} onChange={(tags) => set({ tags })} />
        {err && <p className="form-msg">{err}</p>}<button className="btn full">Salvar</button>{onDelete && <div style={{ marginTop: 12 }}><ConfirmButton onConfirm={onDelete}>Apagar</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}
