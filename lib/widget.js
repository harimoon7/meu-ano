// Aparência e conteúdo do widget (salvos em profiles.widget). Usado no app e no servidor.
import { contrast, isHex, mix, resolveStyle } from './theme';
export const WITEMS = [['agua', 'Água'], ['habitos', 'Hábitos'], ['agenda', 'Tarefas e compromissos'], ['atividades', 'Metas de atividade'], ['cabelo', 'Cabelo'], ['humor', 'Humor'], ['leitura', 'Leitura'], ['estudo', 'Estudo']];
export const WFONTS = [['redonda', 'Redondinha', 'ui-rounded, "Quicksand", system-ui'], ['padrao', 'Padrão do iPhone', 'system-ui'], ['serifa', 'Serifada', 'Georgia, serif'], ['mao', 'Escrita à mão', 'Noteworthy, "Caveat", cursive'], ['maquina', 'Máquina de escrever', 'Menlo, monospace']];
export const WSCALES = [[0.9, 'Pequena'], [1, 'Normal'], [1.12, 'Grande']];
/** Cores do widget a partir do estilo do app. */
export function fromApp(style) {
  const s = resolveStyle(style), dark = contrast(s.bg, '#ffffff') > 5;
  let accent = s.primary; const bg1 = mix(s.bg, s.primary, 0.3), bg2 = mix(s.bg, s.secondary, 0.35);
  for (let i = 0; i < 10 && Math.min(contrast(accent, bg1), contrast(accent, bg2)) < 3; i++) accent = mix(accent, dark ? '#ffffff' : '#000000', 0.12);
  return { bg1, bg2, text: s.text, accent };
}
export function resolveWidget(w, style) {
  const auto = w?.auto !== false, base = fromApp(style), c = { ...base };
  if (!auto) for (const k of Object.keys(base)) if (isHex(w?.[k])) c[k] = w[k];
  const items = [...new Set((w?.items || []).filter((i) => WITEMS.some((x) => x[0] === i)))];
  return { auto, ...c, font: WFONTS.some((f) => f[0] === w?.font) ? w.font : 'redonda', scale: WSCALES.some((s) => s[0] === w?.scale) ? w.scale : 1, items: items.length ? items : ['agua', 'habitos', 'atividades', 'agenda'] };
}
