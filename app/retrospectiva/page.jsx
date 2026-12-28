'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useApp, useRows } from '@/lib/hooks';
import { addDays, addMonth, daysInMonth, fmt, hm, MES, MESC, pad, parse, shortDate, today, ymLabel } from '@/lib/dates';
import { AREAS } from '@/lib/timeline';
import { actOf, foodOf, HAIR, liters } from '@/lib/health';
import { invite, period, prevKey, retro, TABLES } from '@/lib/retro';
import { Cover, Empty, Face, Icon, Img, MOODC, MOODS, PageHead, Seg } from '@/components/ui';

const pl = (n, a, b) => `${n.toLocaleString('pt-BR')} ${n === 1 ? a : b}`;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const start = () => { const q = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('p') || ''; return /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(q) ? q : invite(today()) || today().slice(0, 4); };

/** Carrega tudo do período e do anterior (para comparar). */
function useRetro(key) {
  const { profile } = useApp();
  const [from, to] = period(key), [pf, pt] = period(prevKey(key)), R = { gte: { day: pf }, lte: { day: to }, order: 'day', asc: true }, D = {};
  // a ordem das tabelas é fixa, então os hooks são sempre chamados na mesma sequência
  for (const [k, t] of Object.entries(TABLES)) [D[k]] = useRows(t, R); // eslint-disable-line react-hooks/rules-of-hooks
  const by = { order: 'created_at', asc: true };
  const [habits] = useRows('habits', by), [books] = useRows('books', by), [media] = useRows('media', by), [subjects] = useRows('subjects', by), [wishes] = useRows('wishlist', by), [actGoals] = useRows('activity_goals', by);
  const year = key.slice(0, 4), whole = key.length === 4;
  const [goals] = useRows('goals', { eq: { year: +year }, ...by, skip: !whole }), [notes] = useRows('year_notes', { eq: { year: +year }, order: 'year' });
  const [posts] = useRows('posts', { gte: { created_at: from + 'T00:00:00' }, lte: { created_at: to + 'T23:59:59' }, ...by });
  const ready = [...Object.values(D), habits, books, media, subjects, wishes, actGoals, goals, notes, posts].every(Boolean);
  return useMemo(() => {
    if (!ready) return null;
    const O = { habits, books, media, subjects, wishes, actGoals, waterGoal: profile?.water_goal_ml || 2000 };
    return { r: retro(D, from, to, { ...O, goals, posts }), prev: retro(D, pf, pt, O), note: notes[0] || {} };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, ...Object.values(D), habits, books, media, subjects, wishes, actGoals, goals, notes, posts, profile?.water_goal_ml]);
}

export default function Retrospectiva() {
  const { profile } = useApp();
  const [key, setKey] = useState(start), [play, setPlay] = useState(false);
  const X = useRetro(key), t = today(), whole = key.length === 4, now = whole ? t.slice(0, 4) : t.slice(0, 7), label = whole ? key : ymLabel(key);
  const step = (n) => setKey(whole ? String(+key + n) : addMonth(key, n));
  const slides = X ? buildSlides(X, key, profile) : [];
  const close = useCallback(() => setPlay(false), []);
  return (
    <div className="stack">
      <PageHead title="Retrospectiva" sub="Monta sozinha com tudo o que você registra" />
      <div className="row between"><Seg value={whole ? 'ano' : 'mes'} onChange={(v) => setKey(v === 'ano' ? key.slice(0, 4) : key.length === 7 ? key : key === t.slice(0, 4) ? t.slice(0, 7) : key + '-12')} options={[['mes', 'Mês'], ['ano', 'Ano']]} />
        <div className="row nowrap pnav"><button className="icon-btn" onClick={() => step(-1)} aria-label="Anterior"><Icon name="left" /></button><b>{label}</b><button className="icon-btn" disabled={key >= now} onClick={() => step(1)} aria-label="Próximo"><Icon name="right" /></button></div></div>
      {!X ? <p className="muted">Juntando seus registros…</p> : !X.r.total ? <section className="card"><Empty icon="sparkle">Nenhum registro em {label}. Comece por <Link href="/">Hoje</Link> e a retrospectiva se forma aqui.</Empty></section> : <>
        <section className="card rhero"><div><h2>{whole ? `Seu ${key}${key === now && t.slice(5) < '12-31' ? ' até aqui' : ''}` : `Seu mês de ${MES[+key.slice(5) - 1]}`}</h2><p>{pl(X.r.dias.n, 'dia com registro', 'dias com registro')}{X.r.dias.streak > 1 ? `, ${X.r.dias.streak} seguidos na melhor fase` : ''}.</p></div><button className="btn" onClick={() => setPlay(true)}><Icon name="play" size={18} fill /> Ver retrospectiva</button></section>
        <DayMap r={X.r} k={key} />
        <Moments r={X.r} />
        <Areas X={X} />
        <Missing r={X.r} />
      </>}
      {play && slides.length > 0 && <Stories slides={slides} onClose={close} />}
    </div>
  );
}

