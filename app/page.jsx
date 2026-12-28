'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApp, useRows } from '@/lib/hooks';
import { useDayData } from '@/lib/dayData';
import { addDays, addMonth, daysInMonth, DOW, longDate, monthEnd, pad, parse, today, weekStart, ymLabel, hm } from '@/lib/dates';
import { AutoText, Bar, Empty, Face, Icon, MOODC, MOODS, Ring } from '@/components/ui';
import { NAV_DAY } from '@/components/Shell';
import { areaMeta } from '@/lib/constants';
import { toggleTodo } from '@/lib/todos';
import { invite, MOMENT } from '@/lib/retro';
import { actOf, foodOf, HAIR, hairSchedule, isGymHabit, isWaterHabit, liters, syncHabit, useWater } from '@/lib/health';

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
  const inv = invite(today()), kept = (dd.tags || []).includes(MOMENT);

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

      {inv && <Link href={`/retrospectiva?p=${inv}`} className="card soft rinv"><Icon name="sparkle" /><span><b>Sua retrospectiva de {inv.length === 4 ? inv : ymLabel(inv).split(' ')[0]}</b><small>Veja como foi, área por área</small></span><Icon name="right" size={18} /></Link>}

      <nav className="quick" aria-label="Atalhos">
        {NAV_DAY.map(([h, l, i]) => <Link key={h} href={h}><Icon name={i} size={24} />{l}</Link>)}
      </nav>

      <div className="hoje2">
        <div className="stack">
          <CarePlan sel={sel} />
          <section className="card">
            <div className="row between"><h2>Check-in</h2><span className="chip">{D.doneCount(sel)} de {D.habits.length}</span></div>
            {D.loading ? <p className="muted" style={{ marginTop: 12 }}>Carregando…</p> : D.habits.length === 0
              ? <Empty icon="leaf">Nenhum hábito ainda. <Link href="/habitos">Criar o primeiro</Link></Empty>
              : <div style={{ marginTop: 8 }}>{D.habits.map((h) => (isWaterHabit(h) && h.kind === 'count' ? <WaterRow key={h.id + sel} h={h} k={sel} D={D} /> : <HabitRow key={h.id} h={h} k={sel} D={D} />))}</div>}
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
            {sel <= today() && !D.loading && <button className={'btn ghost full keep' + (kept ? ' on' : '')} aria-pressed={kept} onClick={() => D.saveDay(sel, { tags: kept ? dd.tags.filter((x) => x !== MOMENT) : [...(dd.tags || []), MOMENT] })}><Icon name="star" size={18} fill={kept} /> {kept ? 'Guardado para a retrospectiva' : 'Guardar este dia'}</button>}
          </section>

          <Todos sel={sel} D={D} />

          <section className="card soft row between">
            <div className="row"><Icon name="cap" /><div><b>{studied ? hm(studied) : 'Nada'}</b> <span className="muted">de estudo neste dia</span></div></div>
            <Link className="btn sm" href="/estudos">Cronômetro</Link>
          </section>
        </div>

        <CalendarCard cm={cm} setCm={setCm} sel={sel} pick={pick} D={D} />
      </div>
    </div>
  );
}

