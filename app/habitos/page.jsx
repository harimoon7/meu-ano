'use client';
import { useState } from 'react';
import { useDayData } from '@/lib/dayData';
import { addDays, daysInMonth, MES, parse, today } from '@/lib/dates';
import { ConfirmButton, Empty, Icon, PageHead, Sheet } from '@/components/ui';
import { AREA_META, areaMeta } from '@/lib/constants';

export default function Habitos() {
  const t = today();
  const D = useDayData(addDays(t, -400), t, { todos: false });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const ym = t.slice(0, 7), nDays = +t.slice(8);
  const start = addDays(t, -((parse(t).getDay() + 6) % 7) - 77);

  const streak = (h) => { let k = t; if (D.hv(h, k) < 1) k = addDays(k, -1); let n = 0; while (D.hv(h, k) >= 1 && n < 400) { n++; k = addDays(k, -1); } return n; };
  const best = (h) => { let b = 0, c = 0; for (let k = addDays(t, -400); k <= t; k = addDays(k, 1)) { c = D.hv(h, k) >= 1 ? c + 1 : 0; b = Math.max(b, c); } return b; };

  return (
    <div>
      <PageHead title="Hábitos" sub="Últimas 12 semanas · cada quadradinho é um dia">
        <button className="btn" onClick={() => { setEdit(null); setOpen(true); }}><Icon name="plus" size={18} /> Novo hábito</button>
      </PageHead>
      {D.loading ? <p className="muted">Carregando…</p> : D.habits.length === 0 ? <Empty icon="leaf">Crie seu primeiro hábito.</Empty> : (
        <div className="grid-cards">
          {D.habits.map((h) => {
            let s = 0; for (let d = 1; d <= nDays; d++) s += D.hv(h, `${ym}-${String(d).padStart(2, '0')}`);
            return (
              <section key={h.id} className="card">
                <div className="row between nowrap"><h3 className="row nowrap" style={{ gap: 8 }}><span className="dot-ic lg" style={{ background: areaMeta(h.area).color }}><Icon name={areaMeta(h.area).icon} size={14} /></span>{h.name}</h3><button className="link-btn" onClick={() => { setEdit(h); setOpen(true); }}>Editar</button></div>
                <p className="muted small">{h.kind === 'check' ? 'Sim ou não' : `Meta diária: ${h.target} ${h.unit || ''}`}</p>
                <div className="heat" aria-label="Últimas 12 semanas">
                  {Array.from({ length: 84 }, (_, i) => {
                    const k = addDays(start, i), v = k > t ? 0 : D.hv(h, k);
                    return <span key={k} title={k} style={{ background: v ? `color-mix(in srgb, var(--pink-d) ${Math.round(25 + v * 75)}%, var(--card2))` : undefined, opacity: k > t ? 0.35 : 1 }} />;
                  })}
                </div>
                <div className="stat">
                  <div><b>{streak(h)}</b>dias seguidos</div>
                  <div><b>{best(h)}</b>melhor sequência</div>
                  <div><b>{Math.round((s / nDays) * 100)}%</b>em {MES[+ym.slice(5) - 1]}</div>
                </div>
              </section>
            );
          })}
        </div>
      )}
      <HabitForm open={open} onClose={() => setOpen(false)} habit={edit} D={D} />
      <p className="muted small" style={{ marginTop: 18 }}>Para marcar os hábitos do dia, use a tela Hoje ou o widget.</p>
    </div>
  );
}

function HabitForm({ open, onClose, habit, D }) {
  const [f, setF] = useState(null);
  const cur = f && f._for === (habit?.id || 'new') ? f : { _for: habit?.id || 'new', name: habit?.name || '', kind: habit?.kind || 'check', target: habit?.target || 8, unit: habit?.unit || '', area: habit?.area || '' };
  const set = (p) => setF({ ...cur, ...p });
  const save = (e) => {
    e.preventDefault();
    const vals = { name: cur.name.trim(), kind: cur.kind, target: cur.kind === 'check' ? 1 : Math.max(1, +cur.target || 1), unit: cur.kind === 'check' ? null : cur.unit.trim(), area: cur.area || null };
    if (!vals.name) return;
    if (habit) D.H.update(habit.id, vals); else D.H.insert({ ...vals, position: D.habits.length });
    setF(null); onClose();
  };
  return (
    <Sheet open={open} onClose={() => { setF(null); onClose(); }} title={habit ? 'Editar hábito' : 'Novo hábito'}>
      <form onSubmit={save}>
        <label className="lbl" htmlFor="hn">Nome</label>
        <input id="hn" value={cur.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Meditar, Skincare, Inglês" />
        <span className="lbl">Área da vida</span>
        <div className="chips">
          {Object.entries(AREA_META).map(([a, m]) => (
            <button type="button" key={a} className={'chip' + (cur.area === a ? ' pink' : '')} aria-pressed={cur.area === a} onClick={() => set({ area: cur.area === a ? '' : a })}>
              <span className="dot-ic" style={{ background: m.color }}><Icon name={m.icon} size={12} /></span>{a}
            </button>
          ))}
        </div>
        <label className="lbl" htmlFor="hk">Tipo</label>
        <select id="hk" value={cur.kind} onChange={(e) => set({ kind: e.target.value })}>
          <option value="check">Sim ou não (ex.: academia)</option>
          <option value="count">Quantidade (ex.: copos de água, páginas)</option>
        </select>
        {cur.kind === 'count' && (
          <div className="row nowrap" style={{ marginTop: 4 }}>
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="ht">Meta diária</label><input id="ht" type="number" min="1" inputMode="numeric" value={cur.target} onChange={(e) => set({ target: e.target.value })} /></div>
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="hu">Unidade</label><input id="hu" value={cur.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="copos" /></div>
          </div>
        )}
        <button className="btn full">{habit ? 'Salvar' : 'Criar hábito'}</button>
        {habit && (
          <div className="row between" style={{ marginTop: 14 }}>
            <button type="button" className="link-btn" onClick={() => { D.H.update(habit.id, { archived: true }); onClose(); }}>Arquivar (guarda o histórico)</button>
            <ConfirmButton onConfirm={() => { D.H.remove(habit.id); onClose(); }}>Apagar com histórico</ConfirmButton>
          </div>
        )}
      </form>
    </Sheet>
  );
}
