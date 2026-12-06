'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApp, useRows } from '@/lib/hooks';
import { useDayData } from '@/lib/dayData';
import { addDays, addMonth, daysInMonth, DOW, longDate, monthEnd, pad, parse, today, weekStart, ymLabel, hm } from '@/lib/dates';
import { AutoText, Bar, Empty, Face, Icon, MOODC, MOODS, Ring } from '@/components/ui';
import { NAV_DAY } from '@/components/Shell';

function greeting() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }

export default function Hoje() {
  const { profile } = useApp();
  const [sel, setSel] = useState(today());
  const [cm, setCm] = useState(today().slice(0, 7));
  const from = addDays(`${cm}-01`, -7) < addDays(weekStart(sel), 0) ? addDays(`${cm}-01`, -7) : weekStart(sel);
  const toA = addDays(monthEnd(cm), 7), toB = addDays(weekStart(sel), 6);
  const D = useDayData(from, toA > toB ? toA : toB);
  const [sessions] = useRows('study_sessions', { eq: { day: sel }, order: 'created_at' });
  const studied = (sessions || []).reduce((a, s) => a + +s.minutes, 0);

  const pick = (k) => { setSel(k); setCm(k.slice(0, 7)); };
  const dd = D.day(sel);
  const ws = weekStart(sel);

  return (
    <div className="stack">
      <section className="hello">
        <p className="small" style={{ fontWeight: 700, position: 'relative', zIndex: 1 }}>{greeting()}{profile?.nickname || profile?.name ? `, ${profile.nickname || profile.name}` : ''}</p>
        <h1 style={{ position: 'relative', zIndex: 1 }}>{longDate(sel)}</h1>
        <div className="weekstrip">
          {Array.from({ length: 7 }, (_, i) => {
            const k = addDays(ws, i);
            return (
              <button key={k} className={k === sel ? 'on' : ''} onClick={() => pick(k)} aria-label={longDate(k)}>
                <span>{DOW[parse(k).getDay()]}</span>{+k.slice(8)}<Ring p={D.dayPct(k)} size={16} stroke={3} />
              </button>
            );
          })}
        </div>
      </section>

      <nav className="quick" aria-label="Atalhos">
        {NAV_DAY.map(([h, l, i]) => <Link key={h} href={h}><Icon name={i} size={24} />{l}</Link>)}
      </nav>

      <div className="grid2">
        <div className="stack">
          <section className="card">
            <div className="row between"><h2>Check-in</h2><span className="chip">{D.doneCount(sel)} de {D.habits.length}</span></div>
            {D.loading ? <p className="muted" style={{ marginTop: 12 }}>Carregando…</p> : D.habits.length === 0
              ? <Empty icon="leaf">Nenhum hábito ainda. <Link href="/habitos">Criar o primeiro</Link></Empty>
              : <div style={{ marginTop: 8 }}>{D.habits.map((h) => <HabitRow key={h.id} h={h} k={sel} D={D} />)}</div>}
          </section>

          <section className="card">
            <h2>Como você está?</h2>
            <div className="moods" style={{ marginTop: 12 }}>
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} aria-pressed={dd.mood === v} onClick={() => D.saveDay(sel, { mood: dd.mood === v ? null : v })}>
                  <Face v={v} size={44} on={dd.mood === v} />{MOODS[v]}
                </button>
              ))}
            </div>
            <div style={{ marginTop: 12 }}><AutoText key={sel} value={dd.note} placeholder="Uma frase sobre o dia" onSave={(note) => D.saveDay(sel, { note })} /></div>
          </section>

          <Todos sel={sel} D={D} />

          <section className="card soft row between">
            <div className="row"><Icon name="cap" /><div><b>{studied ? hm(studied) : 'Nada'}</b> <span className="muted">de estudo neste dia</span></div></div>
            <Link className="btn sm" href="/estudos">Cronômetro</Link>
          </section>
        </div>

        <section className="card">
          <div className="calh">
            <button className="icon-btn" onClick={() => setCm(addMonth(cm, -1))} aria-label="Mês anterior"><Icon name="left" /></button>
            <h2>{ymLabel(cm)}</h2>
            <button className="icon-btn" onClick={() => setCm(addMonth(cm, 1))} aria-label="Próximo mês"><Icon name="right" /></button>
          </div>
          <div className="dows">{DOW.map((d) => <span key={d}>{d}</span>)}</div>
          <div className="cal" style={{ marginTop: 6 }}>
            {Array.from({ length: parse(cm + '-01').getDay() }, (_, i) => <span key={'e' + i} />)}
            {Array.from({ length: daysInMonth(cm) }, (_, i) => {
              const k = `${cm}-${pad(i + 1)}`, m = D.day(k).mood, p = D.dayPct(k), open = D.todosOf(k).filter((t) => !t.done).length;
              return (
                <button key={k} className={`cd${m ? ' mood' : ''}${k === sel ? ' sel' : ''}${k === today() ? ' tod' : ''}`} style={m ? { '--mc': MOODC[m] } : undefined}
                  onClick={() => pick(k)} aria-label={`${longDate(k)}${m ? ', humor ' + MOODS[m] : ''}${open ? `, ${open} tarefas` : ''}`}>
                  {i + 1}{p > 0 && <span className="r"><Ring p={p} size={15} stroke={3} /></span>}{open > 0 && <i>{open}</i>}
                </button>
              );
            })}
          </div>
          <div className="legend">
            <span><Ring p={0.7} size={13} stroke={3} /> hábitos</span>
            <span><i className="sw" style={{ background: 'var(--lilac)' }} /> tarefas</span>
            {[1, 3, 5].map((v) => <span key={v}><i className="sw" style={{ background: MOODC[v] }} />{MOODS[v]}</span>)}
          </div>
          {sel !== today() && <button className="btn ghost full" onClick={() => pick(today())}>Voltar para hoje</button>}
        </section>
      </div>
    </div>
  );
}