/** Cuidado com o cabelo do dia e metas de atividade da semana. */
function CarePlan({ sel }) {
  const { user, profile } = useApp();
  const ws = weekStart(sel);
  const [goals] = useRows('activity_goals', { order: 'created_at', asc: true });
  const [acts, A] = useRows('activities', { gte: { day: ws }, lte: { day: addDays(ws, 6) }, order: 'day' });
  const [hair] = useRows('hair_logs', { order: 'day' });
  if (!goals || !acts || !hair) return null;
  const log = hair.find((h) => h.day === sel), plan = hairSchedule(profile?.hair_plan, hair, today()), kind = log?.kind || plan.next[sel];
  if (!goals.length && !kind) return null;
  const did = async (k) => { if (await A.insert({ day: sel, kind: k })) if (k === 'academia') syncHabit(user.id, sel, isGymHabit, () => 1); };
  return (
    <section className="card"><h2>Cuidados e atividades</h2><div className="day-sum">
      {kind && HAIR[kind] && <Link href="/cabelo" className="sum-item care"><span className="bub" style={{ background: HAIR[kind][1] }}><Icon name={log ? 'check' : 'hair'} size={18} /></span><div><b>{HAIR[kind][0]}</b><small>{log ? 'Cuidado feito' : plan.moved?.to === sel ? 'Remarcado do último dia de cuidado' : profile?.hair_plan?.products?.[kind] || 'Cronograma capilar'}</small></div><Icon name="right" size={18} /></Link>}
      {goals.map((g) => { const [, l, icon] = actOf(g.kind), n = acts.filter((a) => a.kind === g.kind).length, ok = n >= g.per_week, today_ = acts.some((a) => a.kind === g.kind && a.day === sel);
        return <div key={g.id} className="sum-item care"><span className="bub" style={{ background: '#ff7a8a' }}><Icon name={ok ? 'check' : icon} size={18} /></span><div><b>{l}</b><small>{n} de {g.per_week} na semana{ok ? ' · meta cumprida' : ''}</small></div>{sel <= today() && !today_ ? <button className="btn sm" onClick={() => did(g.kind)}>Fiz</button> : <span className="small muted">{today_ ? 'feito' : ''}</span>}</div>; })}
    </div></section>
  );
}