/** Um quadradinho por dia: cor do humor ou, sem humor, a intensidade dos registros. */
function DayMap({ r, k }) {
  const t = today(), months = k.length === 4 ? Array.from({ length: 12 }, (_, i) => `${k}-${pad(i + 1)}`) : [k], M = r.dias;
  const cell = (d) => { const m = M.mood[d], n = M.mark[d]; return <i key={d} className={d > t ? 'fut' : ''} style={m ? { background: MOODC[m] } : n ? { background: `color-mix(in srgb, var(--pink-d) ${20 + Math.min(n, 5) * 12}%, var(--card))` } : undefined} />; };
  const moods = Object.keys(M.mood).length;
  return (
    <section className="card"><h3>{k.length === 4 ? 'O ano, dia por dia' : 'O mês, dia por dia'}</h3>
      <div className={'rmap' + (months.length > 1 ? '' : ' one')} role="img" aria-label={`${M.n} dias com registro, ${moods} com humor`}>{months.map((ym) => <div key={ym}>{months.length > 1 ? <small>{MESC[+ym.slice(5) - 1]}</small> : Array.from({ length: (parse(ym + '-01').getDay() + 6) % 7 }, (_, i) => <b key={i} />)}{Array.from({ length: daysInMonth(ym) }, (_, i) => cell(`${ym}-${pad(i + 1)}`))}</div>)}</div>
      <div className="rleg">{[1, 2, 3, 4, 5].map((v) => <span key={v}><i style={{ background: MOODC[v] }} />{MOODS[v]}</span>)}<span><i style={{ background: 'color-mix(in srgb, var(--pink-d) 50%, var(--card))' }} />Outros registros</span></div></section>
  );
}

function Moments({ r }) {
  const l = r.momentos;
  return (
    <section className="card"><h3>Dias especiais</h3>
      {!r.starred && <p className="muted small" style={{ marginTop: 4 }}>{l.length ? 'Escolhidos entre os seus dias ótimos. ' : ''}Para escolher você, toque na estrela <b>Guardar este dia</b> em <Link href="/">Hoje</Link>.</p>}
      {l.length > 0 && <div className="rmom">{l.map((m) => <Link key={m.day} href={`/planner?dia=${m.day}`}><time>{shortDate(m.day)}</time><span>{m.note || 'Dia guardado, sem frase'}</span>{m.mood ? <Face v={m.mood} size={24} /> : null}</Link>)}</div>}
      {r.fotos.length > 0 && <div className="rpics">{r.fotos.slice(0, 9).map((p) => <Img key={p} path={p} alt="Foto publicada no perfil" />)}</div>}
    </section>
  );
}

