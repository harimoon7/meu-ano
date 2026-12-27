'use client';
import { useState } from 'react';
import { TAG_COLORS, useTags } from '@/components/Tags';
import { ConfirmButton, Empty, Icon, PageHead } from '@/components/ui';

export default function Etiquetas() {
  const [tags, T] = useTags();
  const [n, setN] = useState('');
  const add = (e) => { e.preventDefault(); const name = n.trim(); if (!name || tags.some((t) => t.name.toLowerCase() === name.toLowerCase())) return; T.insert({ name, color: TAG_COLORS[tags.length % TAG_COLORS.length] }); setN(''); };
  return (
    <div className="stack">
      <PageHead title="Etiquetas" sub="Use as mesmas etiquetas em todas as áreas e filtre por elas no Planner" />
      <section className="card">
        <form className="row nowrap" onSubmit={add}><input id="tn" value={n} onChange={(e) => setN(e.target.value)} placeholder="Ex.: Faculdade, Férias, Casa nova" aria-label="Nova etiqueta" /><button className="btn" aria-label="Criar etiqueta"><Icon name="plus" /></button></form>
        {tags?.length === 0 && <Empty>Crie sua primeira etiqueta.</Empty>}
        {(tags || []).map((t) => <div key={t.id} className="tagrow"><b><i className="dot" style={{ background: t.color }} /> {t.name}</b><div className="swatches">{TAG_COLORS.map((c) => <button key={c} style={{ background: c }} className={t.color === c ? 'on' : ''} aria-label={`Cor ${c}`} aria-pressed={t.color === c} onClick={() => T.update(t.id, { color: c })} />)}</div><ConfirmButton onConfirm={() => T.remove(t.id)}>Apagar</ConfirmButton></div>)}
      </section>
    </div>
  );
}