function WaterRow({ h, k, D }) {
  const W = useWater(k, (calc) => D.setValue(h, k, calc(h)));
  if (W.ready && !W.rows.length && D.value(h, k) > 0) return <HabitRow h={h} k={k} D={D} />; // dias antigos, contados em copos
  return (
    <div className="hab">
      <Ring p={W.total / W.goal} size={46} stroke={5} />
      <div><Link href="/agua"><b>{h.name}</b></Link><div className="muted small">{liters(W.total)} de {liters(W.goal)}</div><div style={{ marginTop: 6 }}><Bar p={W.total / W.goal} /></div></div>
      <div className="cnt">
        <button onClick={W.undo} disabled={!W.rows.length} aria-label="Desfazer último copo"><Icon name="minus" size={18} /></button>
        <button className="wplus" onClick={() => W.add(250)} disabled={!W.ready} aria-label="Mais 250 ml de água">+250 ml</button>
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
  const list = D.todosOf(sel).filter((x) => x.kind !== 'nota');
  const add = (e) => { e.preventDefault(); const title = t.trim(); if (!title) return; D.T.insert({ day: sel, title }); setT(''); };
  return (
    <section className="card">
      <h2>Para fazer</h2>
      <div style={{ marginTop: 8 }}>
        {list.length === 0 && <p className="muted small">Nada marcado para este dia.</p>}
        {list.map((x) => (
          <div key={x.id} className={'todo' + (x.done ? ' done' : '')}>
            <input type="checkbox" checked={x.done} onChange={() => toggleTodo(D.T, x)} aria-label={`Concluir ${x.title}`} />
            <span>{x.time ? <b>{x.time} </b> : null}{x.title}{x.moved && x.orig_day ? <small className="muted"> · remarcada</small> : null}</span>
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

/* ---------- calendário com resumo do que foi registrado ---------- */
const KIND = {
  humor: { icon: 'smile', label: 'Humor' },
  diario: { icon: 'pen', color: '#b48cf2', label: 'Diário' },
  tarefas: { icon: 'check', color: '#8a94a6', label: 'Tarefas' },
  estudo: { icon: 'cap', color: '#6c7ae0', label: 'Estudos' },
  leitura: { icon: 'book', color: '#e07a9a', label: 'Leitura' },
  tela: { icon: 'film', color: '#ff8f5c', label: 'Filmes e séries' },
  treino: { icon: 'run', color: '#ff7a8a', label: 'Atividades' },
  cabelo: { icon: 'hair', color: '#4fb0e8', label: 'Cabelo' },
};

function useMonthExtras(from, to) {
  const [ss] = useRows('study_sessions', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [rl] = useRows('reading_logs', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [ep] = useRows('watch_logs', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [ac] = useRows('activities', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [fd] = useRows('food_logs', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [hr] = useRows('hair_logs', { gte: { day: from }, lte: { day: to }, order: 'day', asc: true });
  const [subjects] = useRows('subjects', { select: 'id,name,color', order: 'name', asc: true });
  const [books] = useRows('books', { select: 'id,title', order: 'title', asc: true });
  const [media] = useRows('media', { select: 'id,title', order: 'title', asc: true });
  const by = (rows, col) => { const m = {}; (rows || []).forEach((r) => { (m[r[col]] ||= []).push(r); }); return m; };
  const idx = (rows) => Object.fromEntries((rows || []).map((r) => [r.id, r]));
  return { study: by(ss, 'day'), read: by(rl, 'day'), eps: by(ep, 'day'), acts: by(ac, 'day'), hair: by(hr, 'day'), food: by(fd, 'day'), subj: idx(subjects), book: idx(books), med: idx(media) };
}

/** Lista do que aconteceu num dia, cada item com ícone e cor da área. */
function itemsOf(k, D, X, locked) {
  const out = [];
  D.habits.forEach((h) => {
    if (D.hv(h, k) < 1) return;
    const m = areaMeta(h.area);
    out.push({ key: 'h' + h.id, icon: m.icon, color: m.color, group: h.area || 'Hábitos', title: h.name, sub: h.kind === 'count' ? `${D.value(h, k)} ${h.unit || ''} · ${h.area || 'hábito'}` : (h.area || 'Hábito feito') });
  });
  const d = D.day(k);
  if (d.mood) out.push({ key: 'm', icon: 'smile', color: MOODC[d.mood], group: 'humor', title: `Humor: ${MOODS[d.mood]}`, sub: d.note || 'Sem frase do dia' });
  if (d.journal || d.gratitude || d.learned) out.push({ key: 'j', icon: 'pen', color: KIND.diario.color, group: 'diario', title: 'Escreveu no diário', sub: locked ? 'Protegido com senha' : (d.journal || d.gratitude || d.learned).slice(0, 90) });
  const td = D.todosOf(k);
  if (td.length) out.push({ key: 't', icon: 'check', color: KIND.tarefas.color, group: 'tarefas', title: `${td.filter((t) => t.done).length} de ${td.length} tarefas`, sub: td.map((t) => t.title).join(', ').slice(0, 90) });
  const st = X.study[k] || [];
  if (st.length) {
    const min = st.reduce((a, s) => a + +s.minutes, 0);
    const names = [...new Set(st.map((s) => X.subj[s.subject_id]?.name).filter(Boolean))];
    out.push({ key: 's', icon: 'cap', color: KIND.estudo.color, group: 'estudo', title: `Estudou ${hm(min)}`, sub: names.join(', ') || 'Estudo livre' });
  }
  const rd = X.read[k] || [];
  if (rd.length) {
    const pages = rd.reduce((a, r) => a + +r.pages, 0);
    const names = [...new Set(rd.map((r) => X.book[r.book_id]?.title).filter(Boolean))];
    out.push({ key: 'r', icon: 'book', color: KIND.leitura.color, group: 'leitura', title: `Leu ${pages} páginas`, sub: names.join(', ') });
  }
  const ep = X.eps[k] || [];
  if (ep.length) {
    const names = [...new Set(ep.map((e) => X.med[e.media_id]?.title).filter(Boolean))];
    const n = ep.reduce((a, e) => a + e.episodes, 0), min = ep.reduce((a, e) => a + e.minutes, 0);
    if (n > 0) out.push({ key: 'e', icon: 'film', color: KIND.tela.color, group: 'tela', title: `Assistiu ${hm(min)}`, sub: `${n} ${n === 1 ? 'episódio/filme' : 'episódios/filmes'} · ${names.join(', ')}` });
  }
  (X.acts[k] || []).forEach((a) => { const [, l, icon] = actOf(a.kind); out.push({ key: 'a' + a.id, icon, color: KIND.treino.color, group: 'treino', title: l, sub: [a.minutes ? hm(a.minutes) : null, a.distance_km ? `${(+a.distance_km).toLocaleString('pt-BR')} km` : null].filter(Boolean).join(' · ') }); });
  (X.food[k] || []).forEach((r) => out.push({ key: 'f' + r.id, icon: 'food', color: '#ff8f5c', group: 'comida', title: r.title || foodOf(r.kind)[1], sub: (r.reasons || []).join(', ') }));
  (X.hair[k] || []).forEach((r) => out.push({ key: 'hr', icon: 'hair', color: HAIR[r.kind]?.[1] || KIND.cabelo.color, group: 'cabelo', title: HAIR[r.kind]?.[0] || 'Cabelo', sub: r.products || 'Cronograma capilar' }));
  return out;
}

function CalendarCard({ cm, setCm, sel, pick, D }) {
  const { profile } = useApp();
  const locked = !!profile?.diary_lock;
  const from = `${cm}-01`, to = monthEnd(cm);
  const X = useMonthExtras(from < sel ? from : sel, to > sel ? to : sel);
  const first = (parse(from).getDay() + 6) % 7; // semana começa na segunda
  const dows = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const selItems = itemsOf(sel, D, X, locked);
  const usedAreas = [...new Set(D.habits.map((h) => h.area).filter(Boolean))];

  return (
    <div className="stack cal-col">
      <section className="card">
        <div className="calh">
          <button className="icon-btn" onClick={() => setCm(addMonth(cm, -1))} aria-label="Mês anterior"><Icon name="left" /></button>
          <h2>{ymLabel(cm)}</h2>
          <button className="icon-btn" onClick={() => setCm(addMonth(cm, 1))} aria-label="Próximo mês"><Icon name="right" /></button>
        </div>
        <div className="dows">{dows.map((d) => <span key={d}>{d}</span>)}</div>
        <div className="cal2">
          {Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}
          {Array.from({ length: daysInMonth(cm) }, (_, i) => {
            const k = `${cm}-${pad(i + 1)}`, m = D.day(k).mood, items = itemsOf(k, D, X, locked);
            const icons = [], seen = new Set();
            items.forEach((it) => { const g = it.group; if (!seen.has(g)) { seen.add(g); icons.push(it); } });
            const text = D.day(k).note || items.filter((it) => it.group !== 'humor').map((it) => it.title).join(' · ');
            return (
              <button key={k} className={`cd2${m ? ' mood' : ''}${k === sel ? ' sel' : ''}${k === today() ? ' tod' : ''}`} style={m ? { '--mc': MOODC[m] } : undefined}
                onClick={() => pick(k)} aria-label={`${longDate(k)}: ${items.length ? items.map((it) => it.title).join(', ') : 'nada registrado'}`}>
                <span className="n"><b>{i + 1}</b>{m ? <Face v={m} size={16} /> : null}</span>
                {icons.length > 0 && <span className="ic">{icons.slice(0, 6).map((it) => <i key={it.group} style={{ background: it.color }}><Icon name={it.icon} /></i>)}</span>}
                {text && <span className="tx">{text}</span>}
              </button>
            );
          })}
        </div>
        <div className="area-legend">
          {usedAreas.map((a) => <span key={a}><i style={{ background: areaMeta(a).color }}><Icon name={areaMeta(a).icon} /></i>{a}</span>)}
          {['diario', 'estudo', 'leitura', 'tela', 'treino', 'cabelo'].map((g) => <span key={g}><i style={{ background: KIND[g].color }}><Icon name={KIND[g].icon} /></i>{KIND[g].label}</span>)}
        </div>
        {sel !== today() && <button className="btn ghost full" style={{ marginTop: 12 }} onClick={() => pick(today())}>Voltar para hoje</button>}
      </section>

      <section className="card">
        <div className="row between"><h2>Resumo do dia</h2><span className="chip">{selItems.length} {selItems.length === 1 ? 'registro' : 'registros'}</span></div>
        <p className="muted small" style={{ marginTop: 2, textTransform: 'capitalize' }}>{longDate(sel)}</p>
        {selItems.length === 0
          ? <Empty icon="sparkle">Nada registrado neste dia ainda.</Empty>
          : <div className="day-sum">{selItems.map((it, i) => (
            <div key={it.key} className="sum-item" style={{ animationDelay: i * 40 + 'ms' }}>
              <span className="bub" style={{ background: it.color }}><Icon name={it.icon} size={18} /></span>
              <div style={{ minWidth: 0 }}><b>{it.title}</b>{it.sub && <small className="clip">{it.sub}</small>}</div>
            </div>
          ))}</div>}
      </section>
    </div>
  );
}
