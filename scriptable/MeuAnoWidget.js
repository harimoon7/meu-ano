// Meu Ano: widget para a tela inicial do iPhone (app Scriptable)
// 1) Troque o endereço abaixo pelo seu (Perfil > Widget do iPhone > Copiar endereço)
const WIDGET_URL = "https://SEU-APP.vercel.app/api/widget?token=COLE-SEU-TOKEN";
// 2) Endereço do app, aberto ao tocar no widget
const APP_URL = WIDGET_URL.split("/api/")[0];

const PINK = new Color("#f0628f");
const INK = new Color("#4a2a3f");
const MUTE = new Color("#8c6f82");
const MOODS = ["", "muito mal", "mal", "ok", "bem", "ótimo"];
const MOOD_DOT = ["", "#b8b5d6", "#a9c8f0", "#ffe08a", "#ffb7c9", "#ff8fb1"];

async function load() {
  try {
    const req = new Request(WIDGET_URL + "&tz=" + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone));
    req.timeoutInterval = 15;
    return await req.loadJSON();
  } catch (e) {
    return { error: "Sem conexão agora" };
  }
}

function bg(w) {
  const g = new LinearGradient();
  g.colors = [new Color("#ffd3e1"), new Color("#ece2ff")];
  g.locations = [0, 1];
  g.startPoint = new Point(0, 0);
  g.endPoint = new Point(1, 1);
  w.backgroundGradient = g;
}

function bar(p, width, height) {
  const ctx = new DrawContext();
  ctx.size = new Size(width, height);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const r = height / 2;
  const back = new Path();
  back.addRoundedRect(new Rect(0, 0, width, height), r, r);
  ctx.addPath(back);
  ctx.setFillColor(new Color("#ffffff", 0.7));
  ctx.fillPath();
  const fw = Math.max(height, width * Math.min(1, p));
  if (p > 0) {
    const fill = new Path();
    fill.addRoundedRect(new Rect(0, 0, fw, height), r, r);
    ctx.addPath(fill);
    ctx.setFillColor(PINK);
    ctx.fillPath();
  }
  return ctx.getImage();
}

function text(stack, t, size, color = INK, bold = false) {
  const x = stack.addText(t);
  x.font = bold ? Font.boldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size);
  x.textColor = color;
  x.lineLimit = 1;
  return x;
}

function habitLine(stack, h, width) {
  const row = stack.addStack();
  row.centerAlignContent();
  text(row, h.done ? "♥ " : "○ ", 12, h.done ? PINK : MUTE, true);
  const label = h.kind === "count" ? `${h.name} ${h.value}/${h.target}` : h.name;
  const t = text(row, label, 12, h.done ? INK : MUTE, h.done);
  t.minimumScaleFactor = 0.8;
  if (h.kind === "count" && width) {
    row.addSpacer(6);
    row.addImage(bar(h.value / (h.target || 1), width, 6)).imageSize = new Size(width, 6);
  }
}

async function build() {
  const d = await load();
  const family = config.widgetFamily || "medium";
  const w = new ListWidget();
  bg(w);
  w.url = APP_URL;
  w.setPadding(14, 14, 14, 14);
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  if (d.error) {
    text(w, "Meu Ano", 15, PINK, true);
    w.addSpacer(6);
    const e = w.addText(d.error);
    e.font = Font.mediumRoundedSystemFont(12);
    e.textColor = INK;
    return w;
  }

  const head = w.addStack();
  head.centerAlignContent();
  text(head, "Hoje", 16, PINK, true);
  head.addSpacer();
  text(head, `${d.done}/${d.total}`, 16, INK, true);
  w.addSpacer(4);
  const pb = w.addImage(bar(d.total ? d.done / d.total : 0, 300, 8));
  pb.imageSize = new Size(family === "small" ? 120 : 300, 8);
  w.addSpacer(8);

  if (family === "small") {
    d.habits.slice(0, 4).forEach((h) => { habitLine(w, h); w.addSpacer(2); });
    w.addSpacer();
    if (d.mood) text(w, `humor: ${MOODS[d.mood]}`, 11, MUTE);
    return w;
  }

  const body = w.addStack();
  body.topAlignContent();
  const left = body.addStack();
  left.layoutVertically();
  d.habits.slice(0, family === "large" ? 8 : 4).forEach((h) => { habitLine(left, h, 40); left.addSpacer(3); });
  body.addSpacer();
  const right = body.addStack();
  right.layoutVertically();
  right.size = new Size(130, 0);
  text(right, "Para fazer", 12, PINK, true);
  right.addSpacer(3);
  const open = d.todos.filter((t) => !t.done);
  if (!open.length) text(right, d.todos.length ? "Tudo feito!" : "Nada marcado", 12, MUTE);
  open.slice(0, family === "large" ? 8 : 3).forEach((t) => { text(right, "• " + t.title, 12, INK); right.addSpacer(2); });

  w.addSpacer();
  const foot = w.addStack();
  foot.centerAlignContent();
  if (d.mood) {
    const dot = foot.addText("●");
    dot.textColor = new Color(MOOD_DOT[d.mood]);
    dot.font = Font.systemFont(11);
    foot.addSpacer(4);
    text(foot, `humor ${MOODS[d.mood]}`, 11, MUTE);
  } else {
    text(foot, "Como você está hoje?", 11, MUTE);
  }
  foot.addSpacer();
  if (d.study_min) text(foot, `${Math.floor(d.study_min / 60)}h${String(d.study_min % 60).padStart(2, "0")} de estudo`, 11, MUTE);
  return w;
}

const widget = await build();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
