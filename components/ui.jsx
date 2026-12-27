'use client';
import { useEffect, useRef, useState } from 'react';
import { signedUrl, uploadFile } from '@/lib/storage';
import { useApp } from '@/lib/hooks';

const P = {
  sun: 'M12 4V2M12 22v-2M4 12H2m20 0h-2M5.6 5.6 4.2 4.2m15.6 15.6-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15ZM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5',
  film: 'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4m8 0h4M4 15h4m8 0h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
  cap: 'M2 9l10-5 10 5-10 5L2 9Zm4 2.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z',
  pin: 'M15 4l5 5-3 1-3 3 .5 4.5L12 20l-3-3-4 4m3-7L4 10l2.5-2.5L11 8l3-3 1-1Z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  timer: 'M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-12v4l2.5 2.5M9 2h6',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  pen: 'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4',
  leaf: 'M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 7-7',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 14.5s1.2 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01',
  wheel: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-9V3m0 9 7.8 4.5M12 12l-7.8 4.5',
  play: 'M7 4.5v15l12-7.5-12-7.5Z',
  pause: 'M7 4h3.5v16H7zM13.5 4H17v16h-3.5z',
  stop: 'M6 6h12v12H6z',
  trash: 'M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  cal: 'M4 6h16v15H4zM4 10h16M8 3v4m8-4v4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z',
  dumbbell: 'M6 8v8M3.5 10v4M18 8v8M20.5 10v4M6 12h12',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5',
  briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm2.5-11.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6v2m0 8v2',
  palette: 'M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2a2 2 0 0 0-1.5 3.3c.6.8 0 2.7-2.5 2.7ZM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01',
  key: 'M14 10a4 4 0 1 0-3.5 4L4 20.5V20h3v-3h3l1.5-1.5M16.5 7.5h.01',
  down: 'M6 9l6 6 6-6',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Zm4 5h4',
  food: 'M4 11a8 6 0 0 1 16 0H4Zm-1 3h18M5 17h14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z',
  tag: 'M4 4h8l8 8-8 8-8-8V4Zm4.5 4.5h.01',
  drop: 'M12 3s-6.5 7-6.5 11.5a6.5 6.5 0 0 0 13 0C18.5 10 12 3 12 3Z',
  run: 'M15 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM6 11l3.5-3.5L13 8l-2.5 5 3.5 3v5M10 14l-2 3.5H4M13 9.5l2 2.5h3.5',
  scale: 'M4 4h16v16H4zM8 9a5.5 5.5 0 0 1 8 0l-2.5 2.5h-3L8 9Zm4 0 1-1.5',
  hair: 'M9 9h6v12H9zM10.5 9V6h3v3M12 6V3h4M9 13h6',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm5-1.5L20 20',
  close: 'M6 6l12 12M18 6 6 18',
};
export function Icon({ name, size = 22, fill = false, className = '', style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} style={style} aria-hidden="true"
      fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={P[name]} />
    </svg>
  );
}

export const MOODS = ['', 'Muito mal', 'Mal', 'Ok', 'Bem', 'Ótimo'];
export const MOODC = ['', '#b8b5d6', '#a9c8f0', '#ffe08a', '#ffb7c9', '#ff8fb1'];
export function Face({ v, size = 40, on = true }) {
  const m = (v - 3) * 3.2;
  const e = on ? '#4a2a3f' : 'currentColor';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill={on ? MOODC[v] : 'none'} stroke={MOODC[v]} strokeWidth="2.5" />
      <circle cx="14" cy="17" r="2.2" fill={e} />
      <circle cx="26" cy="17" r="2.2" fill={e} />
      {on && <><circle cx="10.5" cy="23" r="2.6" fill="#ff6f9a" opacity=".35" /><circle cx="29.5" cy="23" r="2.6" fill="#ff6f9a" opacity=".35" /></>}
      <path d={`M13 ${26 - m / 2} Q20 ${26 + m} 27 ${26 - m / 2}`} fill="none" stroke={e} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Ring({ p = 0, size = 18, stroke = 3, color = 'var(--pink)' }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${(c * Math.min(p, 1)).toFixed(1)} ${c.toFixed(1)}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

/** Nota de 0 a 5 com meias estrelas (toque na metade esquerda = meia). */
export function Stars({ value, onChange, size = 26 }) {
  const v = Number(value) || 0;
  return (
    <div className="stars" role="radiogroup" aria-label="Nota">
      {[1, 2, 3, 4, 5].map((i) => {
        const fillPct = Math.max(0, Math.min(1, v - (i - 1))) * 100;
        return (
          <button key={i} type="button" className="star" style={{ width: size + 8, height: size + 8 }}
            aria-label={`${i} estrela${i > 1 ? 's' : ''}`}
            disabled={!onChange}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const half = e.clientX - r.left < r.width / 2;
              const nv = half ? i - 0.5 : i;
              onChange?.(nv === v ? 0 : nv);
            }}>
            <span className="star-bg"><Icon name="star" size={size} /></span>
            <span className="star-fg" style={{ width: `${fillPct}%` }}><Icon name="star" size={size} fill /></span>
          </button>
        );
      })}
      {onChange && <span className="muted small">{v ? v.toLocaleString('pt-BR') : 'sem nota'}</span>}
    </div>
  );
}

