// Busca de livros, filmes, séries, animes e doramas em catálogos públicos (roda só no servidor).
// Funciona sem chave: Open Library (livros), TVmaze (séries), AniList (animes) e Wikidata (duração de filmes).
// Com TMDB_API_KEY e GOOGLE_BOOKS_API_KEY na Vercel, os resultados vêm em português e com mais capas.
const TMDB = process.env.TMDB_API_KEY, GBOOKS = process.env.GOOGLE_BOOKS_API_KEY;
const UA = { 'user-agent': 'MeuAno/4.0 (https://meu-ano-murex.vercel.app)' };
const COUNTRY = { KR: 'Coreia do Sul', JP: 'Japão', CN: 'China', TH: 'Tailândia', TW: 'Taiwan', BR: 'Brasil', US: 'Estados Unidos', GB: 'Reino Unido' };
const WDC = { Q884: 'KR', Q17: 'JP', Q148: 'CN', Q869: 'TH', Q865: 'TW', Q155: 'BR', Q30: 'US', Q145: 'GB' };
const GENRE = { Action: 'Ação', Adventure: 'Aventura', Comedy: 'Comédia', Crime: 'Policial', Family: 'Família', Fantasy: 'Fantasia', History: 'História', Horror: 'Terror', Medical: 'Médico', Music: 'Música', Mystery: 'Mistério', Romance: 'Romance', 'Science-Fiction': 'Ficção científica', 'Sci-Fi': 'Ficção científica', Supernatural: 'Sobrenatural', Psychological: 'Psicológico', 'Slice of Life': 'Cotidiano', Sports: 'Esportes', Thriller: 'Suspense', War: 'Guerra', Western: 'Faroeste', Children: 'Infantil', Legal: 'Jurídico', Espionage: 'Espionagem' };

const country = (c) => (c ? COUNTRY[c] || 'Outro' : null);
const genres = (l) => (l || []).map((g) => GENRE[g] || g).join(', ') || null;
const yearOf = (d) => +String(d || '').match(/\d{4}/)?.[0] || null;
const plain = (h) => (h ? String(h).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 1200) : null);
const https = (u) => (u ? u.replace(/^http:/, 'https:') : null);
export const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function kindOf(c, animated) {
  if (animated) return c === 'JP' ? 'anime' : 'desenho';
  return ['KR', 'CN', 'TH', 'TW', 'JP'].includes(c) ? 'dorama' : 'serie';
}

async function get(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { ...UA, ...opts.headers }, signal: AbortSignal.timeout(7000), next: { revalidate: 86400 } });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json();
}
// uma fonte fora do ar não derruba as outras
async function all(jobs) {
  const rs = await Promise.allSettled(jobs);
  rs.forEach((r) => r.status === 'rejected' && console.warn('catálogo:', r.reason?.message));
  if (rs.length && rs.every((r) => r.status === 'rejected')) throw new Error('Os catálogos não responderam.');
  return rs.map((r) => (r.status === 'fulfilled' ? r.value : []));
}

/* ---------- livros ---------- */
export const fromGoogle = (v) => { const i = v.volumeInfo || {}; return {
  ref: 'gbooks:' + v.id, title: [i.title, i.subtitle].filter(Boolean).join(': '), author: (i.authors || []).join(', ') || null, total_pages: i.pageCount || null,
  year: yearOf(i.publishedDate), cover: https(i.imageLinks?.thumbnail)?.replace('&edge=curl', '') || null, synopsis: plain(i.description), pt: /^pt/.test(i.language || '') }; };
