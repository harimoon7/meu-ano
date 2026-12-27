'use client';
import { useEffect, useRef, useState } from 'react';
import { useDayData } from '@/lib/dayData';
import { useLocal } from '@/lib/hooks';
import { dayParam, addDays, addMonth, avg, daysInMonth, DOW, fmt, longDate, MESC, monthEnd, pad, parse, today, ymLabel } from '@/lib/dates';
import { WELL, wellAvg } from '@/lib/health';
import { LineChart } from '@/components/charts';
import { ReminderBox } from '@/components/Reminders';
import { TagPicker } from '@/components/Tags';
import { AutoText, Face, Icon, MOODC, MOODS, PageHead, Seg } from '@/components/ui';

const EMO_GOOD = ['Feliz', 'Grata', 'Calma', 'Animada', 'Confiante', 'Amada', 'Orgulhosa', 'Inspirada', 'Aliviada', 'Divertida'];
const EMO_BAD = ['Cansada', 'Ansiosa', 'Triste', 'Irritada', 'Estressada', 'Sozinha', 'Insegura', 'Entediada', 'Sobrecarregada', 'Sensível'];
const FACTORS = ['Sono', 'Trabalho', 'Estudos', 'Família', 'Relacionamento', 'Amigos', 'Saúde', 'Exercício', 'Alimentação', 'Dinheiro', 'Clima', 'Ciclo', 'Fé', 'Lazer', 'Redes sociais'];
const ENERGY = ['', 'Esgotada', 'Baixa', 'Normal', 'Boa', 'Cheia'];