/** Frases por área: [área, número grande, legenda, detalhes[], número para comparar] */
function facts(r) {
  const o = [], add = (id, big, cap_, det, cmp) => { if (r.on[id]) o.push({ id, big, cap: cap_, det: det.filter(Boolean), cmp }); }, H = r.habitos, A = r.atividades, U = r.humor;
  add('humor', U.n ? fmt(U.avg) : fmt(r.humor.well.reduce((a, w) => a + w[1], 0) / (r.humor.well.length || 1)), U.n ? 'de 5, sua média de humor' : 'de 5, seu bem-estar médio', [U.n && `${pl(U.dist[4] + U.dist[5], 'dia bom ou ótimo', 'dias bons ou ótimos')} em ${U.n}`, U.best && `${r.from.slice(0, 7) === r.to.slice(0, 7) ? 'Melhor dia da semana' : 'Melhor mês'}: ${U.best}`, U.emotions[0] && `Emoção mais presente: ${U.emotions[0][0].toLowerCase()}`, U.factors[0] && `Nos dias bons aparece: ${U.factors.slice(0, 2).map((f) => f[0].toLowerCase()).join(' e ')}`, U.sleep && `Sono médio de ${fmt(U.sleep)} h`], U.avg);
  add('habitos', H.done.toLocaleString('pt-BR'), H.done === 1 ? 'hábito cumprido' : 'hábitos cumpridos', [H.top[0] && `Mais constante: ${H.top[0].name}, ${pl(H.top[0].days, 'dia', 'dias')}`, H.streak?.streak > 1 && `Maior sequência: ${H.streak.name}, ${H.streak.streak} dias seguidos`], H.done);
  add('atividades', String(A.n), A.n === 1 ? 'atividade física' : 'atividades físicas', [A.kinds.slice(0, 3).map(([k, n]) => `${actOf(k)[1]} ${n}×`).join(', '), A.minutes > 0 && `${hm(A.minutes)} em movimento`, A.km > 0 && `${fmt(A.km)} km percorridos`, A.weeks > 0 && `${pl(A.weeks, 'semana', 'semanas')} com todas as metas cumpridas`], A.n);
  add('agua', liters(r.agua.ml), 'de água', [`Meta batida em ${r.agua.goal} de ${pl(r.agua.days, 'dia', 'dias')}`], r.agua.ml);
  add('cabelo', String(r.cabelo.n), r.cabelo.n === 1 ? 'cuidado com o cabelo' : 'cuidados com o cabelo', [r.cabelo.kinds.map(([k, n]) => `${HAIR[k]?.[0] || k} ${n}×`).join(', ')], r.cabelo.n);
  const L = r.leitura; add('leitura', L.books.length ? String(L.books.length) : L.pages.toLocaleString('pt-BR'), L.books.length ? (L.books.length === 1 ? 'livro terminado' : 'livros terminados') : 'páginas lidas', [L.books.length > 0 && L.pages > 0 && `${pl(L.pages, 'página lida', 'páginas lidas')}`, L.books[0]?.rating > 0 ? `Preferido: ${L.books[0].title}, nota ${fmt(+L.books[0].rating)}` : L.top?.[0] && `Mais lido: ${L.top[0]}`], L.pages);
  const T = r.telas; add('telas', T.minutes ? hm(T.minutes) : String(T.done.length), T.minutes ? 'de filmes e séries' : 'títulos concluídos', [T.eps > 0 && pl(T.eps, 'episódio ou filme', 'episódios e filmes'), T.top?.[0] && `Mais assistido: ${T.top[0]}`, T.minutes > 0 && T.done.length > 0 && pl(T.done.length, 'título concluído', 'títulos concluídos')], T.minutes);
  const S = r.estudos; add('estudos', hm(S.minutes), 'de estudo', [S.top?.[0] && `Matéria principal: ${S.top[0]}, ${hm(S.top[1])}`], S.minutes);
  add('tarefas', String(r.tarefas.done), r.tarefas.done === 1 ? 'tarefa concluída' : 'tarefas concluídas', [r.tarefas.moved > 0 && `${pl(r.tarefas.moved, 'foi remarcada', 'foram remarcadas')} e saiu do papel`.replace('foram remarcadas e saiu', 'foram remarcadas e saíram')], r.tarefas.done);
  add('diario', String(r.diario.n), r.diario.n === 1 ? 'dia no diário' : 'dias no diário', [], r.diario.n);
  const F = r.alimentacao; add('alimentacao', String(F.n), F.n === 1 ? 'besteira registrada' : 'besteiras registradas', [F.kinds[0] && `Mais frequente: ${foodOf(F.kinds[0][0])[1].toLowerCase()}, ${F.kinds[0][1]}×`, F.reasons[0] && `Motivo mais comum: ${F.reasons[0][0].toLowerCase()}`], F.n);
  const B = r.corpo; add('corpo', B.last ? `${fmt(B.last)} kg` : String(B.n), B.last ? 'último peso' : 'registros de medidas', [B.first && `Começou em ${fmt(B.first)} kg`], null);
  return o;
}
const SHOW = { agua: (v) => liters(v), telas: hm, estudos: hm, humor: (v) => fmt(v), leitura: (v) => pl(v, 'página', 'páginas') };

