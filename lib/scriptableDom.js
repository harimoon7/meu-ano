// Mini Scriptable para o navegador: mostra na prévia exatamente o que o código do widget desenha no iPhone.
const rgba = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
class Color { constructor(h, a = 1) { this.css = rgba(h, a); } }
class Size { constructor(w, h) { this.w = w; this.h = h; } }
class Point { constructor(x, y) { this.x = x; this.y = y; } }
class Rect { constructor(x, y, w, h) { Object.assign(this, { x, y, w, h }); } }
class LinearGradient {}
const ROUND = 'ui-rounded, var(--font-nunito), system-ui', FAMILY = { Georgia: 'Georgia, serif', Noteworthy: 'Noteworthy, var(--font-caveat), cursive', Menlo: 'Menlo, monospace' };
class Font { constructor(n, s, w, f) { this.size = s; this.weight = w || (/Bold/.test(n) ? 700 : 400); this.family = f || FAMILY[n.split('-')[0]] || 'system-ui'; }
  static systemFont(s) { return new Font('', s, 400, 'system-ui'); } static mediumSystemFont(s) { return new Font('', s, 500, 'system-ui'); } static boldSystemFont(s) { return new Font('', s, 700, 'system-ui'); }
  static mediumRoundedSystemFont(s) { return new Font('', s, 600, ROUND); } static boldRoundedSystemFont(s) { return new Font('', s, 700, ROUND); } }
class DrawContext {
  set size(s) { this.c = document.createElement('canvas'); this.c.width = s.w; this.c.height = s.h; this.g = this.c.getContext('2d'); }
  setFillColor(c) { this.g.fillStyle = c.css; } fillEllipse(r) { this.g.beginPath(); this.g.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, 7); this.g.fill(); }
  getImage() { return { url: this.c.toDataURL() }; }
}
const F = 'fill="currentColor"', L = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const SVG = {
  calendar: `<path ${L} d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7"/>`, 'checkmark.circle.fill': `<path ${F} fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.3 14.6-4.2-4.2 1.7-1.7 2.5 2.5 5.1-5.6 1.8 1.6z"/>`,
  'comb.fill': `<path ${F} d="M3 5h18v5h-1.6v9h-2v-9h-2.2v9h-2v-9H11v9H9v-9H6.700v9h-2v-9H3z"/>`, 'dumbbell.fill': `<path ${F} d="M1.500 9.500h2v5h-2zM4.500 6.500h3.500v11H4.500zM9 10.700h6v2.600H9zM16 6.500h3.500v11H16zM20.500 9.500h2v5h-2z"/>`,
  'figure.run': `<circle ${F} cx="15" cy="4" r="2.300"/><path ${L} d="M7 9l4-1.500 3 1.500-2.500 5 3.500 2.500V22M10.500 15.500 8 19H4M14.500 10l2 2.500H20"/>`, 'fork.knife': `<path ${L} d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7h-2.500c0-6 1-10 2.500-11z"/>`,
  'drop.fill': `<path ${F} d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z"/>`, 'leaf.fill': `<path ${F} d="M21 3C10 3 4 8 4 14c0 1.500.4 2.800 1 4l-2 3 1.700 1 2-3c1.300.8 2.800 1 4.300 1 7 0 10-7 10-17Z"/>`,
  'face.smiling.fill': `<path ${F} fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM8.500 8a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm7 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3ZM7 13.500h10a5 5 0 0 1-10 0Z"/>`,
  pencil: `<path ${F} d="M4 16.500 15.500 5l3.500 3.500L7.500 20H4zM16.500 4l1.500-1.500L21.500 6 20 7.500z"/>`, 'book.fill': `<path ${F} d="M2 5c3-1.500 6.500-1.300 9.300.6V20C8.500 18.200 5 18 2 19.500zM22 5c-3-1.500-6.500-1.300-9.300.6V20c2.800-1.800 6.300-2 9.300-.5z"/>`,
  'tv.fill': `<path ${F} d="M2 4h20v13H2zM7 19h10v2H7z"/>`, 'graduationcap.fill': `<path ${F} d="M12 3 1 9l11 6 11-6zM5 13v4c4 3.500 10 3.500 14 0v-4l-7 4z"/>`, 'circle.fill': `<circle ${F} cx="12" cy="12" r="9"/>`,
};
const SFSymbol = { named: (n) => (SVG[n] ? { image: { svg: SVG[n] }, applyFont() {} } : null) };
class Stack {
  constructor(v) { this.v = v; this.kids = []; this.al = 'flex-start'; }
  addStack() { const s = new Stack(false); this.kids.push(s); return s; }
  addText(t) { const x = { t }; this.kids.push(x); return x; } addImage(i) { const x = { i }; this.kids.push(x); return x; } addSpacer(n) { this.kids.push({ sp: n ?? null }); }
  layoutVertically() { this.v = true; } layoutHorizontally() { this.v = false; } centerAlignContent() { this.al = 'center'; } topAlignContent() { this.al = 'flex-start'; } setPadding(...p) { this.pad = p; }
}
class ListWidget extends Stack { constructor() { super(true); } }
export const env = { ListWidget, Color, Font, Size, Rect, DrawContext, SFSymbol, LinearGradient, Point };

/** Converte o widget em elementos da página. */
export function render(s, root) {
  const e = root || document.createElement('div'), st = e.style;
  Object.assign(st, { display: 'flex', flexDirection: s.v ? 'column' : 'row', alignItems: s.v ? 'flex-start' : s.al, minWidth: 0, boxSizing: 'border-box' });
  if (s.size?.w) { st.width = s.size.w + 'px'; st.flexShrink = 0; } if (s.size?.h) { st.height = s.size.h + 'px'; st.flexShrink = 0; }
  if (s.backgroundColor) st.background = s.backgroundColor.css; if (s.cornerRadius) { st.borderRadius = s.cornerRadius + 'px'; st.overflow = 'hidden'; } if (s.backgroundImage) st.background = `center/100% 100% url(${s.backgroundImage.url})`;
  if (s.pad) st.padding = s.pad.map((p) => p + 'px').join(' ');
  if (s.backgroundGradient) st.background = `linear-gradient(150deg, ${s.backgroundGradient.colors.map((c) => c.css).join(', ')})`;
  for (const k of s.kids) {
    if (k instanceof Stack) { const c = render(k); if (s.v && !k.size?.w) c.style.maxWidth = '100%'; e.append(c); continue; }
    const c = document.createElement(k.t !== undefined ? 'span' : 'i');
    if ('sp' in k) Object.assign(c.style, k.sp == null ? { flex: '1 1 0' } : { flex: `0 0 ${k.sp}px` });
    else if (k.t !== undefined) { c.textContent = k.t; Object.assign(c.style, { font: `${k.font.weight} ${k.font.size}px/1.2 ${k.font.family}`, color: k.textColor.css, minWidth: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', ...(k.lineLimit > 1 ? {} : { whiteSpace: 'nowrap' }) }); if (k.minimumScaleFactor >= 0.9) c.style.flexShrink = 0; }
    else { c.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%">${k.i.svg}</svg>`; Object.assign(c.style, { width: k.imageSize.w + 'px', height: k.imageSize.h + 'px', color: k.tintColor.css, flex: 'none', display: 'flex' }); }
    e.append(c);
  }
  return e;
}