export default function Humor() {
  const t = today();
  const [sel, setSel] = useState(() => dayParam() || t);
  const [view, setView] = useLocal('humor-view', 'mes');
  const [cm, setCm] = useState(t.slice(0, 7));
  const y = cm.slice(0, 4);
  const from = [`${y}-01-01`, addDays(t, -7), addDays(sel, -7)].sort()[0];
  const to = [`${y}-12-31`, t, sel].sort().pop();
  const D = useDayData(from, to, { todos: false });
  const rec = (a, b) => D.days.filter((d) => d.mood && d.day >= a && d.day <= b);
  const mo = rec(cm + '-01', monthEnd(cm));

  return (
    <div className="stack">
      <PageHead title="Humor e bem-estar" sub="Como você se sente, o que pesou e o que ajudou" />
      <div className="hoje2">
        <CheckIn sel={sel} setSel={setSel} D={D} />
        <div className="stack"><Wellbeing sel={sel} D={D} /><Insights D={D} cm={cm} rec={rec} /></div>
      </div>

      <div className="row between">
        <Seg value={view} onChange={setView} options={[['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano em pixels']]} />
        {view !== 'semana' && (
          <div className="row nowrap" style={{ gap: 6 }}>
            <button className="icon-btn sm" onClick={() => setCm(view === 'ano' ? addMonth(cm, -12) : addMonth(cm, -1))} aria-label="Anterior"><Icon name="left" size={18} /></button>
            <b style={{ minWidth: 130, textAlign: 'center', textTransform: 'capitalize' }}>{view === 'ano' ? y : ymLabel(cm)}</b>
            <button className="icon-btn sm" onClick={() => setCm(view === 'ano' ? addMonth(cm, 12) : addMonth(cm, 1))} aria-label="Próximo"><Icon name="right" size={18} /></button>
          </div>
        )}
      </div>

      {view === 'semana' && <Week D={D} onPick={setSel} />}
      {view === 'mes' && (
        <div className="grid2">
          <section className="card"><h3>Calendário</h3><MonthFaces cm={cm} D={D} sel={sel} onPick={setSel} /></section>
          <div className="stack">
            <section className="card"><h3>Dia a dia</h3><MoodChart cm={cm} D={D} /></section>
            <section className="card dist">
              <h3>Como foram os dias</h3>
              {[5, 4, 3, 2, 1].map((v) => {
                const c = mo.filter((d) => d.mood === v).length;
                return <div key={v}><Face v={v} size={30} /><div className="bar"><span style={{ width: `${mo.length ? (c / mo.length) * 100 : 0}%`, background: MOODC[v] }} /></div><span className="muted small">{c}</span></div>;
              })}
            </section>
          </div>
        </div>
      )}
      <WellTrend D={D} />
      <ReminderBox kind="humor" />
      {view === 'ano' && <YearPixels y={y} D={D} onPick={(k) => { setSel(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }} rec={rec} />}
    </div>
  );
}

function CheckIn({ sel, setSel, D }) {
  const d = D.day(sel);
  const save = (p) => D.saveDay(sel, p);
  const toggle = (key, v) => { const cur = d[key] || []; save({ [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }); };
  return (
    <section className="card checkin">
      <div className="calh" style={{ marginBottom: 6 }}>
        <button className="icon-btn sm" onClick={() => setSel(addDays(sel, -1))} aria-label="Dia anterior"><Icon name="left" size={18} /></button>
        <h2 style={{ fontSize: 'calc(20px * var(--fs, 1))' }}>{sel === today() ? 'Hoje' : longDate(sel)}</h2>
        <button className="icon-btn sm" onClick={() => setSel(addDays(sel, 1))} disabled={sel >= today()} aria-label="Próximo dia"><Icon name="right" size={18} /></button>
      </div>
      <div className="moods big">
        {[1, 2, 3, 4, 5].map((v) => (
          <button key={v} aria-pressed={d.mood === v} onClick={() => save({ mood: d.mood === v ? null : v })} style={d.mood === v ? { background: `color-mix(in srgb, ${MOODC[v]} 35%, var(--card))` } : undefined}>
            <Face v={v} size={48} on={!d.mood || d.mood === v} />{MOODS[v]}
          </button>
        ))}
      </div>

      <span className="lbl">Energia {d.energy ? <span className="muted">· {ENERGY[d.energy]}</span> : null}</span>
      <div className="energy" role="radiogroup" aria-label="Energia">
        {[1, 2, 3, 4, 5].map((v) => <button key={v} role="radio" aria-checked={d.energy === v} aria-label={ENERGY[v]} className={d.energy >= v ? 'on' : ''} onClick={() => save({ energy: d.energy === v ? null : v })} />)}
      </div>

      <span className="lbl">O que você sentiu?</span>
      <div className="chips">
        {EMO_GOOD.map((e) => <button key={e} className={'chip emo good' + ((d.emotions || []).includes(e) ? ' on' : '')} aria-pressed={(d.emotions || []).includes(e)} onClick={() => toggle('emotions', e)}>{e}</button>)}
      </div>
      <div className="chips" style={{ marginTop: 6 }}>
        {EMO_BAD.map((e) => <button key={e} className={'chip emo bad' + ((d.emotions || []).includes(e) ? ' on' : '')} aria-pressed={(d.emotions || []).includes(e)} onClick={() => toggle('emotions', e)}>{e}</button>)}
      </div>

      <span className="lbl">O que influenciou?</span>
      <div className="chips">
        {FACTORS.map((e) => <button key={e} className={'chip emo' + ((d.factors || []).includes(e) ? ' on' : '')} aria-pressed={(d.factors || []).includes(e)} onClick={() => toggle('factors', e)}>{e}</button>)}
      </div>

      <div className="row nowrap" style={{ alignItems: 'flex-end' }}>
        <div style={{ flex: '0 0 120px' }}><label className="lbl" htmlFor="hs">Horas de sono</label><input id="hs" type="number" min="0" max="24" step="0.5" inputMode="decimal" key={'s' + sel} defaultValue={d.sleep_hours ?? ''} onBlur={(e) => save({ sleep_hours: e.target.value === '' ? null : +e.target.value })} /></div>
        <div style={{ flex: 1 }}><label className="lbl" htmlFor="hn">Em uma frase</label><AutoText key={'n' + sel} id="hn" value={d.note} placeholder="O que marcou o dia?" onSave={(note) => save({ note })} /></div>
      </div>
      <TagPicker value={d.tags || []} onChange={(tags) => save({ tags })} />
      <p className="muted small" style={{ marginTop: 8 }}>Tudo é salvo na hora.</p>
    </section>
  );
}

/** Seis perguntas de 1 a 5 sobre o bem-estar psicológico do dia. */
function Wellbeing({ sel, D }) {
  const d = D.day(sel), w = d.wellbeing || {}, a = wellAvg(d);
  return (
    <section className="card"><div className="row between"><h2 style={{ fontSize: 'calc(20px * var(--fs, 1))' }}>Bem-estar psicológico</h2>{a && <span className="chip">{fmt(a)} de 5</span>}</div>
      {WELL.map(([k, l, lo, hi]) => <div key={k} className="well"><b>{l}</b><div role="radiogroup" aria-label={l}>{[1, 2, 3, 4, 5].map((v) => <button key={v} role="radio" aria-checked={w[k] === v} aria-label={`${l}: ${v}`} className={w[k] === v ? 'on' : ''} onClick={() => { const n = { ...w }; if (n[k] === v) delete n[k]; else n[k] = v; D.saveDay(sel, { wellbeing: n }); }}>{v}</button>)}</div><small className="muted"><span>{lo}</span><span>{hi}</span></small></div>)}
      <p className="muted small" style={{ marginTop: 12 }}>É um registro pessoal, não um diagnóstico. Se estiver difícil, você pode ligar para o CVV no 188, de graça, a qualquer hora.</p></section>
  );
}
function WellTrend({ D }) {
  const [k, setK] = useState('media');
  const pts = D.days.filter((d) => d.day >= addDays(today(), -89) && d.day <= today()).map((d) => ({ day: d.day, v: k === 'media' ? wellAvg(d) : d.wellbeing?.[k] })).filter((p) => p.v).sort((a, b) => a.day.localeCompare(b.day));
  return <section className="card"><div className="row between"><h3>Evolução do bem-estar</h3><select value={k} onChange={(e) => setK(e.target.value)} aria-label="Aspecto" style={{ width: 210 }}><option value="media">Média geral</option>{WELL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>{pts.length ? <LineChart points={pts} label="Bem-estar" /> : <p className="muted small" style={{ marginTop: 10 }}>Responda às perguntas do dia para ver a linha dos últimos 90 dias.</p>}</section>;
}

function Insights({ D, cm, rec }) {
  const t = today(), y = cm.slice(0, 4);
  const wk = rec(addDays(t, -6), t), mo = rec(cm + '-01', monthEnd(cm)), yr = rec(y + '-01-01', y + '-12-31');
  const count = (rows, key) => { const c = {}; rows.forEach((d) => (d[key] || []).forEach((e) => { c[e] = (c[e] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const emo = count(mo, 'emotions').slice(0, 6);
  const good = count(yr.filter((d) => d.mood >= 4), 'factors').slice(0, 4);
  const bad = count(yr.filter((d) => d.mood <= 2), 'factors').slice(0, 4);
  const sleepGood = avg(yr.filter((d) => d.mood >= 4 && d.sleep_hours != null).map((d) => +d.sleep_hours));
  const sleepBad = avg(yr.filter((d) => d.mood <= 2 && d.sleep_hours != null).map((d) => +d.sleep_hours));
  let streak = 0; for (let k = t; D.day(k).mood; k = addDays(k, -1)) streak++;
  return (
    <section className="card">
      <div className="stat">
        <div><b>{fmt(avg(wk.map((d) => d.mood)))}</b>últimos 7 dias</div>
        <div><b>{fmt(avg(mo.map((d) => d.mood)))}</b>no mês</div>
        <div><b>{fmt(avg(mo.filter((d) => d.energy).map((d) => d.energy)))}</b>energia no mês</div>
        <div><b>{streak}</b>{streak === 1 ? 'dia seguido' : 'dias seguidos'}</div>
      </div>
      <span className="lbl">Emoções mais sentidas no mês</span>
      {emo.length ? <div className="chips">{emo.map(([e, n]) => <span key={e} className={'chip ' + (EMO_GOOD.includes(e) ? 'emo good on' : 'emo bad on')}>{e} · {n}</span>)}</div> : <p className="muted small">Marque emoções no registro para ver aqui.</p>}
      <span className="lbl">Nos dias bons, o que apareceu</span>
      {good.length ? <div className="chips">{good.map(([e, n]) => <span key={e} className="chip">{e} · {n}</span>)}</div> : <p className="muted small">Ainda sem dados.</p>}
      <span className="lbl">Nos dias difíceis, o que apareceu</span>
      {bad.length ? <div className="chips">{bad.map(([e, n]) => <span key={e} className="chip">{e} · {n}</span>)}</div> : <p className="muted small">Ainda sem dados.</p>}
      {sleepGood != null && sleepBad != null && <p className="small" style={{ marginTop: 12 }}>Você dormiu em média <b>{fmt(sleepGood)}h</b> antes dos dias bons e <b>{fmt(sleepBad)}h</b> antes dos difíceis.</p>}
    </section>
  );
}

function Week({ D, onPick }) {
  const t = today();
  return (
    <div className="week-cards">
      {Array.from({ length: 7 }, (_, i) => {
        const k = addDays(t, i - 6), d = D.day(k);
        return (
          <button key={k} className="card wk" onClick={() => { onPick(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={d.mood ? { background: `color-mix(in srgb, ${MOODC[d.mood]} 22%, var(--card))` } : undefined}>
            <span className="muted small" style={{ textTransform: 'capitalize' }}>{DOW[parse(k).getDay()]} {+k.slice(8)}</span>
            {d.mood ? <Face v={d.mood} size={40} /> : <span className="wk-empty">+</span>}
            <b className="small">{d.mood ? MOODS[d.mood] : 'Registrar'}</b>
            {d.energy ? <span className="energy mini">{[1, 2, 3, 4, 5].map((v) => <i key={v} className={d.energy >= v ? 'on' : ''} />)}</span> : null}
            {(d.emotions || []).length > 0 && <span className="muted small clip" style={{ maxWidth: '100%' }}>{d.emotions.slice(0, 2).join(', ')}</span>}
          </button>
        );
      })}
    </div>
  );
}

function MonthFaces({ cm, D, sel, onPick }) {
  const first = (parse(cm + '-01').getDay() + 6) % 7;
  return (
    <>
      <div className="dows" style={{ marginTop: 10 }}>{['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="cal" style={{ marginTop: 6 }}>
        {Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}
        {Array.from({ length: daysInMonth(cm) }, (_, i) => {
          const k = `${cm}-${pad(i + 1)}`, d = D.day(k);
          return (
            <button key={k} className={'mf' + (k === sel ? ' sel' : '')} onClick={() => { onPick(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`${longDate(k)}${d.mood ? ': ' + MOODS[d.mood] : ''}`} disabled={k > today()}>
              {d.mood ? <Face v={d.mood} size={30} /> : <span className="muted small">{i + 1}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function YearPixels({ y, D, onPick, rec }) {
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`);
  return (
    <section className="card">
      <h3>{y} em pixels</h3>
      <p className="muted small" style={{ marginTop: 4 }}>Cada quadradinho é um dia. Toque para abrir o registro.</p>
      <div className="pixels scroll-x">
        <div className="px-row px-head"><span />{Array.from({ length: 31 }, (_, i) => <span key={i}>{i + 1}</span>)}</div>
        {months.map((mm, mi) => (
          <div key={mm} className="px-row">
            <span>{MESC[mi]}</span>
            {Array.from({ length: 31 }, (_, i) => {
              if (i >= daysInMonth(mm)) return <i key={i} className="px none" />;
              const k = `${mm}-${pad(i + 1)}`, m = D.day(k).mood;
              return <button key={i} className="px" style={m ? { background: MOODC[m] } : undefined} onClick={() => onPick(k)} aria-label={`${longDate(k)}${m ? ': ' + MOODS[m] : ''}`} disabled={k > today()} />;
            })}
          </div>
        ))}
      </div>
      <div className="legend">{[1, 2, 3, 4, 5].map((v) => <span key={v}><i className="sw" style={{ background: MOODC[v] }} />{MOODS[v]}</span>)}</div>
      <span className="lbl">Média por mês</span>
      <div className="mbars">
        {months.map((mm, i) => {
          const a = avg(rec(mm + '-01', monthEnd(mm)).map((d) => d.mood));
          return <div key={mm}><span>{a ? fmt(a) : ''}</span><i style={{ height: `${a ? (a / 5) * 100 : 3}%`, background: a ? MOODC[Math.round(a)] : 'var(--card2)' }} />{MESC[i]}</div>;
        })}
      </div>
    </section>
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
  const H = 200, L = 30, R = 10, T = 12, B = 26, n = daysInMonth(cm);
  const x = (d) => L + ((d - 1) / (n - 1)) * (w - L - R), yy = (v) => T + ((5 - v) / 4) * (H - T - B);
  const pts = [], en = [];
  for (let d = 1; d <= n; d++) { const r = D.day(`${cm}-${pad(d)}`); if (r.mood) pts.push([x(d), yy(r.mood), r.mood, d]); if (r.energy) en.push([x(d), yy(r.energy)]); }
  const step = w < 480 ? 7 : 5;
  return (
    <div ref={ref} style={{ height: H + 22, marginTop: 8 }}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label="Humor e energia em cada dia do mês">
          {[1, 2, 3, 4, 5].map((v) => <g key={v}><line x1={L} x2={w - R} y1={yy(v)} y2={yy(v)} stroke="currentColor" strokeOpacity=".1" /><circle cx={12} cy={yy(v)} r={6} fill={MOODC[v]} /></g>)}
          {Array.from({ length: Math.ceil(n / step) }, (_, i) => 1 + i * step).map((d) => <text key={d} x={x(d)} y={H - 6} fontSize="12" textAnchor="middle" fill="currentColor" opacity=".55">{d}</text>)}
          {en.length > 1 && <polyline points={en.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke="var(--lilac)" strokeWidth="2" strokeDasharray="4 4" />}
          {pts.length > 1 && <polyline points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke="var(--pink-d)" strokeOpacity=".5" strokeWidth="2.5" strokeLinejoin="round" />}
          {pts.map((p) => <circle key={p[3]} cx={p[0]} cy={p[1]} r={6} fill={MOODC[p[2]]} stroke="var(--card)" strokeWidth="2" />)}
          {!pts.length && <text x={w / 2} y={H / 2} textAnchor="middle" fill="currentColor" opacity=".55" fontSize="14">Sem registros neste mês</text>}
        </svg>
      )}
      <div className="legend" style={{ marginTop: 0 }}><span><i className="sw" style={{ background: 'var(--pink-d)' }} />humor</span><span><i className="sw" style={{ background: 'var(--lilac)' }} />energia</span></div>
    </div>
  );
}
