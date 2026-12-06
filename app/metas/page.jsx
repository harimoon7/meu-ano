'use client';
import { useMemo, useState } from 'react';
import { useApp, useLocal, useRows } from '@/lib/hooks';
import { avg, fmt, parse, shortDate, today } from '@/lib/dates';
import { areaMeta, PRIORITY } from '@/lib/constants';
import { goalPct } from '@/lib/goals';
import { AutoText, Bar, ConfirmButton, Empty, Icon, Img, PageHead, Seg, Sheet, UploadButton } from '@/components/ui';

const daysLeft = (d) => Math.round((parse(d) - parse(today())) / 864e5);
const money = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const AreaTag = ({ a }) => { const m = areaMeta(a); return <span className="area-tag" style={{ '--ac': m.color }}><i><Icon name={m.icon} size={12} /></i>{a || 'Geral'}</span>; };

export default function Metas() {
  const [tab, setTab] = useLocal('metas-tab', 'metas');
  return (
    <div className="stack">
      <PageHead title={tab === 'metas' ? 'Metas do ano' : 'Lista de desejos'} sub={tab === 'metas' ? 'Objetivos por área da vida, com etapas e progresso medido' : 'Coisas para ter, viver e conhecer, por área da vida'} />
      <Seg value={tab} onChange={setTab} options={[['metas', 'Metas'], ['desejos', 'Lista de desejos']]} />
      {tab === 'metas' ? <Goals /> : <Wishlist />}
    </div>
  );
}