export const fromOpenLibrary = (d) => {
  const ed = d.editions?.docs?.[0], pt = !!ed?.language?.includes('por');
  const c = ed?.cover_i || d.cover_i;
  return { ref: 'ol:' + d.key, title: (pt && ed.title) || d.title, author: (d.author_name || []).slice(0, 3).join(', ') || null, total_pages: d.number_of_pages_median || null,
    year: d.first_publish_year || null, cover: c > 0 ? `https://covers.openlibrary.org/b/id/${c}-L.jpg` : null, synopsis: null, pt };
};
export function mergeBooks(lists) {
  const out = [], seen = new Map();
  for (const b of lists.flat()) {
    if (!b.title) continue;
    const k = fold(b.title.split(':')[0]) + '|' + fold((b.author || '').split(',')[0]);
    const old = seen.get(k);
    if (old) { for (const f of ['total_pages', 'cover', 'synopsis', 'year']) old[f] ??= b[f]; continue; }
    seen.set(k, b); out.push(b);
  }
  return out.sort((a, b) => b.pt - a.pt || !!b.total_pages - !!a.total_pages).slice(0, 14);
}
export async function searchBooks(q) {
  const e = encodeURIComponent(q);
  return mergeBooks(await all([
    ...(GBOOKS ? [get(`https://www.googleapis.com/books/v1/volumes?q=${e}&maxResults=15&printType=books&country=BR&key=${GBOOKS}`).then((r) => (r.items || []).map(fromGoogle))] : []),
    get(`https://openlibrary.org/search.json?q=${e}&lang=pt&limit=15&fields=key,title,author_name,number_of_pages_median,cover_i,first_publish_year,editions,editions.key,editions.title,editions.language,editions.cover_i`).then((r) => (r.docs || []).map(fromOpenLibrary)),
  ]));
}

/* ---------- filmes, séries, animes e doramas ---------- */
export const fromTvmaze = (s) => { const c = (s.network || s.webChannel)?.country?.code; return {
  ref: 'tvmaze:' + s.id, more: true, title: s.name, kind: kindOf(c, s.type === 'Animation' || (s.genres || []).includes('Anime')), year: yearOf(s.premiered), country: country(c),
  cover: https(s.image?.original || s.image?.medium), genres: genres(s.genres), ep_minutes: s.averageRuntime || s.runtime || null, episodes_total: null, seasons: null,
  platform: s.webChannel?.name || null, synopsis: plain(s.summary) }; };
export const fromAnilist = (m) => ({
  ref: 'anilist:' + m.id, title: m.title.english || m.title.romaji, kind: m.format === 'MOVIE' ? 'filme' : 'anime', year: m.startDate?.year || m.seasonYear || null, country: country(m.countryOfOrigin),
  cover: m.coverImage?.extraLarge || null, genres: genres(m.genres), ep_minutes: m.duration || null, episodes_total: m.format === 'MOVIE' ? 1 : m.episodes || null, seasons: null, platform: null, synopsis: plain(m.description) });
export const fromWikidata = (e) => {
  const val = (p) => e.claims?.[p]?.find((c) => c.mainsnak?.datavalue)?.mainsnak.datavalue.value;
  const l = e.labels || {}, t = l['pt-br'] || l.pt || l.en, dur = val('P2047');
  let min = dur ? Math.abs(+dur.amount) : null;
  if (min && /Q11574$/.test(dur.unit)) min /= 60; else if (min && /Q25235$/.test(dur.unit)) min *= 60;
  return { ref: 'wikidata:' + e.id, title: t?.value, kind: 'filme', year: yearOf(val('P577')?.time), country: country(WDC[val('P495')?.id] || (val('P495') ? '??' : null)), cover: null, genres: null, ep_minutes: min ? Math.round(min) : null, episodes_total: 1, seasons: null, platform: null, synopsis: null };
};
const IMG = 'https://image.tmdb.org/t/p/w500';
export const fromTmdb = (d, type) => {
  const c = d.origin_country?.[0] || d.production_countries?.[0]?.iso_3166_1;
  const ids = d.genre_ids || (d.genres || []).map((g) => g.id), movie = type === 'movie';
  return { ref: `tmdb:${type}:${d.id}`, more: !d.genres, title: d.title || d.name, kind: movie ? 'filme' : kindOf(c, ids.includes(16)), year: yearOf(d.release_date || d.first_air_date), country: country(c),
    cover: d.poster_path ? IMG + d.poster_path : null, genres: d.genres?.map((g) => g.name).join(', ') || null,
    ep_minutes: (movie ? d.runtime : d.episode_run_time?.[0] || d.last_episode_to_air?.runtime) || null, episodes_total: movie ? 1 : d.number_of_episodes || null,
    seasons: d.number_of_seasons || null, platform: d.networks?.[0]?.name || null, synopsis: plain(d.overview) };
};
const tmdb = (path, q = '') => get(`https://api.themoviedb.org/3/${path}?language=pt-BR&api_key=${TMDB}${q}`);

