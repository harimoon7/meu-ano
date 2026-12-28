// Aparência e conteúdo do widget (salvos em profiles.widget). Usado no app e no servidor.
import { contrast, isHex, mix, resolveStyle } from './theme';
export const WITEMS = [['agua', 'Água'], ['habitos', 'Hábitos'], ['atividades', 'Metas de atividade'], ['cabelo', 'Cabelo'], ['humor', 'Humor'], ['leitura', 'Leitura'], ['estudo', 'Estudo']];
// ícones do calendário: id → [nome, cor]
export const CAL = { compromisso: ['Compromissos', '#5b6be0'], tarefa: ['Tarefas', '#2f9e78'], cabelo: ['Cabelo', '#8a63f0'], atividade: ['Atividade física', '#f0566b'], alimentacao: ['Besteiras', '#f07b3f'], humor: ['Humor', '#ee5b94'], agua: ['Meta de água', '#2f95d8'], habitos: ['Todos os hábitos', '#3aa655'], leitura: ['Leitura', '#c2557c'], telas: ['Filmes e séries', '#c98a12'], diario: ['Diário', '#9a6be0'] };
const CAL_DEF = ['compromisso', 'tarefa', 'cabelo', 'atividade', 'alimentacao', 'humor'];
export const WFONTS = [['redonda', 'Redondinha', 'ui-rounded, "Quicksand", system-ui'], ['padrao', 'Padrão do iPhone', 'system-ui'], ['serifa', 'Serifada', 'Georgia, serif'], ['mao', 'Escrita à mão', 'Noteworthy, "Caveat", cursive'], ['maquina', 'Máquina de escrever', 'Menlo, monospace']];
export const WSCALES = [[0.9, 'Pequena'], [1, 'Normal'], [1.12, 'Grande']];
/** Cores do widget a partir do estilo do app. */
export function fromApp(style) {
  const s = resolveStyle(style), dark = contrast(s.bg, '#ffffff') > 5;
  let accent = s.primary; const bg1 = s.card, bg2 = mix(s.card, s.primary, dark ? 0.12 : 0.16);
  for (let i = 0; i < 10 && Math.min(contrast(accent, bg1), contrast(accent, bg2)) < 3; i++) accent = mix(accent, dark ? '#ffffff' : '#000000', 0.12);
  return { bg1, bg2, text: s.text, accent };
}
export function resolveWidget(w, style) {
  const auto = w?.auto !== false, base = fromApp(style), c = { ...base };
  if (!auto) for (const k of Object.keys(base)) if (isHex(w?.[k])) c[k] = w[k];
  const items = [...new Set((w?.items || []).filter((i) => WITEMS.some((x) => x[0] === i)))];
  const cal = Array.isArray(w?.cal) ? Object.keys(CAL).filter((x) => w.cal.includes(x)) : CAL_DEF;
  return { auto, ...c, cal, medium: w?.medium === 'semana' ? 'semana' : 'mes', onAccent: contrast(c.accent, '#ffffff') >= 3 ? '#ffffff' : '#1d1320', font: WFONTS.some((f) => f[0] === w?.font) ? w.font : 'redonda', scale: WSCALES.some((s) => s[0] === w?.scale) ? w.scale : 1, items: items.filter((i) => i !== 'agenda').length ? items : ['agua', 'habitos', 'atividades', 'humor'] };
}
