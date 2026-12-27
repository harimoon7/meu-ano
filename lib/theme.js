// Cores e estilo do app, escolhidos pela pessoa (salvos em profiles.style).
// Ela escolhe 5 cores base em hexadecimal; os tons intermediários são calculados aqui.

export const PRESETS = [
  { id: 'algodao', name: 'Algodão-doce', primary: '#ff8fb1', secondary: '#c9b6ff', bg: '#fff6f9', card: '#ffffff', text: '#4a2a3f' },
  { id: 'lavanda', name: 'Lavanda', primary: '#9b7bff', secondary: '#ffb3d1', bg: '#f8f5ff', card: '#ffffff', text: '#2f2550' },
  { id: 'matcha', name: 'Matcha', primary: '#5cbf8f', secondary: '#ffd27a', bg: '#f4fbf6', card: '#ffffff', text: '#22402f' },
  { id: 'pessego', name: 'Pêssego', primary: '#ff9466', secondary: '#ffcf6b', bg: '#fff7f1', card: '#ffffff', text: '#4b2d22' },
  { id: 'oceano', name: 'Oceano', primary: '#4f9cf0', secondary: '#8ee0d2', bg: '#f4f8ff', card: '#ffffff', text: '#1f2f4a' },
  { id: 'cereja', name: 'Cereja', primary: '#e0476e', secondary: '#ffb199', bg: '#fff5f7', card: '#ffffff', text: '#3d1825' },
  { id: 'noite', name: 'Noite estrelada', primary: '#ff9cbc', secondary: '#b59cff', bg: '#1b1424', card: '#272033', text: '#f6ecf7' },
  { id: 'cafe', name: 'Café com leite', primary: '#c08457', secondary: '#e9b9a0', bg: '#faf6f1', card: '#ffffff', text: '#3e2c20' },
];

export const STYLES = [
  { id: 'fofo', name: 'Fofo', desc: 'Bem arredondado, letras redondinhas', radius: 28, font: 'title-fofo' },
  { id: 'moderno', name: 'Moderno', desc: 'Cantos médios, letra limpa', radius: 18, font: 'title-moderno' },
  { id: 'minimal', name: 'Minimalista', desc: 'Cantos discretos, sem sombra', radius: 12, font: 'title-moderno' },
];

// title: null = a fonte de título do estilo escolhido
export const FONTS = [
  ['quicksand', 'Quicksand', '--font-fofo'], ['nunito', 'Nunito', '--font-nunito'], ['jakarta', 'Jakarta', '--font-moderno'], ['poppins', 'Poppins', '--font-poppins'], ['comfortaa', 'Comfortaa', '--font-comfortaa'],
  ['lora', 'Lora', '--font-lora'], ['playfair', 'Playfair', '--font-playfair'], ['caveat', 'Caveat', '--font-caveat'], ['atkinson', 'Atkinson', '--font-atkinson'], ['sistema', 'Do aparelho', null],
];
export const SIZES = [[0.92, 'Pequena'], [1, 'Normal'], [1.12, 'Grande'], [1.25, 'Muito grande']];
export const fontCss = (id) => { const f = FONTS.find((x) => x[0] === id); return !f ? null : f[2] ? `var(${f[2]})` : 'system-ui'; };
export const DEFAULT_STYLE = { ...PRESETS[0], look: 'fofo', title: null, body: 'nunito', size: 1 };

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
export const isHex = (h) => /^#([0-9a-f]{6})$/i.test(h || '');
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = ([r, g, b]) => '#' + [r, g, b].map((x) => clamp(x).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((x, i) => x + (B[i] - x) * t)); };
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** Junta o estilo salvo com o padrão, ignorando cores inválidas. */
export function resolveStyle(s) {
  const out = { ...DEFAULT_STYLE };
  for (const k of ['primary', 'secondary', 'bg', 'card', 'text']) if (isHex(s?.[k])) out[k] = s[k];
  if (STYLES.some((x) => x.id === s?.look)) out.look = s.look;
  if (fontCss(s?.title)) out.title = s.title;
  if (fontCss(s?.body)) out.body = s.body;
  if (SIZES.some((x) => x[0] === s?.size)) out.size = s.size;
  if (typeof s?.id === 'string') out.id = s.id;
  return out;
}

/** Aplica as cores e o estilo no app inteiro (variáveis CSS). */
export function applyStyle(s) {
  if (typeof document === 'undefined') return;
  const st = resolveStyle(s);
  const dark = lum(st.bg) < 0.2;
  // botão forte: escurece (ou clareia, no modo escuro) até ter contraste bom com branco/fundo
  let strong = st.primary;
  for (let i = 0; i < 8 && contrast(strong, dark ? st.bg : '#ffffff') < 3; i++) strong = mix(strong, dark ? '#ffffff' : '#000000', 0.12);
  const look = STYLES.find((x) => x.id === st.look) || STYLES[0];
  const v = {
    '--pink': st.primary,
    '--pink-d': strong,
    '--lilac': st.secondary,
    '--bg': st.bg,
    '--card': st.card,
    '--card2': mix(st.card, st.primary, dark ? 0.14 : 0.08),
    '--line': mix(st.card, st.primary, dark ? 0.24 : 0.16),
    '--ink': st.text,
    '--mute': mix(st.text, st.bg, 0.42),
    '--on-primary': contrast(strong, '#ffffff') >= 3 ? '#ffffff' : '#1d1320',
    '--r': look.radius + 'px',
    '--rs': Math.round(look.radius * 0.6) + 'px',
    '--shadow': look.id === 'minimal' ? `0 0 0 1px ${mix(st.card, st.primary, 0.18)}` : `0 8px 28px ${hexA(st.primary, dark ? 0.12 : 0.14)}, 0 1px 3px ${hexA(st.text, 0.06)}`,
    '--fs': String(st.size),
    '--f-body': fontCss(st.body),
    '--f-title': st.title ? fontCss(st.title) : look.font === 'title-fofo' ? 'var(--font-fofo)' : 'var(--font-moderno)',
  };
  const root = document.documentElement;
  for (const [k, val] of Object.entries(v)) root.style.setProperty(k, val);
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.dataset.look = look.id;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', st.bg);
  try { localStorage.setItem('meuano-vars', JSON.stringify({ v, look: look.id, dark })); } catch {}
}
const hexA = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r}, ${g}, ${b}, ${a})`; };

/** Aplica o último estilo usado assim que a página abre (evita piscar as cores padrão). */
export const bootScript = `try{var s=JSON.parse(localStorage.getItem('meuano-vars')||'null');if(s&&s.v){var r=document.documentElement;for(var k in s.v)r.style.setProperty(k,s.v[k]);r.style.colorScheme=s.dark?'dark':'light';r.dataset.look=s.look;}}catch(e){}`;
