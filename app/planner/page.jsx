'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocal } from '@/lib/hooks';
import { addDays, addMonth, DOW, longDate, monthEnd, parse, shortDate, today, weekStart, ymLabel } from '@/lib/dates';
import { AREAS, range, useTimeline } from '@/lib/timeline';
import { toggleTodo } from '@/lib/todos';
import { Filter, match, TagList } from '@/components/Tags';
import TodoForm from '@/components/TodoForm';
import { Empty, Face, Icon, PageHead, Seg } from '@/components/ui';

const IDS = Object.keys(AREAS);
export default function Planner() {
  const [view, setView] = useLocal('planner-view', 'dia');
  useEffect(() => { if (/[?&]dia=/.test(window.location.search)) setView('dia'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [day, setDay] = useState(() => { const d = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('dia'); return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : today(); });
  const [hide, setHide] = useLocal('planner-hide', []);
  const [f, setF] = useState({ q: '', tag: '' });
  const [form, setForm] = useState(null);
  const from = view === 'mes' ? day.slice(0, 7) + '-01' : view === 'semana' ? weekStart(day) : day;
  const to = view === 'mes' ? monthEnd(day.slice(0, 7)) : view === 'semana' ? addDays(from, 6) : day;
  const T = useTimeline(from, to), t = today(), filtering = !!(f.q.trim() || f.tag);
  // aplica áreas escolhidas, etiqueta e texto
  const pick = (k) => { const o = {}; for (const [a, v] of Object.entries(T.at(k))) { if (hide.includes(a)) continue; const items = filtering ? v.items.filter((i) => !(i.secret && f.q.trim()) && match(f, i.tags, i.title, i.sub, AREAS[a][0])) : v.items; if (items.length) o[a] = { ...v, items }; } return o; };
  const step = (n) => setDay(view === 'mes' ? addMonth(day.slice(0, 7), n) + '-01' : addDays(day, view === 'semana' ? n * 7 : n));
  const title = view === 'mes' ? ymLabel(day.slice(0, 7)) : view === 'semana' ? `${shortDate(from)} a ${shortDate(to)}` : day === t ? `Hoje, ${shortDate(day)}` : longDate(day);
  const open = (k) => { setDay(k); setView('dia'); window.scrollTo({ top: 0 }); };
  const cur = form?.id ? T.D.todos.find((x) => x.id === form.id) : form;
  return (
    <div className="stack">
      <PageHead title="Planner" sub="Tudo o que você registrou, em todas as áreas"><button className="btn" onClick={() => setForm({ day: view === 'dia' ? day : t })}><Icon name="plus" size={18} /> Registrar</button></PageHead>
      <div className="row between"><Seg value={view} onChange={setView} options={[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']]} />
        <div className="row nowrap pnav"><button className="icon-btn" onClick={() => step(-1)} aria-label="Anterior"><Icon name="left" /></button><b>{title}</b><button className="icon-btn" onClick={() => step(1)} aria-label="Próximo"><Icon name="right" /></button></div></div>
      <Filter f={f} onChange={setF} placeholder="Buscar nos registros" />
      <div className="chips areas" role="group" aria-label="Áreas"><button className={'chip' + (hide.length ? '' : ' pink')} aria-pressed={!hide.length} onClick={() => setHide([])}>Todas</button>
        {IDS.map((a) => { const on = hide.length > 0 && !hide.includes(a); return <button key={a} className={'chip tag' + (on ? ' on' : '')} style={{ '--tc': AREAS[a][2] }} aria-pressed={on} onClick={() => { const shown = hide.length ? IDS.filter((x) => !hide.includes(x)) : [], next = shown.includes(a) ? shown.filter((x) => x !== a) : [...shown, a]; setHide(next.length ? IDS.filter((x) => !next.includes(x)) : []); }}><i className="dot" />{AREAS[a][0]}</button>; })}</div>
      {!T.ready ? <p className="muted">Carregando…</p> : view === 'dia' ? <Day k={day} o={pick(day)} hide={hide} filtering={filtering} T={T} onEdit={(x) => setForm(x)} />
        : view === 'semana' ? <Week days={range(from, to)} pick={pick} open={open} hide={hide} /> : <Month days={range(from, to)} pick={pick} open={open} hide={hide} />}
      {form && cur && <TodoForm key={form.id || 'new'} t={cur} onClose={() => setForm(null)} onSave={(v) => { if (form.id) T.D.T.update(form.id, v); else T.D.T.insert(v); setForm(null); }} onDelete={form.id ? () => { T.D.T.remove(form.id); setForm(null); } : null} />}
    </div>
  );
}
const Val = ({ v }) => (v.short === 'face' ? <Face v={v.mood} size={28} /> : v.short);

function Day({ k, o, hide, filtering, T, onEdit }) {
  const ids = IDS.filter((a) => o[a]), rest = IDS.filter((a) => !o[a] && !hide.includes(a));
  const link = (a) => `${AREAS[a][3]}${['agua', 'humor'].includes(a) ? `?dia=${k}` : ''}`;
  return (
    <>
      {ids.length > 0 && <div className="tiles">{ids.map((a) => <a key={a} href={'#' + a} onClick={(e) => { e.preventDefault(); document.getElementById('pl-' + a)?.scrollIntoView({ block: 'center' }); }} style={{ '--tc': AREAS[a][2], '--p': (o[a].p || 0) * 100 + '%' }}><Icon name={AREAS[a][1]} size={18} /><b><Val v={o[a]} /></b><small>{AREAS[a][0]}</small></a>)}</div>}
      {!ids.length && <section className="card"><Empty icon="cal">{filtering ? 'Nada com esse filtro neste dia.' : 'Nada registrado neste dia.'}</Empty></section>}
      <div className="pday">{ids.map((a) => { const [l, i, c] = AREAS[a]; return (
        <section key={a} id={'pl-' + a} className="card parea" style={{ '--tc': c }}>
          <Link href={link(a)} className="phead"><span className="bub"><Icon name={i} size={18} /></span><h3>{l}</h3><Icon name="right" size={18} /></Link>
          {o[a].items.map((x) => <div key={x.id} className={'pitem' + (x.done && x.todo ? ' done' : '')}>
            {x.todo && x.done !== undefined ? <input type="checkbox" checked={x.done} onChange={() => toggleTodo(T.D.T, x.todo)} aria-label={`Concluir ${x.title}`} /> : <i style={x.color ? { background: x.color } : undefined} />}
            {x.todo ? <button className="todo-t" onClick={() => onEdit(x.todo)}><Body x={x} /></button> : <div><Body x={x} /></div>}</div>)}
        </section>); })}</div>
      {!filtering && rest.length > 0 && k <= today() && <section className="card"><h3>Ainda sem registro</h3><div className="chips" style={{ marginTop: 10 }}>{rest.map((a) => <Link key={a} href={link(a)} className="chip"><Icon name={AREAS[a][1]} size={14} />{AREAS[a][0]}</Link>)}</div></section>}
    </>
  );
}
const Body = ({ x }) => <><b>{x.time && <time>{x.time}</time>}{x.title}</b>{x.sub && <small>{x.sub}</small>}<TagList value={x.tags} /></>;

function Week({ days, pick, open, hide }) {
  const data = days.map((k) => pick(k)), ids = IDS.filter((a) => !hide.includes(a) && data.some((o) => o[a])), t = today();
  if (!ids.length) return <section className="card"><Empty icon="cal">Nada registrado nesta semana.</Empty></section>;
  return (
    <section className="card pweek"><div className="pgrid head"><span />{days.map((k) => <button key={k} className={k === t ? 'tod' : ''} onClick={() => open(k)} aria-label={longDate(k)}><small>{DOW[parse(k).getDay()]}</small>{+k.slice(8)}</button>)}</div>
      {ids.map((a) => <div key={a} className="pgrid" style={{ '--tc': AREAS[a][2] }}><span className="pl"><Icon name={AREAS[a][1]} size={16} /><em>{AREAS[a][0]}</em></span>{days.map((k, i) => { const v = data[i][a]; return <button key={k} className={v ? 'on' : ''} style={v ? { '--s': 18 + (v.p || 0) * 42 + '%' } : undefined} onClick={() => open(k)} aria-label={`${AREAS[a][0]}, ${longDate(k)}: ${v ? v.items.map((x) => x.title).join(', ') : 'sem registro'}`}>{v && <Val v={v} />}</button>; })}</div>)}
      <p className="muted small" style={{ marginTop: 10 }}>Quanto mais forte a cor, mais perto da meta. Toque num dia para abrir.</p></section>
  );
}
function Month({ days, pick, open, hide }) {
  const data = useMemo(() => days.map((k) => pick(k)), [days, pick]), t = today(), past = days.filter((k) => k <= t).length || 1;
  const sum = IDS.filter((a) => !hide.includes(a)).map((a) => [a, data.filter((o, i) => days[i] <= t && o[a] && (a !== 'cabelo' || o[a].p)).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  return (
    <div className="hoje2 pmonth"><section className="card"><div className="dows">{['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="pcal">{Array.from({ length: (parse(days[0]).getDay() + 6) % 7 }, (_, i) => <span key={'e' + i} />)}{days.map((k, i) => { const o = data[i], ids = IDS.filter((a) => o[a]); return <button key={k} className={(k === t ? 'tod' : '') + (k > t ? ' fut' : '')} onClick={() => open(k)} aria-label={`${longDate(k)}: ${ids.map((a) => AREAS[a][0]).join(', ') || 'sem registro'}`}><small>{+k.slice(8)}{o.humor?.mood ? <Face v={o.humor.mood} size={18} /> : null}</small><span>{ids.filter((a) => a !== 'humor' || !o.humor.mood).map((a) => <i key={a} style={{ background: AREAS[a][2], opacity: a === 'cabelo' && !o[a].p ? 0.4 : 1 }} />)}</span></button>; })}</div></section>
      <section className="card"><h3>Dias com registro</h3>{!sum.length && <p className="muted small" style={{ marginTop: 8 }}>Nada neste mês.</p>}{sum.map(([a, n]) => <div key={a} className="kbar"><span><i className="dot" style={{ background: AREAS[a][2] }} /> {AREAS[a][0]}</span><div className="bar"><span style={{ width: (n / past) * 100 + '%', background: AREAS[a][2] }} /></div><b>{n}</b></div>)}</section></div>
  );
}