function Areas({ X }) {
  const { r, prev } = X, P = Object.fromEntries(facts(prev).map((f) => [f.id, f.cmp])), when = r.from.slice(0, 7) === r.to.slice(0, 7) ? MES[+prev.from.slice(5, 7) - 1] : prev.from.slice(0, 4);
  return (
    <div className="rgrid">{facts(r).map((f) => { const [l, i, c, h] = AREAS[f.id], old = P[f.id]; return (
      <Link key={f.id} href={h} className="card rfact" style={{ '--tc': c }}><span className="rl"><Icon name={i} size={18} />{l}</span><strong>{f.big}</strong><em>{f.cap}</em>{f.det.map((d) => <p key={d}>{d}</p>)}{old ? <small>Em {when}: {(SHOW[f.id] || ((v) => v.toLocaleString('pt-BR')))(old)}</small> : null}</Link>); })}
      {r.metas.total > 0 && <Link href="/metas" className="card rfact" style={{ '--tc': '#5cbf8f' }}><span className="rl"><Icon name="target" size={18} />Metas do ano</span><strong>{r.metas.done.length}/{r.metas.total}</strong><em>concluídas</em>{r.metas.done.slice(0, 4).map((g) => <p key={g}>{g}</p>)}</Link>}
      {r.desejos.length > 0 && <Link href="/desejos" className="card rfact" style={{ '--tc': '#ff6fa0' }}><span className="rl"><Icon name="heart" size={18} />Desejos</span><strong>{r.desejos.length}</strong><em>{r.desejos.length === 1 ? 'conquistado' : 'conquistados'}</em>{r.desejos.slice(0, 4).map((g) => <p key={g}>{g}</p>)}</Link>}</div>
  );
}
function Missing({ r }) {
  const l = Object.keys(AREAS).filter((a) => !r.on[a]);
  if (!l.length || r.to < today()) return null;
  return <section className="card rmiss"><h3>Ainda de fora</h3><p className="muted small" style={{ marginTop: 4 }}>Registre nestas áreas para elas entrarem também.</p><div className="chips" style={{ marginTop: 10 }}>{l.map((a) => <Link key={a} href={AREAS[a][3]} className="chip"><Icon name={AREAS[a][1]} size={14} />{AREAS[a][0]}</Link>)}</div></section>;
}