/* ====================== METAS ====================== */
function Goals() {
  const { user, profile } = useApp();
  const areas = profile?.areas || [];
  const [year, setYear] = useState(new Date().getFullYear());
  const [goals, G] = useRows('goals', { eq: { year }, order: 'created_at', asc: true });
  const [notes, N] = useRows('year_notes', { eq: { year }, order: 'year' });
  const [area, setArea] = useState('todas');
  const [show, setShow] = useState('abertas');
  const [edit, setEdit] = useState(null);
  const note = (notes || [])[0] || {};
  const saveNote = (p) => N.upsert({ user_id: user.id, year, ...p }, 'user_id,year');
  const list = goals || [];
  const usedAreas = [...new Set([...areas, ...list.map((g) => g.area || 'Geral')])];
  const shown = list.filter((g) => (area === 'todas' || (g.area || 'Geral') === area) && (show === 'todas' || (show === 'abertas' ? !g.done : g.done)))
    .sort((a, b) => (a.done - b.done) || ({ alta: 0, media: 1, baixa: 2 }[a.priority] ?? 1) - ({ alta: 0, media: 1, baixa: 2 }[b.priority] ?? 1) || (a.due || '9') .localeCompare(b.due || '9'));
  const ap = avg(list.map((g) => goalPct(g) * 100));
  const late = list.filter((g) => !g.done && g.due && daysLeft(g.due) < 0).length;
  const cur = edit === 'new' ? null : list.find((g) => g.id === edit);

  return (
    <>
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
          <AutoText key={'f' + year} id="yf" rows={3} value={note.feel} placeholder="Escreva como se já tivesse acontecido…" onSave={(feel) => saveNote({ feel })} />
        </section>
        <section className="card">
          <div className="stat"><div><b>{list.length}</b>metas</div><div><b>{list.filter((g) => g.done).length}</b>concluídas</div><div><b>{ap == null ? '–' : Math.round(ap) + '%'}</b>progresso geral</div>{late > 0 && <div><b style={{ color: '#e0476e' }}>{late}</b>atrasadas</div>}</div>
          <div style={{ marginTop: 14 }}><Bar p={(ap || 0) / 100} /></div>
          <button className="btn full" onClick={() => setEdit('new')}><Icon name="plus" size={18} /> Nova meta</button>
        </section>
      </div>

      <section className="card">
        <h3>Por área da vida</h3>
        <div className="area-grid">
          {usedAreas.map((a) => {
            const gs = list.filter((g) => (g.area || 'Geral') === a), m = areaMeta(a), p = avg(gs.map((g) => goalPct(g)));
            return (
              <button key={a} className={'area-card' + (area === a ? ' on' : '')} style={{ '--ac': m.color }} onClick={() => setArea(area === a ? 'todas' : a)} aria-pressed={area === a}>
                <i><Icon name={m.icon} size={18} /></i>
                <b>{a}</b>
                <small>{gs.length ? `${gs.filter((g) => g.done).length}/${gs.length} · ${Math.round((p || 0) * 100)}%` : 'sem metas'}</small>
                <div className="bar"><span style={{ width: (p || 0) * 100 + '%', background: m.color }} /></div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="row between">
        <Seg value={show} onChange={setShow} options={[['abertas', 'Em andamento'], ['feitas', 'Concluídas'], ['todas', 'Todas']]} />
        {area !== 'todas' && <button className="chip" onClick={() => setArea('todas')}>{area} <Icon name="x" size={12} /></button>}
      </div>
      {goals && shown.length === 0 && <Empty icon="target">{list.length ? 'Nenhuma meta neste filtro.' : `Nenhuma meta para ${year} ainda. Comece por uma área que importa para você.`}</Empty>}
      <div className="grid-cards">
        {shown.map((g) => <GoalCard key={g.id} g={g} G={G} onEdit={() => setEdit(g.id)} />)}
      </div>
      <GoalSheet open={!!edit} key={edit || 'none'} goal={cur} areas={areas} defArea={area !== 'todas' ? area : areas[0]} onClose={() => setEdit(null)}
        onSave={(v) => { if (cur) G.update(cur.id, v); else G.insert({ ...v, year, progress: 0, done: false }); setEdit(null); }}
        onDelete={cur ? () => { G.remove(cur.id); setEdit(null); } : null} />
    </>
  );
}

function GoalCard({ g, G, onEdit }) {
  const { isPinned, togglePin } = useApp();
  const p = goalPct(g), steps = g.steps || [], m = areaMeta(g.area);
  const dl = g.due ? daysLeft(g.due) : null;
  const setSteps = (s) => G.update(g.id, { steps: s, done: !+g.target && s.length > 0 && s.every((x) => x.done) });
  return (
    <section className={'card goal' + (g.done ? ' done' : '')} style={{ '--ac': m.color }}>
      <div className="row between nowrap" style={{ alignItems: 'flex-start' }}>
        <AreaTag a={g.area} />
        <div className="row nowrap" style={{ gap: 4 }}>
          {g.priority === 'alta' && <span className="chip" style={{ background: '#ffe0e6', color: '#c0304f' }}>prioridade</span>}
          <button className="icon-btn sm" onClick={onEdit} aria-label="Editar meta"><Icon name="pen" size={16} /></button>
        </div>
      </div>
      <h3 style={{ marginTop: 10, textDecoration: g.done ? 'line-through' : 'none' }}>{g.title}</h3>
      {g.why && <p className="muted small" style={{ marginTop: 4 }}><b>Por quê:</b> {g.why}</p>}
      <div className="row nowrap" style={{ marginTop: 12, gap: 10 }}>
        <div className="bar" style={{ flex: 1 }}><span style={{ width: p * 100 + '%', background: m.color }} /></div>
        <b>{Math.round(p * 100)}%</b>
      </div>
      {+g.target > 0 && !g.done && (
        <div className="row between nowrap" style={{ marginTop: 10 }}>
          <span className="small"><b>{fmt(+g.current || 0, 0)}</b> de {fmt(+g.target, 0)} {g.unit || ''}</span>
          <div className="row nowrap" style={{ gap: 6 }}>
            <button className="icon-btn sm" onClick={() => G.update(g.id, { current: Math.max(0, (+g.current || 0) - 1) })} aria-label="Diminuir"><Icon name="minus" size={16} /></button>
            <button className="icon-btn sm plus" onClick={() => { const c = (+g.current || 0) + 1; G.update(g.id, { current: c, done: c >= +g.target }); }} aria-label="Aumentar"><Icon name="plus" size={16} /></button>
          </div>
        </div>
      )}
      {!+g.target && !steps.length && !g.done && (
        <input type="range" min="0" max="100" step="5" value={g.progress || 0} onChange={(e) => G.update(g.id, { progress: +e.target.value })} aria-label={`Progresso de ${g.title}`} style={{ marginTop: 6 }} />
      )}
      {steps.length > 0 && (
        <div className="steps">
          {steps.map((s, i) => (
            <label key={i} className={'step' + (s.done ? ' ok' : '')}>
              <input type="checkbox" checked={!!s.done} onChange={() => setSteps(steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))} />
              <span>{s.t}</span>
            </label>
          ))}
        </div>
      )}
      <div className="row between" style={{ marginTop: 12 }}>
        <div className="row" style={{ gap: 6 }}>
          {g.due && <span className={'chip' + (dl < 0 && !g.done ? ' late' : '')}>{g.done ? `até ${shortDate(g.due)}` : dl < 0 ? `atrasada ${-dl}d` : dl === 0 ? 'vence hoje' : `faltam ${dl} dias`}</span>}
          {g.reward && <span className="chip">🎁 {g.reward}</span>}
        </div>
        <div className="row nowrap" style={{ gap: 0 }}>
          <button className="link-btn" onClick={() => togglePin('goal', g.id)}>{isPinned('goal', g.id) ? 'Desafixar' : 'Fixar'}</button>
          <button className={'btn sm ' + (g.done ? 'ghost' : '')} onClick={() => G.update(g.id, { done: !g.done })}>{g.done ? 'Reabrir' : 'Concluir'}</button>
        </div>
      </div>
    </section>
  );
}

function GoalSheet({ open, goal, areas, defArea, onClose, onSave, onDelete }) {
  const g = goal || {};
  const [f, setF] = useState({
    title: g.title || '', area: g.area || defArea || 'Geral', priority: g.priority || 'media', due: g.due || '', why: g.why || '',
    target: g.target ?? '', current: g.current ?? '', unit: g.unit || '', reward: g.reward || '', steps: g.steps || [], mode: +g.target > 0 ? 'numero' : (g.steps || []).length ? 'etapas' : (goal ? 'manual' : 'etapas'),
  });
  const [ns, setNs] = useState('');
  const set = (p) => setF({ ...f, ...p });
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    onSave({
      title: f.title.trim(), area: f.area, priority: f.priority, due: f.due || null, why: f.why.trim() || null, reward: f.reward.trim() || null,
      target: f.mode === 'numero' ? +f.target || null : null, current: f.mode === 'numero' ? +f.current || 0 : null, unit: f.mode === 'numero' ? f.unit.trim() || null : null,
      steps: f.mode === 'etapas' ? f.steps : f.steps,
    });
  };
  const addStep = () => { const t = ns.trim(); if (!t) return; set({ steps: [...f.steps, { t, done: false }] }); setNs(''); };
  return (
    <Sheet open={open} onClose={onClose} title={goal ? 'Editar meta' : 'Nova meta'}>
      <form onSubmit={submit}>
        <label className="lbl" htmlFor="gt">Meta</label>
        <input id="gt" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Ler 24 livros, Juntar R$ 5.000, Correr 5 km" />
        <span className="lbl">Área da vida</span>
        <div className="chips">
          {[...new Set([...areas, f.area])].map((a) => { const m = areaMeta(a); return (
            <button type="button" key={a} className={'chip' + (f.area === a ? ' pink' : '')} aria-pressed={f.area === a} onClick={() => set({ area: a })}><span className="dot-ic" style={{ background: m.color }}><Icon name={m.icon} size={12} /></span>{a}</button>
          ); })}
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="gp">Prioridade</label><select id="gp" value={f.priority} onChange={(e) => set({ priority: e.target.value })}>{PRIORITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="gd">Prazo</label><input id="gd" type="date" value={f.due} onChange={(e) => set({ due: e.target.value })} /></div>
        </div>
        <span className="lbl">Como medir o progresso</span>
        <Seg value={f.mode} onChange={(mode) => set({ mode })} options={[['etapas', 'Etapas'], ['numero', 'Número'], ['manual', 'Porcentagem']]} />
        {f.mode === 'numero' && (
          <div className="row nowrap">
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="gc">Tenho</label><input id="gc" type="number" inputMode="decimal" value={f.current} onChange={(e) => set({ current: e.target.value })} placeholder="0" /></div>
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="gtt">Quero chegar a</label><input id="gtt" type="number" inputMode="decimal" value={f.target} onChange={(e) => set({ target: e.target.value })} placeholder="24" /></div>
            <div style={{ flex: 1 }}><label className="lbl" htmlFor="gu">Unidade</label><input id="gu" value={f.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="livros" /></div>
          </div>
        )}
        {f.mode === 'etapas' && (
          <div style={{ marginTop: 8 }}>
            {f.steps.map((s, i) => (
              <div key={i} className="row nowrap" style={{ marginTop: 6 }}>
                <input type="checkbox" checked={!!s.done} onChange={() => set({ steps: f.steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} aria-label="Etapa feita" />
                <input value={s.t} onChange={(e) => set({ steps: f.steps.map((x, j) => (j === i ? { ...x, t: e.target.value } : x)) })} aria-label="Etapa" />
                <button type="button" className="icon-btn sm" onClick={() => set({ steps: f.steps.filter((_, j) => j !== i) })} aria-label="Remover etapa"><Icon name="x" size={14} /></button>
              </div>
            ))}
            <div className="row nowrap" style={{ marginTop: 8 }}>
              <input value={ns} onChange={(e) => setNs(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } }} placeholder="Próxima etapa (ex.: pesquisar cursos)" aria-label="Nova etapa" />
              <button type="button" className="btn ghost" onClick={addStep}>Adicionar</button>
            </div>
          </div>
        )}
        {f.mode === 'manual' && <p className="muted small" style={{ marginTop: 8 }}>Você ajusta a porcentagem no cartão da meta.</p>}
        <label className="lbl" htmlFor="gw">Por que isso importa?</label>
        <textarea id="gw" rows={2} value={f.why} onChange={(e) => set({ why: e.target.value })} placeholder="O que muda na sua vida quando conseguir" />
        <label className="lbl" htmlFor="gr">Recompensa (opcional)</label>
        <input id="gr" value={f.reward} onChange={(e) => set({ reward: e.target.value })} placeholder="Ex.: um jantar especial" />
        <button className="btn full">{goal ? 'Salvar' : 'Criar meta'}</button>
        {onDelete && <div style={{ marginTop: 14 }}><ConfirmButton onConfirm={onDelete}>Apagar meta</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}

/* ====================== LISTA DE DESEJOS ====================== */
const WKIND = [['ter', 'Ter', 'heart'], ['viver', 'Viver', 'sparkle'], ['conhecer', 'Conhecer', 'home'], ['aprender', 'Aprender', 'cap']];
const WSTATUS = [['quero', 'Quero'], ['guardando', 'Juntando'], ['conquistado', 'Conquistei']];

function Wishlist() {
  const { profile } = useApp();
  const areas = profile?.areas || [];
  const [items, W] = useRows('wishlist', { order: 'created_at' });
  const [st, setSt] = useState('abertos');
  const [area, setArea] = useState('todas');
  const [kind, setKind] = useState('todos');
  const [edit, setEdit] = useState(null);
  const all = items || [];
  const open = all.filter((i) => i.status !== 'conquistado');
  const list = useMemo(() => all.filter((i) => (st === 'todos' || (st === 'abertos' ? i.status !== 'conquistado' : i.status === 'conquistado'))
    && (area === 'todas' || (i.area || 'Geral') === area) && (kind === 'todos' || i.kind === kind))
    .sort((a, b) => ({ alta: 0, media: 1, baixa: 2 }[a.priority] - { alta: 0, media: 1, baixa: 2 }[b.priority])), [all, st, area, kind]);
  const totalPrice = open.reduce((a, i) => a + (+i.price || 0), 0), saved = open.reduce((a, i) => a + (+i.saved || 0), 0);
  const cur = edit === 'new' ? null : all.find((i) => i.id === edit);
  const usedAreas = [...new Set([...areas, ...all.map((i) => i.area || 'Geral')])];

  return (
    <>
      <section className="card">
        <div className="stat">
          <div><b>{open.length}</b>desejos</div>
          <div><b>{all.length - open.length}</b>conquistados</div>
          {totalPrice > 0 && <div><b>{money(totalPrice)}</b>valor total</div>}
          {saved > 0 && <div><b>{money(saved)}</b>já guardado</div>}
        </div>
        {totalPrice > 0 && <div style={{ marginTop: 12 }}><Bar p={saved / totalPrice} /></div>}
        <button className="btn full" onClick={() => setEdit('new')}><Icon name="plus" size={18} /> Novo desejo</button>
      </section>
      <Seg value={st} onChange={setSt} options={[['abertos', 'Desejos'], ['conquistados', 'Conquistados'], ['todos', 'Todos']]} />
      <div className="row">
        <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Área" style={{ flex: '1 1 180px' }}><option value="todas">Todas as áreas</option>{usedAreas.map((a) => <option key={a}>{a}</option>)}</select>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo" style={{ flex: '1 1 140px' }}><option value="todos">Ter, viver, conhecer…</option>{WKIND.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      {items && list.length === 0 && <Empty icon="heart">{all.length ? 'Nada neste filtro.' : 'Coisas que você quer ter, lugares para conhecer, experiências para viver.'}</Empty>}
      <div className="wish-grid">
        {list.map((i) => {
          const m = areaMeta(i.area), k = WKIND.find((x) => x[0] === i.kind) || WKIND[0];
          return (
            <button key={i.id} className={'wish' + (i.status === 'conquistado' ? ' got' : '')} onClick={() => setEdit(i.id)} style={{ '--ac': m.color }}>
              <div className="wish-img">{i.image_path ? <Img path={i.image_path} alt="" /> : <span><Icon name={k[2]} size={30} /></span>}
                {i.status === 'conquistado' && <em><Icon name="check" size={14} /> Conquistei</em>}
                {i.priority === 'alta' && i.status !== 'conquistado' && <em className="hot">Prioridade</em>}</div>
              <div className="wish-body">
                <AreaTag a={i.area} />
                <b>{i.title}</b>
                <small className="muted">{k[1]}{i.target_date ? ` · até ${shortDate(i.target_date)}` : ''}</small>
                {+i.price > 0 && <>
                  <span className="small"><b>{money(i.price)}</b>{+i.saved > 0 && i.status !== 'conquistado' ? <span className="muted"> · {money(i.saved)} guardado</span> : null}</span>
                  {i.status !== 'conquistado' && +i.saved > 0 && <div className="bar"><span style={{ width: Math.min(+i.saved / +i.price, 1) * 100 + '%', background: m.color }} /></div>}
                </>}
              </div>
            </button>
          );
        })}
      </div>
      <WishSheet open={!!edit} key={edit || 'none'} item={cur} areas={areas} onClose={() => setEdit(null)}
        onSave={(v) => { if (cur) W.update(cur.id, v); else W.insert(v); setEdit(null); }}
        onDelete={cur ? () => { W.remove(cur.id); setEdit(null); } : null} />
    </>
  );
}

function WishSheet({ open, item, areas, onClose, onSave, onDelete }) {
  const i = item || {};
  const [f, setF] = useState({ title: i.title || '', area: i.area || areas[0] || 'Geral', kind: i.kind || 'ter', price: i.price ?? '', saved: i.saved ?? '', link: i.link || '', image_path: i.image_path || null, priority: i.priority || 'media', status: i.status || 'quero', target_date: i.target_date || '', note: i.note || '' });
  const set = (p) => setF({ ...f, ...p });
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    let link = f.link.trim(); if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    onSave({ title: f.title.trim(), area: f.area, kind: f.kind, price: f.price === '' ? null : +f.price, saved: +f.saved || 0, link: link || null, image_path: f.image_path, priority: f.priority, status: f.status, target_date: f.target_date || null, note: f.note.trim() || null, achieved_on: f.status === 'conquistado' ? (i.achieved_on || today()) : null });
  };
  return (
    <Sheet open={open} onClose={onClose} title={item ? 'Desejo' : 'Novo desejo'}>
      <form onSubmit={submit}>
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <div className="wish-img" style={{ width: 96, flex: 'none', borderRadius: 16 }}>{f.image_path ? <Img path={f.image_path} alt="" /> : <span><Icon name="image" size={26} /></span>}</div>
          <div style={{ flex: 1 }}>
            <label className="lbl" htmlFor="wt" style={{ marginTop: 0 }}>O que você deseja?</label>
            <input id="wt" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Viagem ao Japão, Kindle, Curso de inglês" />
            <div style={{ marginTop: 8 }}><UploadButton folder="desejos" className="btn ghost sm" onDone={(p) => set({ image_path: p })}><Icon name="camera" size={16} /> Foto</UploadButton></div>
          </div>
        </div>
        <span className="lbl">Tipo</span>
        <Seg value={f.kind} onChange={(kind) => set({ kind })} options={WKIND.map(([v, l]) => [v, l])} />
        <span className="lbl">Área da vida</span>
        <div className="chips">
          {[...new Set([...areas, f.area])].map((a) => { const m = areaMeta(a); return (
            <button type="button" key={a} className={'chip' + (f.area === a ? ' pink' : '')} aria-pressed={f.area === a} onClick={() => set({ area: a })}><span className="dot-ic" style={{ background: m.color }}><Icon name={m.icon} size={12} /></span>{a}</button>
          ); })}
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="wp">Quanto custa (R$)</label><input id="wp" type="number" min="0" step="0.01" inputMode="decimal" value={f.price} onChange={(e) => set({ price: e.target.value })} /></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="ws">Já guardei (R$)</label><input id="ws" type="number" min="0" step="0.01" inputMode="decimal" value={f.saved} onChange={(e) => set({ saved: e.target.value })} /></div>
        </div>
        <div className="row nowrap">
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="wpr">Prioridade</label><select id="wpr" value={f.priority} onChange={(e) => set({ priority: e.target.value })}>{PRIORITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div style={{ flex: 1 }}><label className="lbl" htmlFor="wd">Quando</label><input id="wd" type="date" value={f.target_date} onChange={(e) => set({ target_date: e.target.value })} /></div>
        </div>
        <span className="lbl">Situação</span>
        <Seg value={f.status} onChange={(status) => set({ status })} options={WSTATUS} />
        <label className="lbl" htmlFor="wl">Link (opcional)</label>
        <input id="wl" type="url" inputMode="url" value={f.link} onChange={(e) => set({ link: e.target.value })} placeholder="loja, roteiro, inspiração" />
        {item?.link && <a className="link-btn" href={item.link} target="_blank" rel="noopener noreferrer" style={{ paddingLeft: 0 }}>Abrir link</a>}
        <label className="lbl" htmlFor="wn">Notas</label>
        <textarea id="wn" rows={3} value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="Cor, tamanho, por que você quer, plano para conseguir…" />
        <button className="btn full">{item ? 'Salvar' : 'Adicionar desejo'}</button>
        {onDelete && <div style={{ marginTop: 14 }}><ConfirmButton onConfirm={onDelete}>Apagar desejo</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}