function HabitRow({ h, k, D }) {
  const v = D.value(h, k);
  if (h.kind === 'check') {
    return (
      <div className="hab">
        <button className={'tick' + (v ? ' on' : '')} aria-pressed={!!v} aria-label={h.name} onClick={() => D.setValue(h, k, v ? 0 : 1)}>{v ? <Icon name="check" /> : null}</button>
        <div><b>{h.name}</b><div className="muted small">{v ? 'Feito!' : 'Ainda não'}</div></div><span />
      </div>
    );
  }
  const step = h.target >= 20 ? 5 : 1;
  return (
    <div className="hab">
      <Ring p={v / (h.target || 1)} size={46} stroke={5} />
      <div><b>{h.name}</b><div className="muted small">{v} de {h.target} {h.unit}</div><div style={{ marginTop: 6 }}><Bar p={v / (h.target || 1)} /></div></div>
      <div className="cnt">
        <button onClick={() => D.setValue(h, k, v - step)} aria-label={`Menos ${h.name}`}><Icon name="minus" size={18} /></button>
        <output>{v}</output>
        <button onClick={() => D.setValue(h, k, v + step)} aria-label={`Mais ${h.name}`}><Icon name="plus" size={18} /></button>
      </div>
    </div>
  );
}

function Todos({ sel, D }) {
  const [t, setT] = useState('');
  const list = D.todosOf(sel);
  const add = (e) => { e.preventDefault(); const title = t.trim(); if (!title) return; D.T.insert({ day: sel, title }); setT(''); };
  return (
    <section className="card">
      <h2>Para fazer</h2>
      <div style={{ marginTop: 8 }}>
        {list.length === 0 && <p className="muted small">Nada marcado para este dia.</p>}
        {list.map((x) => (
          <div key={x.id} className={'todo' + (x.done ? ' done' : '')}>
            <input type="checkbox" checked={x.done} onChange={() => D.T.update(x.id, { done: !x.done })} aria-label={`Concluir ${x.title}`} />
            <span>{x.title}</span>
            <button className="icon-btn" style={{ width: 36, minHeight: 36 }} onClick={() => D.T.remove(x.id)} aria-label="Remover tarefa"><Icon name="x" size={16} /></button>
          </div>
        ))}
      </div>
      <form className="row nowrap" style={{ marginTop: 10 }} onSubmit={add}>
        <input value={t} onChange={(e) => setT(e.target.value)} placeholder="Nova tarefa" aria-label="Nova tarefa" />
        <button className="btn" aria-label="Adicionar"><Icon name="plus" /></button>
      </form>
    </section>
  );
}
