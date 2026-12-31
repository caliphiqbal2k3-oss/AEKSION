// AEKSION Allowance (version 1). Made from widget/ in the AEKSION repo: do not edit this copy.
// A small iPhone widget: a glass ball of gold that goes down as this month's allowance is spent.
// Gold = more than 20% left. Silver = 20% or less. Red = over the allowance, and it rises the more you go over.
// It asks AEKSION for the allowance numbers only. Without internet it shows the last ones it knew.
const askUrl = "@@URL@@/rest/v1/rpc/allowance_widget";
const askKey = "@@KEY@@"; // the app's public key, the same one the website uses
const pics = "https://caliphiqbal2k3-oss.github.io/AEKSION/widget/v1/";
const LEVELS = { gold: @@GOLD@@, silver: @@SILVER@@, red: @@RED@@ };
const SIGN = "@@SIGN@@";
const LOOKS = {
  emerald: { ink: "#FFFFFF", soft: "#B9CEC5", over: "#FF8A80", back: "#0B4234" },
  ivory: { ink: "#2A2118", soft: "#7C7060", over: "#B3261E", back: "#F2EBDF" }
};
const fm = FileManager.local();
const home = fm.joinPath(fm.documentsDirectory(), "aeksion-allowance");
if (!fm.fileExists(home)) { fm.createDirectory(home, true); }
const keepFile = fm.joinPath(home, "state.json");
let state = {};
try { state = JSON.parse(fm.readString(keepFile)) || {}; } catch (e) { state = {}; }
function keep() { try { fm.writeString(keepFile, JSON.stringify(state)); } catch (e) { } }

// ---- the numbers
async function ask() {
  if (!state.key) { return "none"; }
  const r = new Request(askUrl);
  r.method = "POST"; r.timeoutInterval = 8;
  r.headers = { "apikey": askKey, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_key: state.key });
  let a;
  try { a = await r.loadJSON(); } catch (e) { return "offline"; }
  if (a === null && r.response && r.response.statusCode === 200) { state.lost = true; keep(); return "lost"; }
  if (!a || typeof a.on !== "boolean") { return "offline"; }
  state.lost = false;
  state.last = { on: a.on, a: Number(a.a) || 0, left: Number(a.left) || 0, cur: a.cur === "PKR" ? "PKR" : "AED", m: String(a.m || "") };
  state.at = Date.now();
  keep();
  return "ok";
}
function nearest(list, v) { return list.reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b, list[0]); }
function whole(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function amount(v) { return v >= 1 || v === 0 ? whole(v) : v.toFixed(2); } // under 1: show the fils, never "0 left" or "0 over" by rounding
// What to show: the ball (colour and level), the number and the word after it.
function view(now) {
  const month = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2), s = state.last;
  if (!state.key) { return { pic: ["silver", 0], text: "Not connected" }; }
  if (state.lost) { return { pic: ["silver", 0], text: "Connect again" }; }
  if (!s) { return { pic: ["silver", 0], text: "No internet yet" }; }
  if (!s.on) { return { pic: ["silver", 0], text: "Turned off" }; }
  if (!(s.a > 0) || s.m !== month) { return { pic: ["silver", 0], text: "Set allowance" }; }
  const left = Math.round(s.left * 100) / 100, p = Math.abs(left) / s.a * 100;
  if (left < 0) { return { pic: ["red", nearest(LEVELS.red, p)], cur: s.cur, n: amount(-left), word: "over", over: true }; }
  if (left === 0) { return { pic: ["silver", 0], cur: s.cur, n: "0", word: "left" }; }
  if (p <= 20) { return { pic: ["silver", nearest(LEVELS.silver.filter((x) => x > 0), p)], cur: s.cur, n: amount(left), word: "left" }; }
  return { pic: ["gold", nearest(LEVELS.gold, p)], cur: s.cur, n: amount(left), word: "left" };
}

// ---- the pictures: each one is downloaded once and kept on this iPhone
function place(name) { return fm.joinPath(home, name); }
function have(name) { const f = place(name); if (!fm.fileExists(f)) { return null; } try { return fm.readImage(f) || null; } catch (e) { return null; } }
async function get(name) {
  const old = have(name);
  if (old) { return old; }
  try {
    const r = new Request(pics + name);
    r.timeoutInterval = 12;
    const d = await r.load();
    if (!r.response || r.response.statusCode !== 200) { return null; }
    const i = Image.fromData(d);
    if (!i || !(i.size.width > 0)) { return null; }
    fm.write(place(name), d);
    return i;
  } catch (e) { return null; }
}
async function ball(kind, level) {
  const i = await get(kind + "-" + level + ".png");
  if (i) { return i; }
  const near = LEVELS[kind].filter((x) => fm.fileExists(place(kind + "-" + x + ".png"))); // no internet: the closest one it has
  return near.length ? have(kind + "-" + nearest(near, level) + ".png") : null;
}

