// AEKSION Moon (version 1)
// A small iPhone widget: the real moon in silver, with one date under it. The moon starts from nothing after the
// date and is full when the date comes again. The dates come from AEKSION (Zakat numbers, Moon widget). It reads nothing else.
const pics = "https://caliphiqbal2k3-oss.github.io/AEKSION/widget/moon/";
const fm = FileManager.local();
const home = fm.joinPath(fm.documentsDirectory(), "aeksion-moon");
if (!fm.fileExists(home)) { fm.createDirectory(home, true); }
const keepFile = fm.joinPath(home, "state.json");
let state = {};
try { state = JSON.parse(fm.readString(keepFile)) || {}; } catch (e) { state = {}; }
function keep() { try { fm.writeString(keepFile, JSON.stringify(state)); } catch (e) { } }

function num(d) { return Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)) / 86400000; }
// Which moon and which date to show on a day: the same rule as in the app.
function view(now) {
  const l = state.dates || [], t = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const i = l.findIndex((d) => num(d) >= t);
  if (i < 1) { return { level: 0, text: l.length ? "Open AEKSION" : "Not connected" }; }
  const days = num(l[i]) - t, len = num(l[i]) - num(l[i - 1]);
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return { level: days === 0 ? 100 : Math.max(0, Math.min(98, 2 * Math.round((1 - days / len) * 50))), text: +l[i].slice(6, 8) + " " + M[+l[i].slice(4, 6) - 1] + " " + l[i].slice(0, 4) };
}

function place(n) { return fm.joinPath(home, "s" + n + ".jpg"); }
function have(n) { const f = place(n); if (!fm.fileExists(f)) { return null; } try { return fm.readImage(f) || null; } catch (e) { return null; } }
async function get(n) {
  const old = have(n);
  if (old) { return old; }
  try {
    const r = new Request(pics + "s" + n + ".jpg");
    r.timeoutInterval = 12;
    const d = await r.load();
    if (!r.response || r.response.statusCode !== 200) { return null; }
    const i = Image.fromData(d);
    if (!i || !(i.size.width > 0)) { return null; }
    fm.write(place(n), d);
    return i;
  } catch (e) { return null; }
}
async function moon(n) {
  const i = await get(n);
  if (i) { return i; }
  for (let k = 2; k <= 100; k += 2) { const a = n - k >= 0 && have(n - k) || n + k <= 100 && have(n + k); if (a) { return a; } } // no internet: the closest one it has
  return null;
}

async function build() {
  const now = new Date(), v = view(now), w = new ListWidget(), i = await moon(v.level);
  w.backgroundColor = new Color("#081226");
  if (i) { w.backgroundImage = i; }
  w.setPadding(8, 8, 11, 8);
  w.addSpacer();
  const row = w.addStack(); row.layoutHorizontally(); row.addSpacer();
  const t = row.addText(v.text); t.font = Font.mediumSystemFont(13); t.textColor = new Color("#DDE3EE"); t.lineLimit = 1; t.minimumScaleFactor = 0.7;
  row.addSpacer();
  const night = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1);
  w.refreshAfterDate = i ? night : new Date(Date.now() + 1800000);
  return w;
}
async function tell(title, message) { const a = new Alert(); a.title = title; a.message = message; a.addCancelAction("OK"); await a.presentAlert(); }

const q = (typeof args !== "undefined" && args.queryParameters) || {};
if (config.runsInWidget) {
  Script.setWidget(await build());
} else {
  const sent = /^\d{8}(\.\d{8})+$/.test(q.d || "");
  if (sent) {
    state = { dates: q.d.split(".") }; keep();
    // All pictures now, so the widget also works later without internet.
    const names = []; for (let n = 0; n <= 100; n += 2) { names.push(n); }
    let missing = 0;
    for (let i = 0; i < names.length; i += 6) { (await Promise.all(names.slice(i, i + 6).map(get))).forEach((x) => { if (!x) { missing++; } }); }
    await tell("Saved", missing ? "The widget knows your date. " + missing + " pictures did not download yet. They come later by themselves." : "The widget knows your date and has all its pictures.");
  } else if (!(state.dates || []).length) { await tell("Send the date first", "In AEKSION open Zakat numbers, Moon widget, and tap Send the date to the widget."); }
  await (await build()).presentSmall();
}
Script.complete();
