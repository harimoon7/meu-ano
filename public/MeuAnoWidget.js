// Meu Ano: widget para a Tela de Início do iPhone (app Scriptable)
// O endereço abaixo é seu e secreto. Cores, letra e conteúdo você muda no app, em Widget.
const WIDGET_URL = "__URL__";
const APP_URL = WIDGET_URL.split("/api/")[0];
const FONTS = { redonda: null, padrao: null, serifa: ["Georgia", "Georgia-Bold"], mao: ["Noteworthy-Light", "Noteworthy-Bold"], maquina: ["Menlo-Regular", "Menlo-Bold"] };

let S = { bg1: "#ffd3e1", bg2: "#ece2ff", text: "#4a2a3f", accent: "#c56d88", font: "redonda", scale: 1 };
const family = config.widgetFamily || "medium";
const only = String(args.widgetParameter || "").trim().toLowerCase();

async function load() {
  const fm = FileManager.local(), file = fm.joinPath(fm.documentsDirectory(), "meu-ano.json");
  try {
    const req = new Request(WIDGET_URL + "&tz=" + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone));
    req.timeoutInterval = 15;
    const d = await req.loadJSON();
    if (!d.error) fm.writeString(file, JSON.stringify(d));
    return d;
  } catch (e) {
    // sem internet: mostra o último resumo de hoje
    if (fm.fileExists(file)) { const d = JSON.parse(fm.readString(file)); const n = new Date(), k = [n.getFullYear(), String(n.getMonth() + 1).padStart(2, "0"), String(n.getDate()).padStart(2, "0")].join("-"); if (d.date === k) return d; }
    return { error: "Sem conexão agora" };
  }
}
const col = (h, a) => new Color(h, a === undefined ? 1 : a);
function font(size, bold) {
  const n = size * (S.scale || 1), f = FONTS[S.font];
  if (f) return new Font(f[bold ? 1 : 0], n);
  if (S.font === "padrao") return bold ? Font.boldSystemFont(n) : Font.mediumSystemFont(n);
  return bold ? Font.boldRoundedSystemFont(n) : Font.mediumRoundedSystemFont(n);
}
function text(stack, t, size, o) {
  o = o || {};
  const x = stack.addText(String(t));
  x.font = font(size, o.bold); x.textColor = col(o.color || S.text, o.alpha); x.lineLimit = o.lines || 1; x.minimumScaleFactor = 0.75;
  return x;
}
function bar(p, width, height) {
  const c = new DrawContext(); c.size = new Size(width, height); c.opaque = false; c.respectScreenScale = true;
  const draw = (w, color) => { const a = new Path(); a.addRoundedRect(new Rect(0, 0, w, height), height / 2, height / 2); c.addPath(a); c.setFillColor(color); c.fillPath(); };
  draw(width, col(S.text, 0.14));
  if (p > 0) draw(Math.max(height, width * Math.min(1, p)), col(S.accent));
  return c.getImage();
}
function progress(stack, b, width) {
  const r = stack.addStack(); r.size = new Size(width, 0); r.centerAlignContent();
  text(r, b.title, 12, { bold: true }); r.addSpacer(4); text(r, b.value, 12, { alpha: 0.8 });
  if (b.p !== null) { stack.addSpacer(3); stack.addImage(bar(b.p, width, 6)).imageSize = new Size(width, 6); }
}
function lines(stack, b, max) {
  if (!b.lines.length) return text(stack, b.empty || "Nada marcado", 12, { alpha: 0.7 });
  b.lines.slice(0, max).forEach((l, i) => { if (i) stack.addSpacer(3); text(stack, (l.done ? "✓ " : "○ ") + l.t, 12, { alpha: l.done ? 0.6 : 1 }); });
  if (b.lines.length > max) { stack.addSpacer(2); text(stack, "+ " + (b.lines.length - max), 11, { alpha: 0.7 }); }
}
function column(parent, width) { const s = parent.addStack(); s.layoutVertically(); s.size = new Size(width, 0); return s; }

function build(d) {
  const w = new ListWidget();
  if (d.style) S = Object.assign(S, d.style);
  const g = new LinearGradient(); g.colors = [col(S.bg1), col(S.bg2)]; g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
  w.backgroundGradient = g; w.url = APP_URL; w.setPadding(14, 14, 14, 14); w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  if (d.error) { text(w, "Meu Ano", 15, { bold: true, color: S.accent }); w.addSpacer(6); text(w, d.error, 12, { lines: 3 }); return w; }

  const inner = family === "small" ? 126 : 300;
  const one = d.all.find((b) => b.id === only);
  if (one) { // parâmetro do widget: um assunto só
    text(w, one.title, 14, { bold: true, color: S.accent }); w.addSpacer(4); text(w, one.value, family === "small" ? 22 : 26, { bold: true });
    if (one.p !== null) { w.addSpacer(6); w.addImage(bar(one.p, inner, 10)).imageSize = new Size(inner, 10); }
    w.addSpacer(8); if (one.lines.length) lines(w, one, family === "large" ? 11 : 3); w.addSpacer(); return w;
  }
  const blocks = d.blocks, lists = blocks.filter((b) => b.id === "agenda" || b.id === "habitos"), agenda = blocks.find((b) => b.id === "agenda");
  if (family === "small") {
    blocks.slice(0, 4).forEach((b, i) => { if (i) w.addSpacer(7); progress(w, b, inner); }); w.addSpacer(); return w;
  }
  const head = w.addStack(); head.centerAlignContent(); text(head, d.title, 15, { bold: true, color: S.accent }); w.addSpacer(8);
  if (family === "medium") {
    const body = w.addStack(); body.topAlignContent(); const rest = blocks.filter((b) => b !== agenda), half = agenda && rest.length ? 142 : 300;
    if (rest.length) { const l = column(body, half); rest.slice(0, 3).forEach((b, i) => { if (i) l.addSpacer(7); progress(l, b, half); }); }
    if (agenda) { if (rest.length) body.addSpacer(16); const r = column(body, half); text(r, agenda.title, 12, { bold: true }); r.addSpacer(4); lines(r, agenda, 4); }
    w.addSpacer(); return w;
  }
  blocks.filter((b) => b.id !== "agenda").slice(0, 7).forEach((b, i) => { if (i) w.addSpacer(7); progress(w, b, inner); });
  if (lists.length) {
    w.addSpacer(12); const body = w.addStack(); body.topAlignContent();
    lists.forEach((b, i) => { if (i) body.addSpacer(16); const c = column(body, lists.length > 1 ? 142 : 300); text(c, b.title, 13, { bold: true, color: S.accent }); c.addSpacer(4); lines(c, b, 5); });
  }
  w.addSpacer(); return w;
}

const widget = build(await load());
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