async function build(look) {
  const v = view(new Date()), c = LOOKS[look], w = new ListWidget();
  w.backgroundColor = new Color(c.back);
  const b = await get(look + ".jpg"), g = await ball(v.pic[0], v.pic[1]);
  if (b || g) {
    const d = new DrawContext(), box = new Rect(0, 0, 510, 510);
    d.size = new Size(510, 510); d.respectScreenScale = false; d.opaque = true;
    d.setFillColor(new Color(c.back)); d.fillRect(box);
    if (b) { d.drawImageInRect(b, box); }
    if (g) { d.drawImageInRect(g, box); }
    w.backgroundImage = d.getImage();
  }
  w.setPadding(8, 8, 8, 8);
  if (state.at && v.n && Date.now() - state.at > 129600000) { // no answer for a day and a half: say from when the number is
    const f = new DateFormatter(); f.dateFormat = "d MMM";
    const o = w.addText(f.string(new Date(state.at))); o.font = Font.mediumSystemFont(9); o.textColor = new Color(c.soft); o.rightAlignText();
  }
  w.addSpacer();
  const row = w.addStack();
  row.layoutHorizontally(); row.bottomAlignContent();
  row.addSpacer();
  if (v.n) {
    const ink = new Color(v.over ? c.over : c.ink);
    const s1 = row.addStack(); s1.setPadding(0, 0, v.cur === "PKR" ? 2.5 : 5.3, 3);
    if (v.cur === "PKR") { const t = s1.addText("PKR"); t.font = Font.semiboldSystemFont(11); t.textColor = ink; }
    else { const i = s1.addImage(Image.fromData(Data.fromBase64String(SIGN))); i.imageSize = new Size(19.5, 14.4); i.tintColor = ink; }
    const n = row.addText(v.n); n.font = Font.semiboldSystemFont(22); n.textColor = ink; n.lineLimit = 1; n.minimumScaleFactor = 0.55;
    const s2 = row.addStack(); s2.setPadding(0, 4, 2.7, 0);
    const l = s2.addText(v.word); l.font = Font.mediumSystemFont(11); l.textColor = new Color(v.over ? c.over : c.soft, v.over ? 0.8 : 1);
  } else {
    const t = row.addText(v.text); t.font = Font.semiboldSystemFont(14); t.textColor = new Color(c.ink); t.lineLimit = 1; t.minimumScaleFactor = 0.7;
  }
  row.addSpacer();
  const n = new Date(), night = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 1); // the new day's colour comes soon after midnight
  w.refreshAfterDate = new Date(Math.min(Date.now() + 900000, night.getTime()));
  return w;
}
async function tell(title, message) { const a = new Alert(); a.title = title; a.message = message; a.addCancelAction("OK"); await a.presentAlert(); }

const q = (typeof args !== "undefined" && args.queryParameters) || {};
const asked = String((typeof args !== "undefined" && args.widgetParameter) || "").trim().toLowerCase();
// Emerald one day, ivory the next. A colour typed in the widget's Parameter stays.
function dayLook(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % 2 ? "ivory" : "emerald"; }
const look = Object.prototype.hasOwnProperty.call(LOOKS, asked) ? asked : dayLook(new Date());
if (config.runsInWidget) {
  await ask();
  Script.setWidget(await build(look));
} else {
  const joined = /^[0-9a-f]{48}$/.test(q.key || "");
  if (joined && state.key !== q.key) { state = { key: q.key }; keep(); }
  const r = await ask();
  if (joined) {
    // All pictures now, so the widget also works later without internet.
    const names = ["emerald.jpg", "ivory.jpg"]; Object.keys(LEVELS).forEach((k) => LEVELS[k].forEach((x) => names.push(k + "-" + x + ".png")));
    let missing = 0;
    for (let i = 0; i < names.length; i += 6) { (await Promise.all(names.slice(i, i + 6).map(get))).forEach((x) => { if (!x) { missing++; } }); }
    if (r === "ok") { await tell("Connected", missing ? "The widget follows AEKSION. " + missing + " pictures did not download yet. They come later by themselves." : "The widget follows AEKSION and has all its pictures."); }
    else { await tell("Almost connected", "It could not reach AEKSION. Check your internet, then tap Connect in AEKSION again."); }
  } else if (r === "none") { await tell("Connect it first", "In AEKSION open Settings, Allowance widget, and tap Connect the widget."); }
  await (await build(look)).presentSmall();
}
Script.complete();
