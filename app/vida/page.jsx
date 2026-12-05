'use client';
import { useMemo, useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { addMonth, avg, fmt, today, ymLabel } from '@/lib/dates';
import { AutoText, Icon, PageHead } from '@/components/ui';

export default function Vida() {
  const { user, profile, updateProfile } = useApp();
  const areas = profile?.areas || [];
  const [rm, setRm] = useState(today().slice(0, 7));
  const [rows, R] = useRows('life_ratings', { order: 'month', asc: false });
  const [cmpA, setA] = useState(null);
  const [cmpB, setB] = useState(null);
  const [na, setNa] = useState('');
  const byMonth = useMemo(() => { const m = {}; (rows || []).forEach((r) => { m[r.month] = r; }); return m; }, [rows]);
  const cur = byMonth[rm] || {};
  const sc = cur.scores || {};

  const months = [...new Set([rm, today().slice(0, 7), ...Object.keys(byMonth)])].sort().reverse();
  const periods = [...new Set(months.map((m) => m.slice(0, 4)))].concat(months);
  const A = cmpA && periods.includes(cmpA) ? cmpA : rm;
  const B = cmpB && periods.includes(cmpB) ? cmpB : months.find((m) => m !== A) || A;
  const scores = (p) => {
    const o = {};
    areas.forEach((a) => {
      if (p.length === 7) o[a] = (byMonth[p]?.scores || {})[a] ?? null;
      else o[a] = avg(Object.values(byMonth).filter((r) => r.month.startsWith(p)).map((r) => (r.scores || {})[a]).filter((v) => v != null));
    });
    return o;
  };
  const setScore = (a, v) => R.upsert({ user_id: user.id, month: rm, scores: { ...sc, [a]: v } }, 'user_id,month');

  return (
    <div className="stack">
      <PageHead title="Áreas da vida" sub="Dê uma nota de 0 a 10 para cada área, uma vez por mês, e compare períodos" />
      <div className="grid2">
        <section className="card">
          <div className="calh">
            <button className="icon-btn" onClick={() => setRm(addMonth(rm, -1))} aria-label="Mês anterior"><Icon name="left" /></button>
            <h3 style={{ textTransform: 'capitalize' }}>Notas de {ymLabel(rm)}</h3>
            <button className="icon-btn" onClick={() => setRm(addMonth(rm, 1))} aria-label="Próximo mês"><Icon name="right" /></button>
          </div>
          {areas.map((a) => (
            <div key={a} className="rate">
              <label htmlFor={'r' + a}>{a}</label>
              <input id={'r' + a} type="range" min="0" max="10" step="1" value={sc[a] ?? 5} style={{ opacity: sc[a] == null ? 0.4 : 1 }} onChange={(e) => setScore(a, +e.target.value)} />
              <output>{sc[a] ?? '–'}</output>
            </div>
          ))}
          <label className="lbl" htmlFor="rn">Reflexão do mês</label>
          <AutoText key={rm} id="rn" rows={3} value={cur.note} placeholder="O que puxou as notas para cima ou para baixo?" onSave={(note) => R.upsert({ user_id: user.id, month: rm, note, scores: sc }, 'user_id,month')} />
          <details style={{ marginTop: 16 }}>
            <summary className="muted" style={{ cursor: 'pointer', fontWeight: 700 }}>Editar áreas</summary>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              {areas.map((a) => <span key={a} className="chip">{a}<button className="link-btn" style={{ minHeight: 28, padding: '0 2px' }} aria-label={`Remover ${a}`} onClick={() => updateProfile({ areas: areas.filter((x) => x !== a) })}>×</button></span>)}
            </div>
            <form className="row nowrap" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); const v = na.trim(); if (v && !areas.includes(v)) updateProfile({ areas: [...areas, v] }); setNa(''); }}>
              <input value={na} onChange={(e) => setNa(e.target.value)} placeholder="Nova área" aria-label="Nova área" />
              <button className="btn">Adicionar</button>
            </form>
          </details>
        </section>
        <section className="card">
          <h3>Comparar períodos</h3>
          <div className="row nowrap" style={{ marginTop: 10 }}>
            <label className="muted small" style={{ flex: 1 }}>A (rosa)<select value={A} onChange={(e) => setA(e.target.value)}>{periods.map((p) => <option key={p} value={p}>{ymLabel(p)}</option>)}</select></label>
            <label className="muted small" style={{ flex: 1 }}>B (lilás)<select value={B} onChange={(e) => setB(e.target.value)}>{periods.map((p) => <option key={p} value={p}>{ymLabel(p)}</option>)}</select></label>
          </div>
          <p className="muted small" style={{ marginTop: 6 }}>Anos mostram a média dos meses avaliados.</p>
          <Radar areas={areas} A={scores(A)} B={scores(B)} la={ymLabel(A)} lb={ymLabel(B)} />
        </section>
      </div>
    </div>
  );
}

function Radar({ areas, A, B, la, lb }) {
  const n = areas.length, cx = 220, cy = 200, R = 128;
  if (n < 3) return <p className="muted">Adicione pelo menos 3 áreas.</p>;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n, r = (R * (v || 0)) / 10; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const poly = (S, c) => <polygon points={areas.map((a, i) => pt(i, S[a]).join(',')).join(' ')} fill={c} fillOpacity=".28" stroke={c} strokeWidth="2.5" strokeLinejoin="round" />;
  return (
    <>
      <svg viewBox="0 0 440 400" style={{ width: '100%', maxWidth: 440, display: 'block', margin: '8px auto 0' }} role="img" aria-label="Roda da vida">
        {[2, 4, 6, 8, 10].map((l) => <polygon key={l} points={areas.map((_, i) => pt(i, l).join(',')).join(' ')} fill="none" stroke="currentColor" strokeOpacity=".1" />)}
        {areas.map((a, i) => {
          const [x, y] = pt(i, 10), [lx, ly] = pt(i, 11.9);
          return <g key={a}><line x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" strokeOpacity=".1" />
            <text x={lx} y={ly + 4} fontSize="12.5" fontWeight="700" textAnchor={Math.abs(lx - cx) < 10 ? 'middle' : lx < cx ? 'end' : 'start'} fill="currentColor">{a.length > 15 ? a.slice(0, 14) + '…' : a}</text></g>;
        })}
        {poly(B, '#b59cff')}{poly(A, '#f0628f')}
      </svg>
      <div className="legend" style={{ justifyContent: 'center' }}><span><i className="sw" style={{ background: '#f0628f' }} />{la}</span><span><i className="sw" style={{ background: '#b59cff' }} />{lb}</span></div>
      <table style={{ marginTop: 10 }}>
        <thead><tr><th>Área</th><th className="n">A</th><th className="n">B</th><th className="n">Dif.</th></tr></thead>
        <tbody>{areas.map((a) => { const x = A[a], y = B[a], d = x != null && y != null ? x - y : null; return <tr key={a}><td>{a}</td><td className="n">{fmt(x)}</td><td className="n">{fmt(y)}</td><td className={'n ' + (d > 0 ? 'up' : d < 0 ? 'down' : '')}>{d == null ? '–' : (d > 0 ? '+' : '') + fmt(d)}</td></tr>; })}</tbody>
      </table>
    </>
  );
}
