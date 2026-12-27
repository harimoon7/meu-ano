'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/lib/hooks';
import { contrast } from '@/lib/theme';
import { resolveWidget, WFONTS, WITEMS, WSCALES } from '@/lib/widget';
import { ConfirmButton, Icon, PageHead, Seg } from '@/components/ui';

const COLORS = [['bg1', 'Fundo, canto de cima'], ['bg2', 'Fundo, canto de baixo'], ['text', 'Letras'], ['accent', 'Destaque e barras']];
export default function Widget() {
  const { profile, updateProfile, toast } = useApp();
  if (!profile) return <p className="muted">Carregando…</p>;
  return <Editor profile={profile} updateProfile={updateProfile} toast={toast} />;
}
function Editor({ profile, updateProfile, toast }) {
  const [w, setW] = useState(() => resolveWidget(profile.widget, profile.style));
  const [size, setSize] = useState('medium');
  const [data, setData] = useState(null), [src, setSrc] = useState(''), [code, setCode] = useState(false);
  const t = useRef(), token = profile.widget_token || '';
  const c = resolveWidget(w, profile.style);
  useEffect(() => { fetch('/MeuAnoWidget.js').then((r) => r.text()).then(setSrc).catch(() => {}); }, []);
  useEffect(() => { fetch(`/api/widget?token=${token}&tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`).then((r) => r.json()).then(setData).catch(() => setData({ error: 'Não consegui carregar a prévia.' })); }, [token]);
  useEffect(() => () => clearTimeout(t.current), []);
  const set = (p) => { const n = { ...w, ...p }; setW(n); clearTimeout(t.current); t.current = setTimeout(() => updateProfile({ widget: n }), 500); };
  const items = c.items, toggle = (i) => { const n = items.includes(i) ? items.filter((x) => x !== i) : [...items, i]; if (n.length) set({ items: n }); };
  const move = (i, d) => { const n = [...items], j = n.indexOf(i), k = j + d; if (k < 0 || k >= n.length) return; [n[j], n[k]] = [n[k], n[j]]; set({ items: n }); };
  const full = src && typeof window !== 'undefined' ? src.replace('__URL__', `${window.location.origin}/api/widget?token=${token}`) : '';
  const copy = async () => { try { await navigator.clipboard.writeText(full); toast('Código copiado. Agora cole no Scriptable.'); } catch { setCode(true); toast('Não consegui copiar. Selecione o código abaixo.'); } };
  const regen = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); updateProfile({ widget_token: [...a].map((b) => b.toString(16).padStart(2, '0')).join('') }); toast('Código novo criado. Copie e cole de novo no Scriptable.'); };
  const low = Math.min(contrast(c.text, c.bg1), contrast(c.text, c.bg2)) < 4.5;
  return (
    <div className="stack">
      <PageHead title="Widget do iPhone" sub="Monte do seu jeito. O que você mudar aqui aparece no widget sozinho." />
      <section className="card wstage">
        <Seg value={size} onChange={setSize} options={[['small', 'Pequeno'], ['medium', 'Médio'], ['large', 'Grande']]} />
        {data?.error ? <p className="form-msg">{data.error}</p> : data && <Preview d={data} c={c} size={size} />}
        <p className="muted small">Prévia com os seus dados de hoje. No iPhone, as letras podem variar um pouco.</p>
      </section>
      <div className="grid2">
        <section className="card"><h3>O que mostrar</h3><p className="muted small">O pequeno mostra os 4 primeiros; o médio, 3 e a agenda; o grande, tudo.</p>
          {[...items, ...WITEMS.map((x) => x[0]).filter((x) => !items.includes(x))].map((i) => { const on = items.includes(i), l = WITEMS.find((x) => x[0] === i)[1]; return <div key={i} className="witem"><label><input type="checkbox" checked={on} onChange={() => toggle(i)} /> {l}</label>{on && <span><button className="icon-btn" disabled={items[0] === i} onClick={() => move(i, -1)} aria-label={`Subir ${l}`}><Icon name="left" size={16} style={{ transform: 'rotate(90deg)' }} /></button><button className="icon-btn" disabled={items[items.length - 1] === i} onClick={() => move(i, 1)} aria-label={`Descer ${l}`}><Icon name="right" size={16} style={{ transform: 'rotate(90deg)' }} /></button></span>}</div>; })}</section>
        <section className="card"><h3>Aparência</h3>
          <span className="lbl">Cores</span><Seg value={c.auto ? 'app' : 'minhas'} onChange={(v) => set(v === 'app' ? { auto: true } : { ...c, auto: false })} options={[['app', 'Iguais às do app'], ['minhas', 'Escolher']]} />
          {!c.auto && COLORS.map(([k, l]) => <div key={k} className="color-field"><input type="color" id={'w' + k} value={c[k]} onChange={(e) => set({ [k]: e.target.value })} /><label htmlFor={'w' + k}>{l}</label></div>)}
          {low && <p className="warn" style={{ marginTop: 10 }}>As letras estão com pouco contraste com o fundo.</p>}
          <span className="lbl">Letra</span><div className="chips">{WFONTS.map(([v, l, css]) => <button key={v} className={'chip' + (c.font === v ? ' pink' : '')} aria-pressed={c.font === v} style={{ fontFamily: css }} onClick={() => set({ font: v })}>{l}</button>)}</div>
          <span className="lbl">Tamanho da letra</span><Seg value={String(c.scale)} onChange={(v) => set({ scale: +v })} options={WSCALES.map(([v, l]) => [String(v), l])} /></section>
      </div>
      <section className="card"><h3>Colocar no iPhone</h3>
        <ol className="steps"><li>Instale o app gratuito <a href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noreferrer">Scriptable</a>.</li>
          <li>Copie o seu código. Ele já vem pronto, com o seu endereço.<div className="row" style={{ marginTop: 8 }}><button className="btn" disabled={!full} onClick={copy}>Copiar meu código</button><button className="link-btn" onClick={() => setCode(!code)}>{code ? 'Esconder código' : 'Ver código'}</button></div>{code && <textarea readOnly rows={6} value={full} aria-label="Código do widget" onFocus={(e) => e.target.select()} style={{ marginTop: 8, fontFamily: 'monospace' }} />}</li>
          <li>No Scriptable, toque em <b>+</b>, cole e dê o nome <b>Meu Ano</b>.</li><li>Na Tela de Início, segure um espaço vazio, toque em <b>Editar</b> e <b>Adicionar Widget</b>, escolha <b>Scriptable</b> e o tamanho.</li><li>Segure o widget, toque em <b>Editar Widget</b> e, em <b>Script</b>, escolha <b>Meu Ano</b>.</li></ol>
        <details><summary>Ter mais de um widget</summary><p style={{ marginTop: 8 }}>Em <b>Editar Widget</b>, escreva no campo <b>Parameter</b> um destes nomes e aquele widget mostra só esse assunto: {WITEMS.map(([k], i) => <span key={k}>{i ? ', ' : ''}<code>{k}</code></span>)}.</p></details>
        <p className="muted small" style={{ marginTop: 12 }}>O iPhone decide quando atualizar, em geral a cada 15 minutos ou mais. Tocar no widget abre o app no navegador.</p>
        <p className="muted small">O código dá acesso ao resumo do seu dia, então não compartilhe. <ConfirmButton onConfirm={regen}>Desligar e criar outro código</ConfirmButton></p></section>
    </div>
  );
}
function Preview({ d, c, size }) {
  const blocks = c.items.map((i) => d.all.find((b) => b.id === i)), f = (n) => ({ fontSize: n * c.scale }), agenda = blocks.find((b) => b.id === 'agenda'), rest = blocks.filter((b) => b !== agenda);
  const P = (b) => <div key={b.id} className="wp" style={f(12)}><p><b>{b.title}</b><span>{b.value}</span></p>{b.p !== null && <i><u style={{ width: b.p * 100 + '%', background: c.accent }} /></i>}</div>;
  const L = (b, n) => <div key={b.id} className="wl" style={f(12)}><b>{b.title}</b>{!b.lines.length && <span>{b.empty}</span>}{b.lines.slice(0, n).map((l, i) => <span key={i} style={{ opacity: l.done ? 0.6 : 1 }}>{l.done ? '✓' : '○'} {l.t}</span>)}{b.lines.length > n && <span>+ {b.lines.length - n}</span>}</div>;
  return (
    <div className={'wprev ' + size} style={{ background: `linear-gradient(135deg, ${c.bg1}, ${c.bg2})`, color: c.text, fontFamily: WFONTS.find((x) => x[0] === c.font)[2] }}>
      {size === 'small' ? blocks.slice(0, 4).map(P) : <><h4 style={{ ...f(15), color: c.accent }}>{d.title}</h4>
        {size === 'medium' ? <div className="wcols">{rest.length > 0 && <div>{rest.slice(0, 3).map(P)}</div>}{agenda && L(agenda, 4)}</div>
          : <>{rest.map(P)}<div className="wcols">{blocks.filter((b) => ['agenda', 'habitos'].includes(b.id)).map((b) => L(b, 5))}</div></>}</>}
    </div>
  );
}
