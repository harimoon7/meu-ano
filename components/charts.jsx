'use client';
import { useEffect, useRef, useState } from 'react';
import { shortDate } from '@/lib/dates';

/** Linha simples ao longo do tempo. points: [{day, v}] em ordem. */
export function LineChart({ points, unit = '', goal, height = 190, label }) {
  const ref = useRef(), [w, setW] = useState(0);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  const n1 = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const vs = [...points.map((p) => p.v), ...(goal ? [goal] : [])];
  const lo = Math.min(...vs), hi = Math.max(...vs), padV = (hi - lo) * 0.15 || 1;
  const t0 = +new Date(points[0].day), t1 = +new Date(points[points.length - 1].day);
  const L = 44, R = 18, T = 26, B = 46;
  const x = (d) => (t1 === t0 ? (L + w - R) / 2 : L + ((+new Date(d) - t0) / (t1 - t0)) * (w - L - R));
  const y = (v) => T + (1 - (v - lo + padV) / (hi - lo + 2 * padV)) * (height - T - B);
  const last = points[points.length - 1];
  return (
    <div ref={ref} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={`${label}: de ${n1(points[0].v)} para ${n1(last.v)} ${unit}`} className="lchart">
          {(hi > lo ? [lo, hi] : [lo]).map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{n1(v)}</text></g>)}
          {goal ? <><line x1={L} x2={w - R} y1={y(goal)} y2={y(goal)} stroke="var(--mute)" strokeDasharray="5 5" /><text x={L + 4} y={y(goal) - 6}>meta</text></> : null}
          <polyline fill="none" stroke="var(--pink-d)" strokeWidth="2.5" strokeLinejoin="round" points={points.map((p) => `${x(p.day)},${y(p.v)}`).join(' ')} />
          {points.map((p) => <circle key={p.day} cx={x(p.day)} cy={y(p.v)} r={p === last ? 5 : 3} fill="var(--pink-d)"><title>{`${shortDate(p.day)}: ${n1(p.v)} ${unit}`}</title></circle>)}
          <text x={x(last.day)} y={y(last.v) + (points.length > 1 && points[points.length - 2].v > last.v ? 21 : -11)} textAnchor={points.length > 1 ? 'end' : 'middle'} className="big">{n1(last.v)} {unit}</text>
          <text x={L} y={height - 6}>{shortDate(points[0].day)}</text>
          {t1 > t0 && <text x={w - R} y={height - 6} textAnchor="end">{shortDate(last.day)}</text>}
        </svg>
      )}
    </div>
  );
}

/** Barras com rótulo: items [[rótulo, valor, texto]] */
export function Bars({ items, height = 150, goal }) {
  const max = Math.max(goal || 0, ...items.map((i) => i[1])) || 1;
  return (
    <div className="mbars" style={{ height, gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([l, v, t], i) => <div key={i}><span>{v ? t : ''}</span><i style={{ height: `${v ? Math.max(4, (v / max) * 72) : 2}%`, background: v ? (goal && v >= goal ? 'var(--pink-d)' : 'var(--pink)') : 'var(--line)' }} />{l}</div>)}
    </div>
  );
}
