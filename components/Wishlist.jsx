'use client';
import { useMemo, useState } from 'react';
import { useApp, useRows } from '@/lib/hooks';
import { shortDate, today } from '@/lib/dates';
import { areaMeta, PRIORITY } from '@/lib/constants';
import { Filter, match, TagList, TagPicker } from './Tags';
import { Bar, ConfirmButton, Empty, Icon, Img, Seg, Sheet, UploadButton } from '@/components/ui';

const money = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
export const AreaTag = ({ a }) => { const m = areaMeta(a); return <span className="area-tag" style={{ '--ac': m.color }}><i><Icon name={m.icon} size={12} /></i>{a || 'Geral'}</span>; };

const WKIND = [['ter', 'Ter', 'heart'], ['viver', 'Viver', 'sparkle'], ['conhecer', 'Conhecer', 'home'], ['aprender', 'Aprender', 'cap']];
const WSTATUS = [['quero', 'Quero'], ['guardando', 'Juntando'], ['conquistado', 'Conquistei']];

export function Wishlist() {
  const { profile } = useApp();
  const areas = profile?.areas || [];
  const [items, W] = useRows('wishlist', { order: 'created_at' });
  const [st, setSt] = useState('abertos');
  const [area, setArea] = useState('todas');
  const [kind, setKind] = useState('todos');
  const [lista, setLista] = useState('todas');
  const [f, setF] = useState({ q: '', tag: '' });
  const [edit, setEdit] = useState(null);
  const all = items || [];
  const lists = [...new Set(all.map((i) => i.list).filter(Boolean))].sort();
  const scope = all.filter((i) => lista === 'todas' || i.list === lista);
  const open = scope.filter((i) => i.status !== 'conquistado');
  const list = useMemo(() => all.filter((i) => match(f, i.tags, i.title, i.note, i.list) && (lista === 'todas' || i.list === lista) && (st === 'todos' || (st === 'abertos' ? i.status !== 'conquistado' : i.status === 'conquistado'))
    && (area === 'todas' || (i.area || 'Geral') === area) && (kind === 'todos' || i.kind === kind))
    .sort((a, b) => ({ alta: 0, media: 1, baixa: 2 }[a.priority] - { alta: 0, media: 1, baixa: 2 }[b.priority])), [all, st, area, kind, lista, f]);
  const totalPrice = open.reduce((a, i) => a + (+i.price || 0), 0), saved = open.reduce((a, i) => a + (+i.saved || 0), 0);
  const cur = edit === 'new' ? null : all.find((i) => i.id === edit);
  const usedAreas = [...new Set([...areas, ...all.map((i) => i.area || 'Geral')])];

  return (
    <>
      <section className="card">
        <div className="stat">
          <div><b>{open.length}</b>desejos</div>
          <div><b>{scope.length - open.length}</b>conquistados</div>
          {totalPrice > 0 && <div><b>{money(totalPrice)}</b>valor total</div>}
          {saved > 0 && <div><b>{money(saved)}</b>já guardado</div>}
        </div>
        {totalPrice > 0 && <div style={{ marginTop: 12 }}><Bar p={saved / totalPrice} /></div>}
        <button className="btn full" onClick={() => setEdit('new')}><Icon name="plus" size={18} /> Novo desejo</button>
      </section>
      <Seg value={st} onChange={setSt} options={[['abertos', 'Desejos'], ['conquistados', 'Conquistados'], ['todos', 'Todos']]} />
      <Filter f={f} onChange={setF} placeholder="Buscar desejo" />
      <div className="row">
        {lists.length > 0 && <select value={lista} onChange={(e) => setLista(e.target.value)} aria-label="Lista de compra" style={{ flex: '1 1 160px' }}><option value="todas">Todas as listas</option>{lists.map((l) => <option key={l}>{l}</option>)}</select>}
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
                <small className="muted">{i.list ? `${i.list} · ` : ''}{k[1]}{i.target_date ? ` · até ${shortDate(i.target_date)}` : ''}</small>
                <TagList value={i.tags} />
                {+i.price > 0 && <>
                  <span className="small"><b>{money(i.price)}</b>{+i.saved > 0 && i.status !== 'conquistado' ? <span className="muted"> · {money(i.saved)} guardado</span> : null}</span>
                  {i.status !== 'conquistado' && +i.saved > 0 && <div className="bar"><span style={{ width: Math.min(+i.saved / +i.price, 1) * 100 + '%', background: m.color }} /></div>}
                </>}
              </div>
            </button>
          );
        })}
      </div>
      <WishSheet open={!!edit} key={edit || 'none'} item={cur} areas={areas} lists={lists} onClose={() => setEdit(null)}
        onSave={(v) => { if (cur) W.update(cur.id, v); else W.insert(v); setEdit(null); }}
        onDelete={cur ? () => { W.remove(cur.id); setEdit(null); } : null} />
    </>
  );
}

function WishSheet({ open, item, areas, lists, onClose, onSave, onDelete }) {
  const i = item || {};
  const [f, setF] = useState({ title: i.title || '', area: i.area || areas[0] || 'Geral', kind: i.kind || 'ter', price: i.price ?? '', saved: i.saved ?? '', link: i.link || '', image_path: i.image_path || null, priority: i.priority || 'media', status: i.status || 'quero', target_date: i.target_date || '', note: i.note || '', list: i.list || '', tags: i.tags || [] });
  const set = (p) => setF({ ...f, ...p });
  const submit = (e) => {
    e.preventDefault(); if (!f.title.trim()) return;
    let link = f.link.trim(); if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    onSave({ title: f.title.trim(), area: f.area, kind: f.kind, price: f.price === '' ? null : +f.price, saved: +f.saved || 0, link: link || null, image_path: f.image_path, priority: f.priority, status: f.status, target_date: f.target_date || null, note: f.note.trim() || null, list: f.list.trim() || null, tags: f.tags, achieved_on: f.status === 'conquistado' ? (i.achieved_on || today()) : null });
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
        <label className="lbl" htmlFor="wli">Lista de compra</label>
        <input id="wli" list="wlists" value={f.list} onChange={(e) => set({ list: e.target.value })} placeholder="Ex.: Casa nova, Roupas, Maquiagem" /><datalist id="wlists">{lists.map((l) => <option key={l} value={l} />)}</datalist>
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
        <TagPicker value={f.tags} onChange={(tags) => set({ tags })} />
        <button className="btn full">{item ? 'Salvar' : 'Adicionar desejo'}</button>
        {onDelete && <div style={{ marginTop: 14 }}><ConfirmButton onConfirm={onDelete}>Apagar desejo</ConfirmButton></div>}
      </form>
    </Sheet>
  );
}
