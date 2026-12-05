'use client';
import { useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { avg, shortDate } from '@/lib/dates';
import { AutoText, Bar, ConfirmButton, Empty, Icon, PageHead, Sheet } from '@/components/ui';

export default function Metas() {
  const { user, profile, isPinned, togglePin } = useApp();
  const [year, setYear] = useState(new Date().getFullYear());
  const [goals, G] = useRows('goals', { eq: { year }, order: 'created_at', asc: true });
  const [notes, N] = useRows('year_notes', { eq: { year }, order: 'year' });
  const [open, setOpen] = useState(false);
  const note = (notes || [])[0] || {};
  const saveNote = (p) => N.upsert({ user_id: user.id, year, ...p }, 'user_id,year');
  const list = goals || [];
  const done = list.filter((g) => g.done).length;
  const ap = avg(list.map((g) => (g.done ? 100 : g.progress || 0)));
  const byArea = {};
  list.forEach((g) => { (byArea[g.area || 'Geral'] = byArea[g.area || 'Geral'] || []).push(g); });

  return (
    <div className="stack">
      <PageHead title="Metas do ano" sub="Seus objetivos por área da vida">
        <button className="btn" onClick={() => setOpen(true)}><Icon name="plus" size={18} /> Nova meta</button>
      </PageHead>
      <div className="calh">
        <button className="icon-btn" onClick={() => setYear(year - 1)} aria-label="Ano anterior"><Icon name="left" /></button>
        <h2>{year}</h2>
        <button className="icon-btn" onClick={() => setYear(year + 1)} aria-label="Próximo ano"><Icon name="right" /></button>
      </div>
      <div className="grid2">
        <section className="card">
          <label className="lbl" htmlFor="yw" style={{ marginTop: 0 }}>Palavra do ano</label>
          <AutoText key={'w' + year} id="yw" value={note.word} placeholder="Ex.: Constância" onSave={(word) => saveNote({ word })} />
          <label className="lbl" htmlFor="yf">Como quero estar no fim do ano</label>
          <AutoText key={'f' + year} id="yf" rows={4} value={note.feel} placeholder="Escreva como se já tivesse acontecido…" onSave={(feel) => saveNote({ feel })} />
        </section>
        <section className="card">
          <div className="stat"><div><b>{list.length}</b>metas</div><div><b>{done}</b>concluídas</div><div><b>{ap == null ? '–' : Math.round(ap) + '%'}</b>progresso médio</div></div>
          <div style={{ marginTop: 16 }}><Bar p={(ap || 0) / 100} /></div>
        </section>
      </div>
      {goals && list.length === 0 && <Empty icon="target">Nenhuma meta para {year} ainda.</Empty>}
      <div className="grid-cards">
        {Object.entries(byArea).map(([area, gs]) => (
          <section key={area} className="card">
            <h3>{area}</h3>
            {gs.map((g) => (
              <div key={g.id} className="card soft" style={{ marginTop: 10, padding: 14 }}>
                <div className="row between nowrap">
                  <b style={{ textDecoration: g.done ? 'line-through' : 'none' }}>{g.title}</b>
                  {g.due && <span className="chip">até {shortDate(g.due)}</span>}
                </div>
                {g.why && <p className="muted small" style={{ marginTop: 4 }}>Por quê: {g.why}</p>}
                <div className="row nowrap" style={{ marginTop: 8 }}>
                  <input type="range" min="0" max="100" step="5" value={g.done ? 100 : g.progress || 0} disabled={g.done}
                    onChange={(e) => G.update(g.id, { progress: +e.target.value })} aria-label={`Progresso de ${g.title}`} />
                  <b style={{ width: '3.2em', textAlign: 'right' }}>{g.done ? 100 : g.progress || 0}%</b>
                </div>
                <div className="row between">
                  <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={g.done} onChange={(e) => G.update(g.id, { done: e.target.checked })} /> Concluída</label>
                  <div className="row" style={{ gap: 0 }}>
                    <button className="link-btn" onClick={() => togglePin('goal', g.id)}>{isPinned('goal', g.id) ? 'Desafixar' : 'Fixar no perfil'}</button>
                    <ConfirmButton onConfirm={() => G.remove(g.id)} />
                  </div>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
      <GoalForm open={open} onClose={() => setOpen(false)} areas={profile?.areas || []} onSave={(v) => G.insert({ ...v, year })} />
    </div>
  );
}

function GoalForm({ open, onClose, areas, onSave }) {
  const [f, setF] = useState({ title: '', area: '', due: '', why: '' });
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    onSave({ title: f.title.trim(), area: f.area || areas[0] || 'Geral', due: f.due || null, why: f.why.trim() || null, progress: 0, done: false });
    setF({ title: '', area: '', due: '', why: '' }); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Nova meta">
      <form onSubmit={submit}>
        <label className="lbl" htmlFor="gt">Meta</label>
        <input id="gt" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex.: Ler 24 livros" />
        <label className="lbl" htmlFor="ga">Área da vida</label>
        <select id="ga" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{areas.map((a) => <option key={a}>{a}</option>)}</select>
        <label className="lbl" htmlFor="gd">Prazo (opcional)</label>
        <input id="gd" type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} />
        <label className="lbl" htmlFor="gw">Por que isso importa?</label>
        <textarea id="gw" rows={3} value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} />
        <button className="btn full">Adicionar meta</button>
      </form>
    </Sheet>
  );
}
