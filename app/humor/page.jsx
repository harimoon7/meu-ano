'use client';
import { useEffect, useRef, useState } from 'react';
import { useDayData } from '@/lib/dayData';
import { addDays, addMonth, avg, daysInMonth, DOW, fmt, MESC, monthEnd, pad, parse, today, ymLabel } from '@/lib/dates';
import { Face, Icon, MOODC, PageHead } from '@/components/ui';

export default function Humor() {
  const [cm, setCm] = useState(today().slice(0, 7));
  const y = cm.slice(0, 4), t = today();
  const from = `${y}-01-01` < addDays(t, -7) ? `${y}-01-01` : addDays(t, -7);
  const D = useDayData(from, `${y}-12-31` > t ? `${y}-12-31` : t, { todos: false });
  const moodsIn = (a, b) => D.days.filter((d) => d.mood && d.day >= a && d.day <= b).map((d) => d.mood);
  const wk = moodsIn(addDays(t, -6), t), mo = moodsIn(cm + '-01', monthEnd(cm)), yr = moodsIn(y + '-01-01', y + '-12-31');

  return (
    <div className="stack">
      <PageHead title="Humor" sub="Como você tem se sentido, dia a dia" />
      <div className="calh">
        <button className="icon-btn" onClick={() => setCm(addMonth(cm, -1))} aria-label="Mês anterior"><Icon name="left" /></button>
        <h2>{ymLabel(cm)}</h2>
        <button className="icon-btn" onClick={() => setCm(addMonth(cm, 1))} aria-label="Próximo mês"><Icon name="right" /></button>
      </div>
      <section className="card stat">
        <div><b>{fmt(avg(wk))}</b>últimos 7 dias</div>
        <div><b>{fmt(avg(mo))}</b>média do mês</div>
        <div><b>{fmt(avg(yr))}</b>média de {y}</div>
        <div><b>{mo.length}</b>dias registrados</div>
      </section>
      <div className="grid2">
        <section className="card"><h3>Dia a dia</h3><MoodChart cm={cm} D={D} /></section>
        <div className="stack">
          <section className="card">
            <h3>Última semana</h3>
            <div className="row between nowrap" style={{ marginTop: 10 }}>
              {Array.from({ length: 7 }, (_, i) => {
                const k = addDays(t, i - 6), m = D.day(k).mood;
                return <div key={k} style={{ textAlign: 'center' }}><div className="muted small">{DOW[parse(k).getDay()]}</div>{m ? <Face v={m} size={34} /> : <div className="muted" style={{ height: 34, lineHeight: '34px' }}>·</div>}</div>;
              })}
            </div>
          </section>
          <section className="card dist">
            <h3>Como foram os dias do mês</h3>
            {[5, 4, 3, 2, 1].map((v) => {
              const c = mo.filter((x) => x === v).length;
              return <div key={v}><Face v={v} size={32} /><div className="bar"><span style={{ width: `${mo.length ? (c / mo.length) * 100 : 0}%`, background: MOODC[v] }} /></div><span className="muted small">{c}</span></div>;
            })}
          </section>
        </div>
      </div>
      <section className="card">
        <h3>Média por mês em {y}</h3>
        <div className="mbars" style={{ marginTop: 14 }}>
          {MESC.map((l, i) => {
            const mm = `${y}-${pad(i + 1)}`, a = avg(moodsIn(mm + '-01', monthEnd(mm)));
            return <div key={l}><span>{a ? fmt(a) : ''}</span><i style={{ height: `${a ? (a / 5) * 100 : 3}%`, background: a ? MOODC[Math.round(a)] : 'var(--card2)' }} />{l}</div>;
          })}
        </div>
      </section>
    </div>
  );
}

function MoodChart({ cm, D }) {
  const ref = useRef();
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const H = 230, L = 30, R = 10, T = 12, B = 26, n = daysInMonth(cm);
  const x = (d) => L + ((d - 1) / (n - 1)) * (w - L - R), yy = (v) => T + ((5 - v) / 4) * (H - T - B);
  const pts = [];
  for (let d = 1; d <= n; d++) { const m = D.day(`${cm}-${pad(d)}`).mood; if (m) pts.push([x(d), yy(m), m, d]); }
  const step = w < 480 ? 7 : 5;
  return (
    <div ref={ref} style={{ height: H, marginTop: 8 }}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label="Humor em cada dia do mês">
          {[1, 2, 3, 4, 5].map((v) => <g key={v}><line x1={L} x2={w - R} y1={yy(v)} y2={yy(v)} stroke="currentColor" strokeOpacity=".1" /><circle cx={12} cy={yy(v)} r={6} fill={MOODC[v]} /></g>)}
          {Array.from({ length: Math.ceil(n / step) }, (_, i) => 1 + i * step).map((d) => <text key={d} x={x(d)} y={H - 6} fontSize="12" textAnchor="middle" fill="currentColor" opacity=".55">{d}</text>)}
          {pts.length > 1 && <polyline points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke="var(--pink-d)" strokeOpacity=".45" strokeWidth="2.5" strokeLinejoin="round" />}
          {pts.map((p) => <circle key={p[3]} cx={p[0]} cy={p[1]} r={6} fill={MOODC[p[2]]} stroke="var(--card)" strokeWidth="2" />)}
          {!pts.length && <text x={w / 2} y={H / 2} textAnchor="middle" fill="currentColor" opacity=".55" fontSize="14">Sem registros neste mês</text>}
        </svg>
      )}
    </div>
  );
}
