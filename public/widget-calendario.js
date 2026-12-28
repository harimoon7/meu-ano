// Desenho do widget do Meu Ano. O mesmo arquivo roda no Scriptable e na prévia do app.
// Calendário e anéis são UMA imagem cada: o iOS dá pouca memória a widgets e deixa tudo preto
// quando há centenas de elementos.
module.exports = function (env, d, opt) {
  try { return draw(env, d, opt); } catch (e) {
    const w = new env.ListWidget(); w.backgroundColor = new env.Color("#ffffff"); const t = w.addText("Meu Ano: " + (e && e.message)); t.textColor = new env.Color("#4a2a3f"); t.font = env.Font.systemFont(12); return w;
  }
};
function draw(env, d, opt) {
  const { ListWidget, Color, Font, Size, Rect, DrawContext, LinearGradient, Point } = env, P = env.Path || Path;
  const S = d.style || { bg1: "#ffffff", bg2: "#fff0f5", text: "#4a2a3f", accent: "#c56d88", font: "redonda", scale: 1 };
  const NAMED = { serifa: ["Georgia", "Georgia-Bold"], mao: ["Noteworthy-Light", "Noteworthy-Bold"], maquina: ["Menlo-Regular", "Menlo-Bold"] };
  // ícones em grade 24x24: f = forma, s = linha, o = elipse, r = retângulo arredondado; com h na frente vira furo
  const G = {
    compromisso: [["r", 3, 4.5, 18, 17, 4], ["hr", 5.6, 10, 12.8, 8.8, 1.5], ["r", 6.5, 1.8, 2.8, 5, 1.4], ["r", 14.7, 1.8, 2.8, 5, 1.4], ["r", 8, 12.5, 3.5, 3.5, 1]],
    tarefa: [["o", 2, 2, 20, 20], ["hs", 2.8, 7.2, 12.4, 10.7, 15.8, 16.8, 8.8]],
    cabelo: [["r", 2.5, 4, 19, 6.5, 2], ["r", 2.5, 7, 2.2, 13, 1.1], ["r", 6.7, 7, 2.2, 13, 1.1], ["r", 10.9, 7, 2.2, 13, 1.1], ["r", 15.1, 7, 2.2, 13, 1.1], ["r", 19.3, 7, 2.2, 13, 1.1]],
    atividade: [["r", 1, 9, 3, 6, 1.2], ["r", 4.3, 5.5, 4, 13, 1.6], ["r", 8, 10.5, 8, 3, 0], ["r", 15.7, 5.5, 4, 13, 1.6], ["r", 20, 9, 3, 6, 1.2]],
    corrida: [["o", 13.5, 1.5, 5, 5], ["s", 3, 6.5, 9.5, 11, 7.8, 15, 9, 11.8, 14, 15.8, 16.8, 14.5, 22], ["s", 2.7, 10.5, 16, 8, 19.5, 3.5, 19.8], ["s", 2.4, 15, 9.5, 17.3, 12.3, 21, 12.3]],
    alimentacao: [["s", 1.9, 4, 3, 4, 8.5, 7, 11, 10, 8.5, 10, 3], ["s", 2.3, 7, 3, 7, 21], ["f", 18.5, 2, "Q", 13.5, 5, 13.7, 14, "L", 16.3, 14, 16.3, 22, 18.5, 22]],
    agua: [["f", 12, 1.5, "Q", 5, 10, 5, 15, "C", 5, 24.5, 19, 24.5, 19, 15, "Q", 19, 10, 12, 1.5]],
    habitos: [["f", 21, 3, "C", 9, 3, 3, 7, 4, 14, "C", 5, 21, 20, 23, 21, 3], ["s", 2, 3, 21.5, 7, 16], ["hs", 1.5, 7, 16, 14, 9.5]],
    humor: [["o", 2, 2, 20, 20], ["ho", 6.7, 7.3, 3.2, 3.7], ["ho", 14.1, 7.3, 3.2, 3.7], ["hf", 6.5, 13.3, 17.5, 13.3, "C", 17, 20, 7, 20, 6.5, 13.3]],
    diario: [["f", 4, 15.5, 15, 4.5, 19.5, 9, 8.5, 20, 3, 21], ["f", 16.3, 3.2, 18, 1.7, 22.3, 6, 20.8, 7.7]],
    leitura: [["f", 1.5, 5, "Q", 7, 2.5, 11.3, 6, "L", 11.3, 20.5, "Q", 7, 17, 1.5, 19.5], ["f", 22.5, 5, "Q", 17, 2.5, 12.7, 6, "L", 12.7, 20.5, "Q", 17, 17, 22.5, 19.5]],
    telas: [["r", 1.5, 3.5, 21, 14, 3], ["r", 7, 19, 10, 2.3, 1.1]],
    estudo: [["f", 12, 3, 0.8, 9, 12, 15, 23.2, 9], ["f", 5, 13, 12, 16.8, 19, 13, 19, 17.5, "Q", 12, 22.5, 5, 17.5]],
  };
  const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => ("0" + Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16)).slice(-2)).join(""), BG = mix(S.bg1, S.bg2, 0.4);
  const lum = (h) => { const v = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const AC = ratio(S.accent, BG) >= 2.4 ? S.accent : S.text, weak = ratio(S.text, BG) < 5; // destaque claro demais para letras: usa a cor do texto
  const col = (h, a) => new Color(h, a === undefined ? 1 : weak && h === S.text && a > 0.2 ? 1 - (1 - a) * 0.5 : a);
  // medidas do widget em cada iPhone (largura do médio/grande, lado do pequeno, altura do grande)
  const sw = opt.screen || 390, M = sw <= 320 ? [292, 141, 311] : sw <= 375 ? (opt.screenH && opt.screenH <= 667 ? [321, 148, 324] : [329, 155, 345]) : sw <= 402 ? [338, 158, 354] : sw <= 414 ? [360, 169, 379] : [364, 170, 382];
  const fam = opt.family, PAD = 14, W = (fam === "small" ? M[1] : M[0]) - PAD * 2, H = (fam === "large" ? M[2] : M[1]) - PAD * 2, only = opt.only || "", k = (S.scale || 1);
  const font = (n, b) => { const f = NAMED[S.font]; n = Math.round(n * k * 10) / 10; return f ? new Font(f[b ? 1 : 0], n) : S.font === "padrao" ? (b ? Font.boldSystemFont(n) : Font.mediumSystemFont(n)) : b ? Font.boldRoundedSystemFont(n) : Font.mediumRoundedSystemFont(n); };
  const text = (p, t, n, o) => { o = o || {}; const x = p.addText(String(t)); x.font = font(n, o.b); x.textColor = col(o.c || S.text, o.a); x.lineLimit = o.lines || 1; x.minimumScaleFactor = o.min || 0.7; return x; };
  const row = (p, w, h) => { const s = p.addStack(); s.layoutHorizontally(); s.centerAlignContent(); if (w || h) s.size = new Size(w || 0, h || 0); return s; };
  const box = (p, w, h) => { const s = p.addStack(); s.layoutVertically(); if (w || h) s.size = new Size(w || 0, h || 0); return s; };
  // desenho em imagem
  const canvas = (w, h) => { const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true; return c; };
  const shape = (c, p, color) => { c.addPath(p); c.setFillColor(color); c.fillPath(); };
  const rr = (c, x, y, w, h, r, color) => { const p = new P(); p.addRoundedRect(new Rect(x, y, w, h), r, r); shape(c, p, color); };
  function glyph(c, name, x, y, n, color, hole) {
    const u = n / 24, pt = (a, b) => new Point(x + a * u, y + b * u);
    (G[name] || [["o", 3, 3, 18, 18]]).forEach((g) => {
      const cut = g[0].length > 1, t = cut ? g[0][1] : g[0], q = cut ? hole : color, a = g.slice(1);
      if (t === "o") { c.setFillColor(q); c.fillEllipse(new Rect(x + a[0] * u, y + a[1] * u, a[2] * u, a[3] * u)); return; }
      if (t === "r") { rr(c, x + a[0] * u, y + a[1] * u, a[2] * u, a[3] * u, Math.min(a[4], a[2] / 2, a[3] / 2) * u, q); return; }
      const p = new P();
      if (t === "s") {
        const lw = a[0] * u; c.setFillColor(q);
        for (let i = 1; i < a.length; i += 2) { const o = pt(a[i], a[i + 1]); if (i === 1) p.move(o); else p.addLine(o); c.fillEllipse(new Rect(o.x - lw / 2, o.y - lw / 2, lw, lw)); }
        c.addPath(p); c.setStrokeColor(q); c.setLineWidth(lw); c.strokePath(); return;
      }
      p.move(pt(a[0], a[1])); let m = "L", i = 2;
      while (i < a.length) {
        if (typeof a[i] === "string") { m = a[i++]; continue; }
        if (m === "L") { p.addLine(pt(a[i], a[i + 1])); i += 2; } else if (m === "Q") { p.addQuadCurve(pt(a[i + 2], a[i + 3]), pt(a[i], a[i + 1])); i += 4; } else { p.addCurve(pt(a[i + 4], a[i + 5]), pt(a[i], a[i + 1]), pt(a[i + 2], a[i + 3])); i += 6; }
      }
      p.closeSubpath(); shape(c, p, q);
    });
  }
  const label = (c, t, x, y, w, n, o) => { o = o || {}; c.setFont(font(n, o.b)); c.setTextColor(col(o.c || S.text, o.a)); c.setTextAlignedCenter(); c.drawTextInRect(String(t), new Rect(x, y, w, n * k * 1.35)); };
  const icon = (p, name, n, c, a) => { const x = canvas(n, n); glyph(x, name, 0, 0, n, col(a === undefined ? c : mix(BG, c, a)), col(BG)); const i = p.addImage(x.getImage()); i.imageSize = new Size(n, n); return i; };
  const put = (p, c, w, h) => { const s = row(p, w, h); s.backgroundImage = c.getImage(); return s; };
  const link = (s, path) => { if (opt.app) s.url = opt.app + path; };

  function ringAt(c, x, y, q, it) { // anel de progresso com o ícone no meio
    const lw = q * 0.115, r = (q - lw) / 2, light = mix(BG, it.color, 0.16), v = Math.min(1, it.p || 0); c.setFillColor(col(light)); c.fillEllipse(new Rect(x, y, q, q));
    if (v > 0) { c.setFillColor(col(it.color)); const n = Math.max(1, Math.round(90 * v)); for (let i = 0; i <= n; i++) { const a = (i / n) * v * 2 * Math.PI - Math.PI / 2; c.fillEllipse(new Rect(x + q / 2 + r * Math.cos(a) - lw / 2, y + q / 2 + r * Math.sin(a) - lw / 2, lw, lw)); } }
    const g = q * 0.44; glyph(c, it.icon, x + (q - g) / 2, y + (q - g) / 2, g, col(it.color), col(light));
  }
  function ring(p, size, it) { const c = canvas(size, size); ringAt(c, 0, 0, size, it); const s = put(p, c, size, size); s.addSpacer(); link(s, it.path); }
  function rings(p, items, width, size) { // anéis com o valor embaixo
    const h = Math.ceil(size + 3 + 10.5 * k * 1.3), w = width / items.length, c = canvas(width, h);
    items.forEach((it, i) => { ringAt(c, i * w + (w - size) / 2, 0, size, it); label(c, it.short, i * w - 4, size + 2, w + 8, it.short.length > 5 ? 9.5 : 10.5, { b: true }); });
    const r = put(p, c, width, h); items.forEach((it) => { const b = row(r, w, h); b.addSpacer(); link(b, it.path); });
  }
  function events(p, list, n, width, o) {
    o = o || {};
    if (!list.length) { text(p, "Nada marcado nos próximos dias", 11.5, { a: 0.65, lines: 2 }); return; }
    list.slice(0, n).forEach((e, i) => {
      if (i) p.addSpacer(o.gap || 5);
      const r = row(p, width, 0); link(r, "/planner?dia=" + e.day); icon(r, e.icon, 12, e.color); r.addSpacer(6);
      if (o.two) { const b = box(r); text(b, e.title, 12, { b: true }); text(b, e.when, 10.5, { a: 0.7 }); } else { text(r, e.when, 11.5, { b: true, c: e.today ? AC : S.text, min: 0.9 }); r.addSpacer(5); text(r, e.title, 11.5); }
      r.addSpacer();
    });
  }
  const DOW = ["S", "T", "Q", "Q", "S", "S", "D"];
  function month(p, width, height, mini) {
    const weeks = d.cal.weeks, c = canvas(width, height), cw = width / 7, hh = mini ? 14 : 17, ch = (height - hh) / weeks.length, n = mini ? 10 : 12, line = n * k * 1.2, ph = Math.max(line, mini ? 13 : 16);
    DOW.forEach((x, i) => label(c, x, i * cw, 0, cw, mini ? 9 : 10.5, { b: true, a: i > 4 ? 0.45 : 0.6 }));
    weeks.forEach((wk, j) => wk.forEach((x, i) => {
      if (!x) return; const X = i * cw, Y = hh + j * ch;
      if (x.today) { const pw = mini ? 18 : 24; rr(c, X + (cw - pw) / 2, Y, pw, ph, ph / 2, col(S.accent)); }
      label(c, x.n, X, Y + (ph - line) / 2, cw, n, { b: x.today || x.icons.length > 0, c: x.today ? d.onAccent : S.text, a: x.today ? 1 : x.out ? 0.3 : x.past ? 0.62 : 1 });
      const l = x.icons.slice(0, 3), z = mini ? 3 : Math.max(8, Math.min(11.5, ch - ph - 4)), gap = mini ? 1.5 : 2, y = Y + ph + (mini ? 1 : 2.5); let u = X + (cw - l.length * z - (l.length - 1) * gap) / 2;
      l.forEach((q) => { const ink = col(q.soft ? mix(BG, q.color, 0.5) : q.color); if (mini) { c.setFillColor(ink); c.fillEllipse(new Rect(u, y, z, z)); } else glyph(c, q.icon, u, y, z, ink, col(BG)); u += z + gap; });
    }));
    const s = put(p, c, width, height); s.addSpacer(); link(s, "/planner");
  }
  function week(p, width, height) {
    const wk = d.cal.weeks.find((w) => w.some((c) => c && c.today)) || d.cal.weeks[0], c = canvas(width, height), gap = 4.5, cw = (width - gap * 6) / 7;
    wk.forEach((x, i) => {
      if (!x) return; const X = i * (cw + gap), fg = x.today ? d.onAccent : S.text, bg = x.today ? S.accent : mix(BG, S.text, 0.06), f = x.past && !x.today ? 0.65 : 1; rr(c, X, 0, cw, height, 11, col(bg));
      label(c, DOW[i], X, 4, cw, 9.5, { b: true, c: fg, a: 0.75 * f }); label(c, x.n, X, 4 + 9.5 * k * 1.2, cw, 14, { b: true, c: fg, a: f });
      const top = 7 + 23.5 * k * 1.2, l = x.icons.slice(0, 4), z = Math.min(11, (height - top - 6) / 2), y0 = l.length > 2 ? top : top + z / 2;
      l.forEach((q, j) => { const m = Math.min(2, l.length - (j > 1 ? 2 : 0)), tw = m * z + (m - 1) * 3; glyph(c, q.icon, X + (cw - tw) / 2 + (j % 2) * (z + 3), y0 + (j > 1 ? z + 2 : 0), z, col(x.today ? d.onAccent : q.soft ? mix(bg, q.color, 0.55) : q.color), col(bg)); });
    });
    const s = put(p, c, width, height); wk.forEach((x, i) => { if (i) s.addSpacer(gap); const b = row(s, cw, height); b.addSpacer(); if (x) link(b, "/planner?dia=" + x.day); });
  }

  const w = new ListWidget(); w.backgroundColor = col(S.bg1);
  if (S.bg1 !== S.bg2) { const g = new LinearGradient(); g.colors = [col(S.bg1), col(S.bg2)]; g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(0.6, 1); w.backgroundGradient = g; }
  w.setPadding(PAD, PAD, PAD, PAD); if (opt.app) w.url = opt.app + "/planner"; w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  if (d.error) { text(w, "Meu Ano", 15, { b: true, c: AC }); w.addSpacer(6); text(w, d.error, 12, { lines: 4 }); return w; }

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
    const h = row(w, W, 0); text(h, d.today.n, 34, { b: true, c: AC }); h.addSpacer(7); const b = box(h); text(b, d.today.dow, 12.5, { b: true }); text(b, d.today.month, 11, { a: 0.7 }); h.addSpacer();
    w.addSpacer(); events(w, d.next, 1, W, { two: true }); w.addSpacer(); if (stats.length) rings(w, stats.slice(0, 3), W, 27); return w;
  }
  if (fam === "medium") {
    if ((only || d.medium) === "semana") {
      const h = row(w, W, 17); text(h, d.today.long, 13, { b: true, c: AC }); h.addSpacer(); stats.slice(0, 3).forEach((s, i) => { if (i) h.addSpacer(9); icon(h, s.icon, 11, s.color); h.addSpacer(3); text(h, s.short, 11, { b: true }); });
      w.addSpacer(6); week(w, W, 66 * Math.min(1, H / 130)); w.addSpacer(7); events(w, d.next, 2, W, { gap: 3 }); w.addSpacer(); return w;
    }
    const r = row(w, W, H); r.topAlignContent(); const lw = Math.floor(W * 0.46), rw = W - lw - 14, l = box(r, lw, H); const t = row(l, lw, 16); text(t, d.cal.title, 12.5, { b: true, c: AC }); t.addSpacer(); l.addSpacer(2); month(l, lw, H - 18, true);
    r.addSpacer(14); const x = box(r, rw, H); if (stats.length) { rings(x, stats.slice(0, 4), rw, 28); x.addSpacer(8); } events(x, d.next, 4, rw, { gap: 4 }); x.addSpacer(); return w;
  }
  const h = row(w, W, 22); text(h, d.cal.title, 17, { b: true, c: AC }); h.addSpacer(); text(h, d.today.long, 11.5, { a: 0.7 }); w.addSpacer(4);
  const foot = (stats.length ? 48 : 0) + 58; month(w, W, H - 26 - foot, false);
  w.addSpacer(4); const ln = row(w, W, 1); ln.backgroundColor = col(S.text, 0.12); ln.addSpacer(); w.addSpacer(7);
  if (stats.length) { rings(w, stats.slice(0, 5), W, 28); w.addSpacer(6); }
  events(w, d.next, 3, W, { gap: 3 }); w.addSpacer(); return w;
}
