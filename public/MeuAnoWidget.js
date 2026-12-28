// Meu Ano: widget para a Tela de Início do iPhone (app Scriptable)
// O endereço abaixo é seu e secreto. Cores, letra e conteúdo você muda no app, em Widget.
// O desenho vem do seu app e se atualiza sozinho: não precisa colar o código de novo.
const WIDGET_URL = "__URL__";
const APP = WIDGET_URL.split("/api/")[0];
const fm = FileManager.local(), dir = fm.documentsDirectory();
const DATA = fm.joinPath(dir, "meu-ano-dados.json"), CODE = fm.joinPath(dir, "meu-ano-calendario.js");

async function data() {
  try {
    const r = new Request(WIDGET_URL + "&v=2&tz=" + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)); r.timeoutInterval = 15;
    const d = await r.loadJSON(); if (!d.error) fm.writeString(DATA, JSON.stringify(d)); return d;
  } catch (e) {
    if (fm.fileExists(DATA)) return JSON.parse(fm.readString(DATA)); // sem internet: último resumo
    return { error: "Sem conexão agora." };
  }
}
async function design() {
  try {
    const r = new Request(APP + "/widget-calendario.js"); r.timeoutInterval = 10; const s = await r.loadString();
    if (r.response.statusCode === 200 && s.indexOf("module.exports") > 0) fm.writeString(CODE, s);
  } catch (e) {}
  if (!fm.fileExists(CODE)) throw new Error("Abra uma vez com internet para baixar o desenho.");
  return importModule(CODE);
}
const env = { ListWidget, Color, Font, Size, Rect, DrawContext, SFSymbol, LinearGradient, Point, Path };
const only = String(args.widgetParameter || "").trim().toLowerCase(), s = Device.screenSize();
let w;
try {
  const [d, draw] = await Promise.all([data(), design()]);
  w = draw(env, d, { family: config.widgetFamily || "large", only, app: APP, screen: Math.min(s.width, s.height), screenH: Math.max(s.width, s.height) });
} catch (e) { w = new ListWidget(); w.backgroundColor = new Color("#ffffff"); w.addText("Meu Ano: " + e.message).textColor = new Color("#4a2a3f"); }
if (config.runsInWidget) Script.setWidget(w); else await w.presentLarge();
Script.complete();
