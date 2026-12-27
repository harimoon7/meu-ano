'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/lib/hooks';
import { applyStyle, contrast, FONTS, fontCss, isHex, SIZES, PRESETS, resolveStyle, STYLES } from '@/lib/theme';
import Link from 'next/link';
import { Seg, Bar, Face, Icon, PageHead, Ring } from '@/components/ui';

const FIELDS = [
  ['primary', 'Cor principal', 'botões, destaques e ícones'],
  ['secondary', 'Cor de apoio', 'detalhes e gradientes'],
  ['bg', 'Fundo', 'atrás de tudo'],
  ['card', 'Cartões', 'caixas e menus'],
  ['text', 'Texto', 'letras'],
];

export default function Personalizar() {
  const { profile, updateProfile, toast } = useApp();
  const [st, setSt] = useState(() => resolveStyle(profile?.style));
  const [hexIn, setHexIn] = useState({});
  const saved = useRef(JSON.stringify(resolveStyle(profile?.style)));
  const t = useRef();

  useEffect(() => { applyStyle(st); }, [st]);
  // salva sozinho um instante depois da última mudança
  useEffect(() => {
    const json = JSON.stringify(st);
    if (json === saved.current) return;
    clearTimeout(t.current);
    t.current = setTimeout(() => { saved.current = json; updateProfile({ style: st }); }, 700);
    return () => clearTimeout(t.current);
  }, [st, updateProfile]);

  const set = (p) => setSt((o) => ({ ...o, ...p, id: p.id || 'custom' }));
  const lowText = contrast(st.text, st.bg) < 4.5 || contrast(st.text, st.card) < 4.5;

  return (
    <div className="stack">
      <PageHead title="Cores, letras e estilo" sub="Deixe o app do seu jeito. Tudo é salvo sozinho." >
        <button className="btn ghost" onClick={() => { setSt(resolveStyle(null)); toast('Voltei para o visual original'); }}>Restaurar padrão</button>
      </PageHead>

      <section className="card">
        <h2>Paletas prontas</h2>
        <div className="preset-grid" style={{ marginTop: 12 }}>
          {PRESETS.map((p) => (
            <button key={p.id} className={'preset' + (st.id === p.id ? ' on' : '')} style={{ background: p.card, color: p.text }} onClick={() => setSt({ ...st, ...p })}>
              <span className="sw5">{[p.primary, p.secondary, p.bg, p.text].map((c, i) => <span key={i} style={{ background: c }} />)}</span>
              {p.name}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Letras</h2>
        {[['title', 'Fonte dos títulos'], ['body', 'Fonte dos textos']].map(([k, l]) => <div key={k}><span className="lbl">{l}</span><div className="fontgrid">
          {k === 'title' && <button className={st.title ? '' : 'on'} aria-pressed={!st.title} onClick={() => setSt({ ...st, title: null })}><b>Aa</b>Do estilo</button>}
          {FONTS.map(([id, n]) => <button key={id} className={st[k] === id ? 'on' : ''} aria-pressed={st[k] === id} style={{ fontFamily: fontCss(id) }} onClick={() => setSt({ ...st, [k]: id })}><b>Aa</b>{n}</button>)}</div></div>)}
        <span className="lbl">Tamanho da letra</span><Seg value={String(st.size)} onChange={(v) => setSt({ ...st, size: +v })} options={SIZES.map(([v, l]) => [String(v), l])} />
        <p style={{ marginTop: 12 }}>Assim ficam os seus textos: bebi 1,2 L de água e li 30 páginas.</p>
      </section>
      <Link href="/widget" className="card soft row between nowrap" style={{ textDecoration: 'none' }}><span><b>Widget do iPhone</b><br /><span className="muted small">Cores, letra e conteúdo do widget são escolhidos à parte.</span></span><Icon name="right" size={20} /></Link>

      <div className="grid2">
        <section className="card">
          <h2>Suas cores (hexadecimal)</h2>
          <p className="muted small" style={{ marginTop: 4 }}>Toque no quadradinho para escolher, ou digite o código, como #FF8FB1.</p>
          {FIELDS.map(([k, label, hint]) => (
            <div key={k} className="color-field">
              <input type="color" value={st[k]} onChange={(e) => { set({ [k]: e.target.value }); setHexIn({ ...hexIn, [k]: undefined }); }} aria-label={label} />
              <div>
                <label htmlFor={'hx' + k}>{label} <span className="muted small">· {hint}</span></label>
                <div className="hexrow">
                  <input id={'hx' + k} value={hexIn[k] ?? st[k].toUpperCase()} maxLength={7} spellCheck={false}
                    onChange={(e) => {
                      let v = e.target.value.trim(); if (v && v[0] !== '#') v = '#' + v;
                      setHexIn({ ...hexIn, [k]: v.toUpperCase() });
                      if (isHex(v)) set({ [k]: v.toLowerCase() });
                    }}
                    onBlur={() => setHexIn({ ...hexIn, [k]: undefined })} />
                  {hexIn[k] && !isHex(hexIn[k]) && <span className="muted small">use 6 dígitos</span>}
                </div>
              </div>
            </div>
          ))}
          {lowText && <p className="warn" style={{ marginTop: 12 }}>O texto está com pouco contraste com o fundo. Pode ficar difícil de ler.</p>}
        </section>

        <section className="card">
          <h2>Estilo</h2>
          <div className="look-grid" style={{ marginTop: 12 }}>
            {STYLES.map((s) => (
              <button key={s.id} className={'look' + (st.look === s.id ? ' on' : '')} style={{ borderRadius: s.radius }} onClick={() => setSt({ ...st, look: s.id })}>
                <b>{s.name}</b><small>{s.desc}</small>
              </button>
            ))}
          </div>
          <span className="lbl">Prévia</span>
          <div className="preview">
            <div className="row between"><h3>Check-in de hoje</h3><span className="chip">2 de 3</span></div>
            <div className="row nowrap"><Ring p={0.66} size={40} stroke={5} /><div style={{ flex: 1 }}><b>Água</b><Bar p={0.66} /></div></div>
            <div className="row"><Face v={5} size={34} /><Face v={4} size={34} /><Face v={3} size={34} on={false} /></div>
            <div className="row"><button className="btn sm">Botão</button><button className="btn ghost sm">Secundário</button><span className="chip pink"><Icon name="heart" size={14} fill /> Favorito</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
