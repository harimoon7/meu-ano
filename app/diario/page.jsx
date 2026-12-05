'use client';
import { useMemo, useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { addDays, longDate, today } from '@/lib/dates';
import { AutoText, Face, Icon, MOODS, PageHead } from '@/components/ui';

const PROMPTS = [
  'O que fez meu coração ficar quentinho hoje?',
  'Uma coisa que eu faria diferente:',
  'Do que eu preciso agora?',
  'Uma pessoa por quem sou grata e por quê:',
  'O que me deixou orgulhosa hoje?',
  'Como quero me sentir amanhã?',
];

export default function Diario() {
  const { user } = useApp();
  const [sel, setSel] = useState(today());
  const [q, setQ] = useState('');
  const [days, D] = useRows('days', { order: 'day', asc: false });
  const dd = (days || []).find((d) => d.day === sel) || {};
  const save = (patch) => D.upsert({ user_id: user.id, day: sel, ...patch, updated_at: new Date().toISOString() }, 'user_id,day');
  const prompt = PROMPTS[Math.abs([...sel].reduce((a, c) => a + c.charCodeAt(0), 0)) % PROMPTS.length];

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (days || []).filter((d) => d.journal || d.gratitude || d.learned)
      .filter((d) => !k || [d.journal, d.gratitude, d.learned, d.note].join(' ').toLowerCase().includes(k));
  }, [days, q]);

  return (
    <div>
      <PageHead title="Diário" sub="Só você lê estas páginas" />
      <div className="grid2" style={{ gridTemplateColumns: undefined }}>
        <section className="card">
          <div className="calh">
            <button className="icon-btn" onClick={() => setSel(addDays(sel, -1))} aria-label="Dia anterior"><Icon name="left" /></button>
            <h2>{longDate(sel)}</h2>
            <button className="icon-btn" onClick={() => setSel(addDays(sel, 1))} aria-label="Próximo dia"><Icon name="right" /></button>
          </div>
          {dd.mood ? <p className="row muted small"><Face v={dd.mood} size={28} /> {MOODS[dd.mood]}{dd.note ? ` · ${dd.note}` : ''}</p> : null}
          <label className="lbl" htmlFor="jg">Sou grata por…</label>
          <AutoText key={'g' + sel} id="jg" rows={3} value={dd.gratitude} placeholder="Três coisas boas de hoje" onSave={(gratitude) => save({ gratitude })} />
          <label className="lbl" htmlFor="jt">Querido diário</label>
          <AutoText key={'j' + sel} id="jt" rows={12} value={dd.journal} placeholder={prompt} onSave={(journal) => save({ journal })} />
          <label className="lbl" htmlFor="jl">O que aprendi / levo para amanhã</label>
          <AutoText key={'l' + sel} id="jl" rows={3} value={dd.learned} onSave={(learned) => save({ learned })} />
          {sel !== today() && <button className="btn ghost full" onClick={() => setSel(today())}>Ir para hoje</button>}
        </section>
        <section className="card">
          <h3>Páginas anteriores</h3>
          <input style={{ marginTop: 10 }} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar no diário" aria-label="Buscar no diário" />
          {days && list.length === 0 && <p className="muted small" style={{ marginTop: 12 }}>{q ? 'Nada encontrado.' : 'Suas páginas aparecem aqui.'}</p>}
          {list.slice(0, 80).map((d) => (
            <button key={d.day} className="entry" onClick={() => { setSel(d.day); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <b>{longDate(d.day)} · {d.day.slice(0, 4)}</b>
              <span>{d.journal || d.gratitude || d.learned}</span>
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
