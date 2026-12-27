import { KIND_MIN } from './constants';
import { today } from './dates';

/*
 Como as horas são contadas (parecido com o MyDramaList):
 - episodes_watched = episódios vistos na "passada" atual
 - rewatches = quantas vezes terminou de reassistir
 - status "reassistindo": a 1ª vez já conta inteira + o progresso da passada atual
*/
export const epMin = (m) => +m.ep_minutes || KIND_MIN[m.kind] || 40;
export const isMovie = (m) => m.kind === 'filme';
export const epTotal = (m) => (isMovie(m) ? 1 : +m.episodes_total || 0);
export const epSeen = (m) => Math.max(0, +m.episodes_watched || 0);
export function episodesOf(m) {
  const t = epTotal(m) || epSeen(m);
  return (m.status === 'reassistindo' ? t : 0) + epSeen(m) + (+m.rewatches || 0) * t;
}
export const minutesOf = (m) => episodesOf(m) * epMin(m) + (+m.minutes_in || 0);
export const progressOf = (m) => { const t = epTotal(m); return t ? Math.min(epSeen(m) / t, 1) : 0; };

export function hours(min) {
  const m = Math.round(min || 0);
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 48) return r ? `${h}h ${r}min` : `${h}h`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

/**
 * Soma (ou tira) episódios vistos e registra no histórico do dia.
 * Muda a situação sozinha: começa a assistir, conclui ao chegar no último episódio.
 */
export function addEpisodes(m, n, M, L) {
  const total = epTotal(m);
  let watched = Math.max(0, epSeen(m) + n);
  if (total) watched = Math.min(watched, total);
  const real = watched - epSeen(m);
  if (!real) return;
  const part = real > 0 ? Math.min(+m.minutes_in || 0, epMin(m)) : 0; // o que já tinha sido contado do episódio atual
  const p = { episodes_watched: watched };
  if (real > 0) p.minutes_in = 0;
  if (real > 0 && (m.status === 'quero' || m.status === 'pausado' || m.status === 'abandonado')) p.status = 'assistindo';
  if (real > 0 && !m.started_on) p.started_on = today();
  if (total && watched >= total && real > 0) {
    if (m.status === 'reassistindo') p.rewatches = (+m.rewatches || 0) + 1;
    p.status = 'visto'; p.finished_on = today();
  }
  M.update(m.id, p);
  L.insert({ media_id: m.id, day: today(), episodes: real, minutes: real * epMin(m) - part });
}

/** Soma minutos de um filme ou episódio visto pela metade; ao completar, conta como visto. */
export function addMinutes(m, n, M, L) {
  const total = (+m.minutes_in || 0) + n;
  if (total >= epMin(m)) return addEpisodes(m, 1, M, L);
  M.update(m.id, { minutes_in: total, ...(m.status === 'reassistindo' ? {} : { status: 'assistindo' }), started_on: m.started_on || today() });
  L.insert({ media_id: m.id, day: today(), episodes: 0, minutes: n });
}

/** Começa a reassistir: a passada atual volta para o episódio 0 (filme conta direto). */
export function startRewatch(m, M, L) {
  if (isMovie(m)) {
    M.update(m.id, { rewatches: (+m.rewatches || 0) + 1, status: 'visto', finished_on: today() });
    L.insert({ media_id: m.id, day: today(), episodes: 1, minutes: epMin(m) });
  } else M.update(m.id, { status: 'reassistindo', episodes_watched: 0 });
}
