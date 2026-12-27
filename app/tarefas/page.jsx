'use client';
import { useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { addDays, shortDate, today } from '@/lib/dates';
import { REPEAT, toggleTodo } from '@/lib/todos';
import { ReminderBox } from '@/components/Reminders';
import { Filter, match, TagList } from '@/components/Tags';
import TodoForm from '@/components/TodoForm';
import { Empty, Icon, PageHead, Seg } from '@/components/ui';

const rank = { alta: 0, media: 1, baixa: 2 };
export default function Tarefas() {
  const { profile, updateProfile } = useApp();
  const [rows, T] = useRows('todos', { order: 'created_at', asc: true });
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('hoje');
  const [list, setList] = useState('todas');
  const [show, setShow] = useState('abertas');
  const [f, setF] = useState({ q: '', tag: '' });
  const [edit, setEdit] = useState(null);
  const t = today(), all = rows || [], lists = [...new Set(all.map((x) => x.list).filter(Boolean))].sort();
  const vis = all.filter((x) => (list === 'todas' || x.list === list) && match(f, x.tags, x.title, x.note, x.list));
  const open = vis.filter((x) => !x.done && x.kind !== 'nota').sort((a, b) => (a.day || '9').localeCompare(b.day || '9') || (a.time || '99').localeCompare(b.time || '99') || (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1));
  const late = (x) => x.day && x.day < t;
  const groups = show === 'feitas' ? [['Concluídas', vis.filter((x) => x.done).sort((a, b) => (b.day || '').localeCompare(a.day || '')).slice(0, 100)]]
    : show === 'notas' ? [['Notas', vis.filter((x) => x.kind === 'nota').reverse()]]
      : [['Atrasadas', open.filter(late)], ['Hoje', open.filter((x) => x.day === t)], ['Próximas', open.filter((x) => x.day > t)], ['Sem data', open.filter((x) => !x.day)]];
  const add = (e) => { e.preventDefault(); if (!title.trim()) return; T.insert({ title: title.trim(), day: { hoje: t, amanha: addDays(t, 1), sem: null }[when], list: list === 'todas' ? null : list }); setTitle(''); };
  const cur = edit === 'new' ? {} : all.find((x) => x.id === edit);
  return (
    <div className="stack">
      <PageHead title="Tarefas" sub="Tarefas, compromissos e notas"><button className="btn" onClick={() => setEdit('new')}><Icon name="plus" size={18} /> Completo</button></PageHead>
      <form className="card" onSubmit={add}>
        <div className="row nowrap"><input id="nt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tarefa rápida" aria-label="Nova tarefa" /><button className="btn" aria-label="Adicionar tarefa"><Icon name="plus" /></button></div>
        <div style={{ marginTop: 10 }}><Seg value={when} onChange={setWhen} options={[['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['sem', 'Sem data']]} /></div>
      </form>
      <Seg value={show} onChange={setShow} options={[['abertas', 'A fazer'], ['feitas', 'Concluídas'], ['notas', 'Notas']]} />
      <Filter f={f} onChange={setF}>{lists.length > 0 && <select value={list} onChange={(e) => setList(e.target.value)} aria-label="Lista"><option value="todas">Todas as listas</option>{lists.map((l) => <option key={l}>{l}</option>)}</select>}</Filter>
      {rows && groups.every((g) => !g[1].length) && <Empty icon="check">{show === 'feitas' ? 'Nada concluído.' : show === 'notas' ? 'Nenhuma nota.' : 'Nada pendente.'}</Empty>}
      {groups.filter((g) => g[1].length).map(([g, xs]) => (
        <section key={g} className="card"><h3>{g}</h3>
          {xs.map((x) => (
            <div key={x.id} className={'todo' + (x.done ? ' done' : '')}>
              {x.kind !== 'nota' && <input type="checkbox" checked={x.done} onChange={() => toggleTodo(T, x)} aria-label={`Concluir ${x.title}`} />}
              <button className="todo-t" onClick={() => setEdit(x.id)}><span>{x.title}</span><small className="muted">{[x.day && g !== 'Hoje' ? shortDate(x.day) : null, x.time, x.kind === 'compromisso' ? 'compromisso' : null, x.moved && x.orig_day ? `remarcada de ${shortDate(x.orig_day)}` : null, x.repeat ? REPEAT.find((r) => r[0] === x.repeat)?.[1].toLowerCase() : null, x.list, x.priority === 'alta' ? 'prioridade alta' : null, x.note].filter(Boolean).join(' · ')}</small><TagList value={x.tags} /></button>
              {x.remind && !x.done && <Icon name="bell" size={16} style={{ color: 'var(--mute)' }} />}
            </div>
          ))}
        </section>
      ))}
      <label className="card row nowrap"><input id="am" type="checkbox" checked={profile?.auto_move !== false} onChange={(e) => updateProfile({ auto_move: e.target.checked })} /><span><b>Remarcar sozinho</b><br /><span className="muted small">Tarefas que não foram feitas passam para o dia seguinte. Compromissos ficam na data.</span></span></label>
      <ReminderBox kind="tarefas" />
      {edit && cur && <TodoForm key={edit} t={edit === 'new' ? { day: t } : cur} lists={lists} onClose={() => setEdit(null)} onSave={(v) => { if (edit === 'new') T.insert(v); else T.update(cur.id, v); setEdit(null); }} onDelete={edit === 'new' ? null : () => { T.remove(cur.id); setEdit(null); }} />}
    </div>
  );
}