/* ---------- em tela cheia, uma parte por vez ---------- */
function buildSlides({ r, note }, key, profile) {
  const whole = key.length === 4, label = whole ? key : cap(ymLabel(key)), F = Object.fromEntries(facts(r).map((f) => [f.id, f])), who = profile?.nickname || profile?.name, o = [];
  o.push({ id: 'abre', color: 'var(--pink)', body: <><p className="s-k">{who ? `${who}, este foi o seu` : 'Este foi o seu'}</p><h2 className="s-xl">{label}</h2>{whole && note.word && <p className="s-p">Sua palavra do ano: <b>{note.word}</b></p>}<p className="s-p">{pl(r.dias.n, 'dia com registro', 'dias com registro')}{r.dias.streak > 1 ? `. Na melhor fase, ${r.dias.streak} dias seguidos.` : '.'}</p></> });
  const area = (id, extra) => { const f = F[id]; if (f) o.push({ id, color: AREAS[id][2], body: <><p className="s-k"><Icon name={AREAS[id][1]} size={22} /> {AREAS[id][0]}</p><h2 className="s-xl">{f.big}</h2><p className="s-cap">{f.cap}</p>{extra}<div className="s-det">{f.det.map((d) => <p key={d}>{d}</p>)}</div></> }); };
  const max = Math.max(...r.humor.dist, 1);
  area('humor', r.humor.n > 0 && <div className="s-faces">{[1, 2, 3, 4, 5].map((v) => <div key={v}><b>{r.humor.dist[v]}</b><i style={{ height: 8 + (r.humor.dist[v] / max) * 92, background: MOODC[v] }} /><Face v={v} size={38} /></div>)}</div>);
  area('habitos', r.habitos.top.length > 1 && <div className="s-bars">{r.habitos.top.map((h) => <div key={h.name}><span>{h.name}</span><i style={{ width: `${(h.days / r.habitos.top[0].days) * 100}%` }} /><b>{h.days}</b></div>)}</div>);
  area('atividades'); area('agua'); area('cabelo');
  area('leitura', r.leitura.books.length > 0 && <div className="s-cov">{r.leitura.books.slice(0, 4).map((b) => <Cover key={b.id} path={b.cover_path} title={b.title} />)}</div>);
  area('telas', r.telas.done.length > 0 && <div className="s-cov">{r.telas.done.slice(0, 4).map((b) => <Cover key={b.id} path={b.cover_path} title={b.title} />)}</div>);
  area('estudos'); area('tarefas');
  const won = [...r.metas.done, ...r.desejos];
  if (won.length) o.push({ id: 'conquistas', color: '#5cbf8f', body: <><p className="s-k"><Icon name="target" size={22} /> Conquistas</p><h2 className="s-xl">{won.length}</h2><p className="s-cap">{won.length === 1 ? 'coisa que você queria e conseguiu' : 'coisas que você queria e conseguiu'}</p><div className="s-det">{won.slice(0, 6).map((w) => <p key={w}>{w}</p>)}</div></> });
  if (r.momentos.length) { const l = r.momentos.filter((m) => m.note), n = l.length > 4 ? [0, 1, 2, 3].map((i) => l[Math.round((i * (l.length - 1)) / 3)]) : l; if (n.length) o.push({ id: 'momentos', color: '#e0a92e', body: <><p className="s-k"><Icon name="star" size={22} /> Dias especiais</p><div className="s-mom">{n.map((m) => <blockquote key={m.day}><time>{shortDate(m.day)}</time>{m.note}</blockquote>)}</div></> }); }
  const top = ['habitos', 'atividades', 'leitura', 'telas', 'agua', 'cabelo', 'estudos', 'tarefas'].map((k) => F[k]).filter(Boolean).slice(0, 6).map((f) => ({ big: f.big, cap: f.cap, color: AREAS[f.id][2] }));
  o.push({ id: 'fim', color: 'var(--lilac)', share: { label, top, days: r.dias.n }, body: <><p className="s-k">Resumo</p><h2 className="s-lg">{label} em números</h2><div className="s-sum"><div><b>{r.dias.n}</b><span>{r.dias.n === 1 ? 'dia com registro' : 'dias com registro'}</span></div>{top.map((f) => <div key={f.cap}><b>{f.big}</b><span>{f.cap}</span></div>)}</div>{whole && note.feel && <p className="s-p">No começo você escreveu: “{note.feel}”</p>}</> });
  return o;
}

