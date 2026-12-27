'use client';
import { useState } from 'react';
import { useRows } from '@/lib/hooks';
import { Icon } from './ui';

export const TAG_COLORS = ['#ff8fb1', '#b59cff', '#4fb0e8', '#5cbf8f', '#e0a92e', '#ff8f5c', '#ff7a8a', '#8a94a6'];
export const useTags = () => useRows('tags', { order: 'name', asc: true });

/** Escolhe etiquetas ou cria novas. */
export function TagPicker({ value = [], onChange, label = 'Etiquetas' }) {
  const [tags, T] = useTags();
  const [q, setQ] = useState('');
  const all = [...(tags || []), ...value.filter((v) => tags && !tags.some((t) => t.name === v)).map((name) => ({ name, color: '#8a94a6' }))];
  const toggle = (n) => onChange(value.includes(n) ? value.filter((x) => x !== n) : [...value, n]);
  const create = () => { const n = q.trim().replace(/^#/, '').slice(0, 30); if (!n) return; const old = all.find((t) => t.name.toLowerCase() === n.toLowerCase());
    if (!old) T.insert({ name: n, color: TAG_COLORS[(tags || []).length % TAG_COLORS.length] }); const name = old?.name || n; if (!value.includes(name)) onChange([...value, name]); setQ(''); };
  return (
    <div>
      <span className="lbl">{label}</span>
      <div className="chips">
        {all.map((t) => { const on = value.includes(t.name); return <button type="button" key={t.name} className={'chip tag' + (on ? ' on' : '')} style={{ '--tc': t.color }} aria-pressed={on} onClick={() => toggle(t.name)}><i className="dot" />{t.name}</button>; })}
        <span className="newtag"><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); create(); } }} placeholder="Nova etiqueta" aria-label="Nova etiqueta" /><button type="button" onClick={create} disabled={!q.trim()} aria-label="Criar etiqueta"><Icon name="plus" size={16} /></button></span>
      </div>
    </div>
  );
}
export function TagList({ value }) { const [tags] = useTags(); return value?.length ? <span className="taglist">{value.map((n) => <i key={n} style={{ '--tc': tags?.find((t) => t.name === n)?.color || '#8a94a6' }}>{n}</i>)}</span> : null; }
/** Filtro por etiqueta e texto. f = { tag, q } */
export function Filter({ f, onChange, children, placeholder = 'Buscar' }) {
  const [tags] = useTags();
  return (
    <div className="row filter">
      <input type="search" value={f.q} onChange={(e) => onChange({ ...f, q: e.target.value })} placeholder={placeholder} aria-label={placeholder} />
      {tags?.length > 0 && <select value={f.tag} onChange={(e) => onChange({ ...f, tag: e.target.value })} aria-label="Etiqueta"><option value="">Todas as etiquetas</option>{tags.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}</select>}
      {children}
    </div>
  );
}
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const match = (f, tags, ...text) => (!f.tag || (tags || []).includes(f.tag)) && (!f.q.trim() || fold([...text, ...(tags || [])].join(' ')).includes(fold(f.q.trim())));
