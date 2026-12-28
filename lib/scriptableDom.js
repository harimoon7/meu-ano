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
class Path {
  constructor() { this.p = new Path2D(); } move(a) { this.p.moveTo(a.x, a.y); } addLine(a) { this.p.lineTo(a.x, a.y); } closeSubpath() { this.p.closePath(); }
  addQuadCurve(a, c) { this.p.quadraticCurveTo(c.x, c.y, a.x, a.y); } addCurve(a, c, e) { this.p.bezierCurveTo(c.x, c.y, e.x, e.y, a.x, a.y); } addRoundedRect(r, w) { this.p.roundRect(r.x, r.y, r.w, r.h, w); }
}
const cssVar = (v) => [document.body, document.documentElement].map((e) => getComputedStyle(e).getPropertyValue(v).trim()).find(Boolean) || 'system-ui';
class DrawContext {
  set size(s) { this.c = document.createElement('canvas'); this.c.width = Math.round(s.w * 3); this.c.height = Math.round(s.h * 3); this.g = this.c.getContext('2d'); this.g.scale(3, 3); }
  setFillColor(c) { this.g.fillStyle = c.css; } setStrokeColor(c) { this.g.strokeStyle = c.css; } setLineWidth(n) { this.g.lineWidth = n; }
  addPath(p) { this.p = p.p; } fillPath() { this.g.fill(this.p); } strokePath() { this.g.lineJoin = 'round'; this.g.stroke(this.p); }
  fillEllipse(r) { this.g.beginPath(); this.g.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, 7); this.g.fill(); }
  setFont(f) { this.f = f; } setTextColor(c) { this.tc = c.css; } setTextAlignedCenter() {}
  drawTextInRect(t, r) { this.g.font = `${this.f.weight} ${this.f.size}px ${this.f.family.replace(/var\((--[\w-]+)\)/g, (_, v) => cssVar(v))}`; this.g.fillStyle = this.tc; this.g.textAlign = 'center'; this.g.fillText(t, r.x + r.w / 2, r.y + this.f.size * 0.96); }
  getImage() { return { url: this.c.toDataURL() }; }
}
class Stack {
  constructor(v) { this.v = v; this.kids = []; this.al = 'flex-start'; }
  addStack() { const s = new Stack(false); this.kids.push(s); return s; }
  addText(t) { const x = { t }; this.kids.push(x); return x; } addImage(i) { const x = { i }; this.kids.push(x); return x; } addSpacer(n) { this.kids.push({ sp: n ?? null }); }
  layoutVertically() { this.v = true; } layoutHorizontally() { this.v = false; } centerAlignContent() { this.al = 'center'; } topAlignContent() { this.al = 'flex-start'; } setPadding(...p) { this.pad = p; }
}
class ListWidget extends Stack { constructor() { super(true); } }
export const env = { ListWidget, Color, Font, Size, Rect, DrawContext, LinearGradient, Point, Path };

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
    else Object.assign(c.style, { width: k.imageSize.w + 'px', height: k.imageSize.h + 'px', flex: 'none', background: `center/100% 100% url(${k.i.url})` });
    e.append(c);
  }
  return e;
}