function Stories({ slides, onClose }) {
  const [i, setI] = useState(0), n = slides.length, s = slides[Math.min(i, n - 1)], box = useRef();
  const go = useCallback((d) => setI((x) => Math.max(0, Math.min(n - 1, x + d))), [n]);
  useEffect(() => {
    const back = document.activeElement; box.current?.focus(); document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; back?.focus?.(); };
  }, []);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, [go, onClose]);
  // direto no body: a animação da página prenderia a tela cheia dentro dela
  return createPortal(
    <div className="story" role="dialog" aria-modal="true" aria-label="Retrospectiva" tabIndex={-1} ref={box} style={{ '--tc': s.color }}>
      <div className="s-top"><div className="s-prog" aria-hidden="true">{slides.map((x, j) => <i key={x.id} className={j <= i ? 'on' : ''} />)}</div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="x" /></button></div>
      <div className="s-body" key={s.id} aria-live="polite" onClick={(e) => { if (!e.target.closest('button,a')) go(e.clientX < window.innerWidth * 0.3 ? -1 : 1); }}><div>{s.body}</div></div>
      <div className="s-nav"><button className="btn ghost" onClick={() => go(-1)} disabled={!i}>Voltar</button>{s.share ? <Share data={s.share} /> : <button className="btn" onClick={() => go(1)}>Continuar</button>}</div>
    </div>, document.body);
}

/** Imagem vertical do resumo, desenhada no aparelho. */
async function drawCard({ label, top, days }) {
  const css = getComputedStyle(document.documentElement), v = (k) => css.getPropertyValue(k).trim();
  const fam = (k) => v(k).replace(/var\((--[\w-]+)\)/g, (_, x) => getComputedStyle(document.body).getPropertyValue(x).trim() || v(x)) || 'system-ui', T = `${fam('--f-title')}, system-ui`, B = `${fam('--f-body')}, system-ui`;
  await document.fonts?.ready;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
  const text = (t, x, y, size, o = {}) => { let z = size; do { g.font = `${o.w || 700} ${z}px ${o.f || T}`; z -= 2; } while (g.measureText(t).width > (o.max || 900) && z > 24); g.fillStyle = o.c || v('--ink'); g.fillText(t, x, y); };
  g.fillStyle = v('--bg'); g.fillRect(0, 0, 1080, 1920); g.fillStyle = v('--pink'); g.fillRect(0, 0, 1080, 24);
  text('Minha retrospectiva', 90, 210, 44, { f: B, c: v('--mute') }); text(label, 90, 350, 132);
  text(`${days} ${days === 1 ? 'dia com registro' : 'dias com registro'}`, 90, 430, 44, { f: B, w: 600 });
  top.forEach((f, i) => { const x = 90 + (i % 2) * 465, y = 540 + Math.floor(i / 2) * 390; g.fillStyle = v('--card'); g.beginPath(); g.roundRect(x, y, 435, 350, 44); g.fill(); g.fillStyle = f.color; g.beginPath(); g.arc(x + 62, y + 66, 20, 0, 7); g.fill(); text(f.big, x + 42, y + 208, 96, { max: 350 });
    const w = f.cap.split(' '); let l = ''; const L = []; g.font = `600 36px ${B}`; w.forEach((q) => { if (g.measureText(l + q).width > 350) { L.push(l.trim()); l = ''; } l += q + ' '; }); L.push(l.trim()); L.slice(0, 2).forEach((q, j) => text(q, x + 42, y + 264 + j * 44, 36, { f: B, w: 600, c: v('--mute'), max: 350 })); });
  text('Meu Ano', 90, 1820, 44, { c: v('--mute') });
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
function Share({ data }) {
  const { toast } = useApp(), [blob, setBlob] = useState(null), key = JSON.stringify(data);
  // a imagem fica pronta antes do toque: o iPhone só abre o compartilhar logo após o toque
  useEffect(() => { let on = true; drawCard(JSON.parse(key)).then((b) => on && setBlob(b)).catch(() => on && toast('Não consegui montar a imagem.')); return () => { on = false; }; }, [key, toast]);
  const share = async () => {
    const f = new File([blob], `retrospectiva-${data.label.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return <button className="btn" onClick={share} disabled={!blob}>{blob ? 'Salvar ou compartilhar' : 'Preparando…'}</button>;
}