async function anilist(q) {
  const query = 'query($q:String){Page(perPage:6){media(search:$q,type:ANIME,isAdult:false,sort:SEARCH_MATCH){id format episodes duration seasonYear startDate{year} countryOfOrigin genres description(asHtml:false) title{romaji english} coverImage{extraLarge}}}}';
  const r = await get('https://graphql.anilist.co', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables: { q } }) });
  return (r.data?.Page?.media || []).map(fromAnilist);
}
async function wikidata(q) {
  const base = 'https://www.wikidata.org/w/api.php?format=json&action=';
  const words = q.replace(/["|:]/g, ' ');
  const s = await get(`${base}query&list=search&srlimit=6&srsearch=${encodeURIComponent(words + ' haswbstatement:P31=Q11424|P31=Q29168811|P31=Q24869')}`);
  const ids = (s.query?.search || []).map((x) => x.title);
  if (!ids.length) return [];
  const r = await get(`${base}wbgetentities&props=labels|claims&languages=pt-br|pt|en&ids=${ids.join('|')}`);
  return ids.map((i) => r.entities?.[i]).filter(Boolean).map(fromWikidata).filter((m) => m.title);
}
export async function searchScreens(q) {
  if (TMDB) {
    try {
      const r = await tmdb('search/multi', `&include_adult=false&query=${encodeURIComponent(q)}`);
      const l = (r.results || []).filter((x) => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 14).map((x) => fromTmdb(x, x.media_type));
      if (l.length) return l;
    } catch (e) { console.warn('catálogo:', e.message.replace(TMDB, '***')); }
  }
  const [tv, an, mv] = await all([get(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`).then((r) => r.slice(0, 8).map((x) => fromTvmaze(x.show))), anilist(q), wikidata(q)]);
  return rank(q, [...tv, ...mv, ...an]);
}
/** Títulos iguais ao que foi digitado primeiro; tira repetidos (mesmo título, tipo e ano). */
export function rank(q, list) {
  const k = fold(q), score = (x) => { const t = fold(x.title); return t === k ? 3 : t.startsWith(k) ? 2 : t.includes(k) ? 1 : 0; };
  const seen = new Set();
  return list.filter((x) => { const id = [fold(x.title), x.kind, x.year].join(); return !seen.has(id) && seen.add(id); }).sort((a, b) => score(b) - score(a)).slice(0, 14);
}

/** Ficha completa (nº de episódios, temporadas, minutos). */
export async function details(ref) {
  let m;
  if (TMDB && (m = /^tmdb:(movie|tv):(\d+)$/.exec(ref))) return fromTmdb(await tmdb(`${m[1]}/${m[2]}`), m[1]);
  if ((m = /^tvmaze:(\d+)$/.exec(ref))) {
    const s = await get(`https://api.tvmaze.com/shows/${m[1]}?embed=episodes`), eps = s._embedded?.episodes || [];
    const mins = eps.map((e) => e.runtime).filter(Boolean);
    return { ...fromTvmaze(s), more: false, episodes_total: eps.length || null, seasons: new Set(eps.map((e) => e.season)).size || null,
      ep_minutes: mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : s.averageRuntime || null };
  }
  return null;
}
