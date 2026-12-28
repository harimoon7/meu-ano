// Desenho do widget do Meu Ano. O mesmo arquivo roda no Scriptable e na prévia do app.
module.exports = function (env, d, opt) {
  const { ListWidget, Color, Font, Size, Rect, DrawContext, SFSymbol, LinearGradient, Point } = env;
  const S = d.style || { bg1: "#ffffff", bg2: "#fff0f5", text: "#4a2a3f", accent: "#c56d88", font: "redonda", scale: 1 };
  const NAMED = { serifa: ["Georgia", "Georgia-Bold"], mao: ["Noteworthy-Light", "Noteworthy-Bold"], maquina: ["Menlo-Regular", "Menlo-Bold"] };
  const SYM = {
    compromisso: ["calendar"], tarefa: ["checkmark.circle.fill"], cabelo: ["comb.fill", "scissors"], atividade: ["dumbbell.fill", "figure.walk", "flame.fill"], corrida: ["figure.run", "figure.walk", "flame.fill"],
    alimentacao: ["fork.knife", "cart.fill"], agua: ["drop.fill"], habitos: ["leaf.fill"], humor: ["face.smiling.fill", "face.smiling"], diario: ["pencil"], leitura: ["book.fill"], telas: ["tv.fill"], estudo: ["graduationcap.fill", "studentdesk"], feito: ["checkmark"],
  };
  const col = (h, a) => new Color(h, a === undefined ? 1 : a);
  // medidas do widget em cada iPhone (largura do médio/grande, lado do pequeno, altura do grande)
  const sw = opt.screen || 390, M = sw <= 320 ? [292, 141, 311] : sw <= 375 ? (opt.screenH && opt.screenH <= 667 ? [321, 148, 324] : [329, 155, 345]) : sw <= 402 ? [338, 158, 354] : sw <= 414 ? [360, 169, 379] : [364, 170, 382];
  const fam = opt.family, PAD = 14, W = (fam === "small" ? M[1] : M[0]) - PAD * 2, H = (fam === "large" ? M[2] : M[1]) - PAD * 2, only = opt.only || "", k = (S.scale || 1);
  const font = (n, b) => { const f = NAMED[S.font]; n = Math.round(n * k * 10) / 10; return f ? new Font(f[b ? 1 : 0], n) : S.font === "padrao" ? (b ? Font.boldSystemFont(n) : Font.mediumSystemFont(n)) : b ? Font.boldRoundedSystemFont(n) : Font.mediumRoundedSystemFont(n); };
  const text = (p, t, n, o) => { o = o || {}; const x = p.addText(String(t)); x.font = font(n, o.b); x.textColor = col(o.c || S.text, o.a); x.lineLimit = o.lines || 1; x.minimumScaleFactor = o.min || 0.7; return x; };
  const row = (p, w, h) => { const s = p.addStack(); s.layoutHorizontally(); s.centerAlignContent(); if (w || h) s.size = new Size(w || 0, h || 0); return s; };
  const box = (p, w, h) => { const s = p.addStack(); s.layoutVertically(); if (w || h) s.size = new Size(w || 0, h || 0); return s; };
  const icon = (p, name, n, c, a) => { let s = null; for (const q of SYM[name] || ["circle.fill"]) { s = SFSymbol.named(q); if (s) break; } if (!s) return; s.applyFont(Font.systemFont(n)); const i = p.addImage(s.image); i.imageSize = new Size(n, n); i.tintColor = col(c, a); i.resizable = true; return i; };
  const link = (s, path) => { if (opt.app) s.url = opt.app + path; };

  function ring(p, size, it) { // anel de progresso com o ícone no meio
    const q = size * 3, lw = q * 0.115, c = new DrawContext(); c.size = new Size(q, q); c.opaque = false; c.respectScreenScale = false;
    const dot = (g) => { const r = (q - lw) / 2, a = g * 2 * Math.PI - Math.PI / 2; c.fillEllipse(new Rect(q / 2 + r * Math.cos(a) - lw / 2, q / 2 + r * Math.sin(a) - lw / 2, lw, lw)); };
    c.setFillColor(col(it.color, 0.16)); c.fillEllipse(new Rect(0, 0, q, q));
    const v = it.p === null || it.p === undefined ? 0 : Math.min(1, it.p);
    if (v > 0) { c.setFillColor(col(it.color)); const n = Math.max(1, Math.round(120 * v)); for (let i = 0; i <= n; i++) dot((i / n) * v); }
    const s = row(p, size, size); s.backgroundImage = c.getImage(); s.addSpacer(); icon(s, it.icon, size * 0.42, it.color); s.addSpacer(); link(s, it.path);
  }
  function rings(p, items, width, size) { // anel com o valor embaixo
    const r = row(p, width, 0); r.topAlignContent();
    items.forEach((it, i) => { if (i) r.addSpacer(); const w = Math.floor(width / items.length) - 2, b = box(r, w, 0); const a = row(b, w, size); a.addSpacer(); ring(a, size, it); a.addSpacer(); b.addSpacer(2); const t = row(b, w, 0); t.addSpacer(); text(t, it.short, 10.5, { b: true, min: 0.6 }); t.addSpacer(); });
  }
  function events(p, list, n, width, o) {
    o = o || {};
    if (!list.length) { text(p, "Nada marcado nos próximos dias", 11.5, { a: 0.65, lines: 2 }); return; }
    list.slice(0, n).forEach((e, i) => {
      if (i) p.addSpacer(o.gap || 5);
      const r = row(p, width, 0); link(r, "/planner?dia=" + e.day); icon(r, e.icon, 12, e.color); r.addSpacer(6);
      if (o.two) { const b = box(r); text(b, e.title, 12, { b: true }); text(b, e.when, 10.5, { a: 0.7 }); } else { text(r, e.when, 11.5, { b: true, c: e.today ? S.accent : S.text, min: 0.9 }); r.addSpacer(5); text(r, e.title, 11.5); }
      r.addSpacer();
    });
  }
  const DOW = ["S", "T", "Q", "Q", "S", "S", "D"];
  function month(p, width, height, mini) {
    const weeks = d.cal.weeks, cw = Math.floor(width / 7), hh = mini ? 13 : 15, ch = Math.floor((height - hh) / weeks.length);
    const h = row(p, cw * 7, hh); DOW.forEach((x, i) => { const c = row(h, cw, hh); c.addSpacer(); text(c, x, mini ? 9 : 10.5, { b: true, a: i > 4 ? 0.45 : 0.6 }); c.addSpacer(); });
    weeks.forEach((wk) => {
      const r = row(p, cw * 7, ch);
      wk.forEach((c) => {
        const cell = box(r, cw, ch); if (!c) { cell.addSpacer(); return; }
        const ns = mini ? Math.min(ch - 4, 14) : 17, a = row(cell, cw, ns); a.addSpacer(); const n = row(a, mini ? ns + 4 : 22, ns); n.cornerRadius = ns / 2; if (c.today) n.backgroundColor = col(S.accent);
        n.addSpacer(); text(n, c.n, mini ? 10 : 12, { b: c.today || c.icons.length > 0, c: c.today ? d.onAccent : S.text, a: c.today ? 1 : c.out ? 0.3 : c.past ? 0.62 : 1 }); n.addSpacer(); a.addSpacer();
        cell.addSpacer(mini ? 1 : 2);
        const z = Math.max(8, Math.min(11, ch - 20)), b = row(cell, cw, mini ? 3 : z); b.addSpacer(); c.icons.slice(0, 3).forEach((x, i) => { if (i) b.addSpacer(mini ? 1.5 : 2); if (mini) { const q = row(b, 3, 3); q.backgroundColor = col(x.color); q.cornerRadius = 1.5; q.addSpacer(); } else icon(b, x.icon, z, x.color, x.soft ? 0.5 : 1); }); b.addSpacer();
        cell.addSpacer(); if (!mini) link(cell, "/planner?dia=" + c.day);
      });
    });
  }
  function week(p, width, height) {
    const wk = d.cal.weeks.find((w) => w.some((c) => c && c.today)) || d.cal.weeks[0], cw = Math.floor(width / 7), r = row(p, cw * 7, height);
    wk.forEach((c, i) => {
      const w = cw - 4; if (i) r.addSpacer(); const cell = box(r, w, height); if (!c) { cell.addSpacer(); return; }
      cell.cornerRadius = 11; cell.backgroundColor = c.today ? col(S.accent) : col(S.text, 0.055); link(cell, "/planner?dia=" + c.day); const fg = c.today ? d.onAccent : S.text;
      cell.addSpacer(5); [[DOW[i], 9.5, 0.75], [c.n, 14, 1]].forEach(([t, n, a]) => { const q = row(cell, w, 0); q.addSpacer(); text(q, t, n, { b: true, c: fg, a: a * (c.past && !c.today ? 0.65 : 1) }); q.addSpacer(); });
      cell.addSpacer(3); for (let j = 0; j < 4; j += 2) { const q = row(cell, w, 12); q.addSpacer(); c.icons.slice(j, j + 2).forEach((x, z) => { if (z) q.addSpacer(3); icon(q, x.icon, 10.5, c.today ? d.onAccent : x.color, x.soft && !c.today ? 0.55 : 1); }); q.addSpacer(); }
      cell.addSpacer();
    });
  }

  const w = new ListWidget(), g = new LinearGradient(); g.colors = [col(S.bg1), col(S.bg2)]; g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(0.6, 1); w.backgroundGradient = g;
  w.setPadding(PAD, PAD, PAD, PAD); if (opt.app) w.url = opt.app + "/planner"; w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  if (d.error) { text(w, "Meu Ano", 15, { b: true, c: S.accent }); w.addSpacer(6); text(w, d.error, 12, { lines: 4 }); return w; }

  const one = d.stats.find((s) => s.id === only);
  if (one) { // um assunto só
    const list = one.lines || [], big = fam === "small" ? 62 : Math.min(84, H * 0.7), r = row(w, W, 0); if (fam === "small") r.addSpacer(); ring(r, big, one);
    if (fam === "small") { r.addSpacer(); w.addSpacer(8); [[one.value, 15, 1], [one.title, 11.5, 0.7]].forEach(([t, n, a]) => { const q = row(w, W, 0); q.addSpacer(); text(q, t, n, { b: a === 1, a }); q.addSpacer(); }); return w; }
    r.addSpacer(16); const b = box(r); text(b, one.title, 12, { a: 0.7 }); text(b, one.value, 20, { b: true }); if (fam === "medium") list.slice(0, 3).forEach((l) => { b.addSpacer(2); text(b, (l.done ? "✓ " : "○ ") + l.t, 11.5, { a: l.done ? 0.6 : 1 }); }); r.addSpacer();
    if (fam === "large") { w.addSpacer(14); list.slice(0, 11).forEach((l) => { text(w, (l.done ? "✓ " : "○ ") + l.t, 13, { a: l.done ? 0.6 : 1 }); w.addSpacer(4); }); w.addSpacer(); }
    return w;
  }
  const stats = d.items.map((i) => d.stats.find((s) => s.id === i)).filter(Boolean);
  if (fam === "small") {
    const h = row(w, W, 0); text(h, d.today.n, 34, { b: true, c: S.accent }); h.addSpacer(7); const b = box(h); text(b, d.today.dow, 12.5, { b: true }); text(b, d.today.month, 11, { a: 0.7 }); h.addSpacer();
    w.addSpacer(); events(w, d.next, 1, W, { two: true }); w.addSpacer(); if (stats.length) rings(w, stats.slice(0, 3), W, 27); return w;
  }
  if (fam === "medium") {
    if ((only || d.medium) === "semana") {
      const h = row(w, W, 17); text(h, d.today.long, 13, { b: true, c: S.accent }); h.addSpacer(); stats.slice(0, 3).forEach((s, i) => { if (i) h.addSpacer(9); icon(h, s.icon, 11, s.color); h.addSpacer(3); text(h, s.short, 11, { b: true }); });
      w.addSpacer(6); week(w, W, 66 * Math.min(1, H / 130)); w.addSpacer(7); events(w, d.next, 2, W, { gap: 3 }); w.addSpacer(); return w;
    }
    const r = row(w, W, H); r.topAlignContent(); const lw = Math.floor(W * 0.46), rw = W - lw - 14, l = box(r, lw, H); const t = row(l, lw, 16); text(t, d.cal.title, 12.5, { b: true, c: S.accent }); t.addSpacer(); l.addSpacer(2); month(l, lw, H - 18, true);
    r.addSpacer(14); const x = box(r, rw, H); if (stats.length) { rings(x, stats.slice(0, 4), rw, 28); x.addSpacer(8); } events(x, d.next, 4, rw, { gap: 4 }); x.addSpacer(); return w;
  }
  const h = row(w, W, 22); text(h, d.cal.title, 17, { b: true, c: S.accent }); h.addSpacer(); text(h, d.today.long, 11.5, { a: 0.7 }); w.addSpacer(4);
  const foot = (stats.length ? 48 : 0) + 58; month(w, W, H - 26 - foot, false);
  w.addSpacer(4); const ln = row(w, W, 1); ln.backgroundColor = col(S.text, 0.12); ln.addSpacer(); w.addSpacer(7);
  if (stats.length) { rings(w, stats.slice(0, 5), W, 28); w.addSpacer(6); }
  events(w, d.next, 3, W, { gap: 3 }); w.addSpacer(); return w;
};