/** Mostra uma imagem guardada no bucket privado. */
export function Img({ path, alt = '', className = '', style, fallback = null, onClick }) {
  const [url, setUrl] = useState(null);
  useEffect(() => { let on = true; setUrl(null); signedUrl(path).then((u) => on && setUrl(u)); return () => { on = false; }; }, [path]);
  if (!path) return fallback;
  if (!url) return <div className={'img-skel ' + className} style={style} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={className} style={style} loading="lazy" onClick={onClick} />;
}

/** Botão que abre a galeria/câmera e envia a imagem (fotos e GIFs). */
export function UploadButton({ folder, onDone, multiple = false, children, className = 'btn ghost' }) {
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const { toast } = useApp();
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? 'Enviando…' : children || <><Icon name="image" size={18} /> Imagem</>}
      </button>
      <input ref={ref} type="file" accept="image/*" multiple={multiple} hidden onChange={async (e) => {
        const files = [...e.target.files]; e.target.value = '';
        if (!files.length) return;
        setBusy(true);
        try { const paths = []; for (const f of files) paths.push(await uploadFile(f, folder)); onDone(multiple ? paths : paths[0]); }
        catch (err) { toast(err.message || 'Não consegui enviar a imagem.'); }
        finally { setBusy(false); }
      }} />
    </>
  );
}

/** Painel que sobe de baixo no celular e vira janela no computador. */
export function Sheet({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="x" /></button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <header className="page-head">
      <div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
      {children && <div className="row">{children}</div>}
    </header>
  );
}

export function Empty({ icon = 'sparkle', children }) {
  return <div className="empty"><Icon name={icon} size={30} /><p>{children}</p></div>;
}

export function Seg({ value, onChange, options }) {
  return (
    <div className="seg scroll-x" role="tablist">
      {options.map(([v, l]) => (
        <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function Bar({ p, color }) {
  return <div className="bar"><span style={{ width: `${Math.max(0, Math.min(1, p || 0)) * 100}%`, background: color }} /></div>;
}

/** Imagem em tela cheia. */
export function Lightbox({ path, onClose }) {
  useEffect(() => {
    if (!path) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, [path, onClose]);
  if (!path) return null;
  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-label="Imagem">
      <Img path={path} />
      <button className="icon-btn" style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top) + 14px)', right: 14 }} aria-label="Fechar"><Icon name="x" /></button>
    </div>
  );
}

const PH = ['#ff9cbc', '#b59cff', '#7fd6b6', '#ffc76b', '#8cc4ff', '#ff8f8f'];
/** Capa (livro, filme) com cor de fundo bonita quando não há imagem. */
export function Cover({ path, title }) {
  const c = PH[[...(title || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PH.length];
  return <Img path={path} className="cover" alt={title} fallback={<div className="cover-ph" style={{ background: `linear-gradient(150deg, ${c}, color-mix(in srgb, ${c} 55%, #fff))` }}>{title}</div>} />;
}

/** Foto redonda de personagem (ou a inicial do nome). */
export function CharAvatar({ c, size = 64 }) {
  return <Img path={c.image_path} className="avatar-sm" style={{ width: size, height: size, margin: '0 auto' }}
    fallback={<div className="avatar-sm" style={{ width: size, height: size, margin: '0 auto', font: `700 ${size / 2.6}px var(--f-title)` }}>{(c.name || '?')[0]}</div>} />;
}

/** Campo de texto que salva sozinho enquanto a pessoa escreve. */
export function AutoText({ value, onSave, rows, placeholder, id, ms = 800, className }) {
  const [v, setV] = useState(value || '');
  const [state, setState] = useState('');
  const focused = useRef(false);
  const t = useRef();
  const save = useRef(onSave);
  save.current = onSave;
  useEffect(() => { if (!focused.current) setV(value || ''); }, [value]);
  useEffect(() => () => clearTimeout(t.current), []);
  const change = (e) => {
    const nv = e.target.value; setV(nv); setState('Salvando…');
    clearTimeout(t.current);
    t.current = setTimeout(async () => { await save.current(nv); setState('Salvo'); }, ms);
  };
  const props = { id, value: v, placeholder, onChange: change, className, onFocus: () => { focused.current = true; }, onBlur: () => { focused.current = false; } };
  return (
    <div className="autotext">
      {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      {state && rows ? <span className="muted small" aria-live="polite">{state}</span> : null}
    </div>
  );
}

/** Botão que pede confirmação no segundo toque. */
export function ConfirmButton({ onConfirm, children = 'Remover', className = 'link-btn' }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 3500); return () => clearTimeout(t); }, [ask]);
  return (
    <button type="button" className={className + (ask ? ' danger' : '')} onClick={() => (ask ? onConfirm() : setAsk(true))}>
      {ask ? 'Toque de novo para confirmar' : children}
    </button>
  );
}
