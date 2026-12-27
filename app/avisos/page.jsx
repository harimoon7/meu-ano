'use client';
import { useState } from 'react';
import { useRows } from '@/lib/hooks';
import { ReminderForm, ReminderRow, RK, usePush } from '@/components/Reminders';
import { Empty, Icon, PageHead } from '@/components/ui';

export default function Avisos() {
  const P = usePush();
  const [rows, R] = useRows('reminders', { order: 'created_at', asc: true });
  const [edit, setEdit] = useState(null);
  const cur = edit?.id ? rows.find((x) => x.id === edit.id) : null;
  const msg = {
    carregando: 'Verificando…', ligado: 'Este aparelho recebe os avisos, mesmo com o app fechado.', desligado: 'Este aparelho ainda não recebe avisos.',
    instalar: 'No iPhone, os avisos só funcionam com o app na Tela de Início (iOS 16.4 ou mais novo). No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o Meu Ano pelo ícone.',
    incompativel: 'Este navegador não recebe avisos. Use o Chrome, o Edge ou o Safari atualizado.', bloqueado: 'Os avisos estão bloqueados. Libere as notificações do Meu Ano nos ajustes do aparelho e volte aqui.',
  }[P.st];
  return (
    <div className="stack">
      <PageHead title="Avisos" sub="Tudo o que o app lembra você de fazer" />
      <section className="card row between"><div className="row nowrap" style={{ flex: '1 1 260px' }}><Icon name="bell" size={28} style={{ flex: 'none', color: 'var(--pink-d)' }} /><p>{msg}</p></div>
        {P.st === 'desligado' && <button className="btn" disabled={P.busy} onClick={P.on}>{P.busy ? 'Ativando…' : 'Ativar neste aparelho'}</button>}
        {P.st === 'ligado' && <div className="row"><button className="btn ghost" disabled={P.busy} onClick={P.test}>Enviar um teste</button><button className="link-btn" disabled={P.busy} onClick={P.off}>Desativar</button></div>}</section>
      <section className="card"><h3>Programados</h3>{rows?.length === 0 && <Empty icon="bell">Escolha abaixo o que você quer lembrar.</Empty>}{(rows || []).map((r) => <ReminderRow key={r.id} r={r} R={R} onEdit={() => setEdit({ id: r.id })} />)}</section>
      <section className="card"><h3>Adicionar aviso</h3><div className="rk">{Object.entries(RK).map(([k, [l, i, , h]]) => <button key={k} onClick={() => setEdit({ kind: k })}><Icon name={i} size={20} /><span><b>{k === 'outro' ? 'Outro lembrete' : l}</b><small className="muted">{h}</small></span></button>)}</div>
        <p className="muted small" style={{ marginTop: 12 }}>Tarefas e compromissos com hora têm aviso próprio: marque “Avisar” ao criar.</p></section>
      {edit && (cur || edit.kind) && <ReminderForm key={edit.id || edit.kind} r={cur || { title: RK[edit.kind][0], ...RK[edit.kind][2] }} onClose={() => setEdit(null)} onSave={(v) => { if (cur) R.update(cur.id, v); else R.insert({ kind: edit.kind, ...v }); setEdit(null); }} onDelete={cur ? () => { R.remove(cur.id); setEdit(null); } : null} />}
    </div>
  );
}
