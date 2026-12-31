// AEKSION Cash (version 4: a button for the trip you are on). Made from cash-card/ in the AEKSION repo: do not edit this copy.
// Shows the cash card and writes each payment into payments.txt (iCloud Drive, Shortcuts folder).
// Without internet everything still works. With internet it only asks AEKSION: is the card on, Pakistan or the UAE, your own words, and the trips you have now or next.
const page = [
@@PAGE@@
].join("");
const tag = "aeksion-cash://save?";
const own = FileManager.local();
const waitFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-waiting.json");
const readyFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-ready.txt");
const sentFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-sent.json");
const linkFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-link.json");
const wordFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-words.json");
const askUrl = "@@URL@@/rest/v1/rpc/cash_card";
const askKey = "@@KEY@@"; // the app's public key, the same one the website uses
const seen = {};
let folder = null;

async function tell(title, message, button) {
  const a = new Alert();
  a.title = title; a.message = message; a.addCancelAction(button || "OK");
  await a.presentAlert();
}
// The Shortcuts folder, chosen once in Scriptable's settings (File Bookmarks).
function findFolder() {
  try { if (own.bookmarkExists("Shortcuts")) { return own.bookmarkedPath("Shortcuts"); } } catch (e) { }
  try {
    for (const b of own.allFileBookmarks()) {
      if (b.source === "siri_shortcuts") { continue; }
      const p = own.bookmarkedPath(b.name);
      if (/shortcuts/i.test(b.name) || own.fileExists(own.joinPath(p, "payments.txt"))) { return p; }
    }
  } catch (e) { }
  return null;
}
function waiting() {
  if (!own.fileExists(waitFile)) { return []; }
  const t = own.readString(waitFile);
  const l = JSON.parse(t || "[]");
  return Array.isArray(l) ? l : [];
}
function setWaiting(list) {
  const t = JSON.stringify(list);
  own.writeString(waitFile, t);
  if (own.readString(waitFile) !== t) { throw new Error("The phone did not keep the payment."); }
}
// Adds lines to a file without ever replacing a file that cannot be read.
function addLines(name, lines) {
  const f = own.joinPath(folder, name);
  let old = "";
  if (own.fileExists(f)) {
    const t = own.readString(f);
    if (typeof t !== "string") { return false; }
    old = t;
  } else if (own.fileExists(own.joinPath(folder, "." + name + ".icloud"))) { return false; }
  const have = old.split(/\r?\n/);
  const add = lines.filter((x) => have.indexOf(x) < 0);
  if (!add.length) { return true; }
  own.writeString(f, old + (old && !old.endsWith("\n") ? "\n" : "") + add.join("\n"));
  const now = own.readString(f);
  return typeof now === "string" && add.every((x) => now.indexOf(x) >= 0);
}
function readJson(f, other) {
  try { const v = own.fileExists(f) ? JSON.parse(own.readString(f)) : null; return v || other; } catch (e) { return other; }
}
// Safety net: each payment is written into payments.txt a second time, a few minutes later, in case an upload emptied the
// file at the same moment. AEKSION keeps each payment once, so the second copy changes nothing.
function again() {
  const now = Date.now(), all = readJson(sentFile, []), l = Array.isArray(all) ? all : [];
  const due = l.filter((x) => now - x.t > 180000);
  if (!due.length) { return; }
  if (addLines("payments.txt", due.map((x) => x.l))) { own.writeString(sentFile, JSON.stringify(l.filter((x) => now - x.t <= 180000))); }
}
// Moves waiting payments into payments.txt. Around :30 the hourly upload empties that file, so it waits a little.
function flush() {
  if (!folder) { return false; }
  const list = waiting();
  const d = new Date(), s = d.getMinutes() * 60 + d.getSeconds();
  if (s >= 1795 && s < 1860) { return false; }
  try { again(); } catch (e) { }
  if (!list.length) { return true; }
  try {
    if (!addLines("payments.txt", list)) { return false; }
  } catch (e) { return false; }
  try { addLines("log.txt", list); } catch (e) { }
  try {
    const l = readJson(sentFile, []);
    own.writeString(sentFile, JSON.stringify((Array.isArray(l) ? l : []).concat(list.map((x) => ({ l: x, t: Date.now() })))));
  } catch (e) { }
  setWaiting([]);
  return true;
}
// ---- Quick words. The card counts what you type, for PKR and AED on their own, only on this phone.
// AEKSION also sends the things you write yourself in your expenses. Both lists become one.
// A word shows after 2 uses and leaves when it was not used for 30 days. An old use counts less: half after 30 days.
function learn(line) {
  const p = line.split(" | "), cur = (p[3] || "").replace("Cash ", ""), word = (p[2] || "").trim(), key = word.toLowerCase();
  if (!/^[A-Z]{3}$/.test(cur) || !word || word.length > 24 || key === "cash") { return; }
  const all = readJson(wordFile, {}), mine = all[cur] || {}, now = Date.now(), old = Object.prototype.hasOwnProperty.call(mine, key) ? mine[key] : { n: 0, s: 0, t: now };
  mine[key] = { w: word, n: old.n + 1, s: fade(old, now) + 1, t: now };
  const names = Object.keys(mine).sort((a, b) => fade(mine[b], now) - fade(mine[a], now)).slice(0, 80);
  if (names.indexOf(key) < 0) { names.push(key); }
  all[cur] = {}; names.forEach((k) => { all[cur][k] = mine[k]; });
  own.writeString(wordFile, JSON.stringify(all));
}
function fade(x, now) { return (Number(x.s) || 0) * Math.pow(0.5, Math.max(0, now - x.t) / 2592000000); }
function topWords() {
  const out = { PKR: [], AED: [] }, on = tripNow();
  if (on) { out[on.c] = []; }
  try {
    const all = readJson(wordFile, {}), now = Date.now();
    Object.keys(out).forEach((cur) => {
      const score = new Map();
      const add = (w, s) => { const k = w.toLowerCase(), o = score.get(k); if (!o || s > o.s) { score.set(k, { w: o ? o.w : w, s: s }); } };
      ((link.words || {})[cur] || []).forEach((x) => add(x[0], x[1]));
      Object.values(all[cur] || {}).forEach((x) => { if (x && x.w && x.n >= 2 && now - x.t < 2592000000) { add(String(x.w), fade(x, now)); } });
      out[cur] = Array.from(score.values()).sort((a, b) => b.s - a.s).slice(0, 8).map((x) => x.w);
    });
  } catch (e) { }
  return out;
}
function keep(line) {
  if (!line || seen[line]) { return; }
  setWaiting(waiting().concat([line]));
  seen[line] = true;
  try { learn(line); } catch (e) { } // never in the way of a payment
  flush();
}

// ---- AEKSION's answer: on or off, Pakistan or the UAE. The last one is kept for when there is no internet.
let link = readJson(linkFile, {});
const q = (typeof args !== "undefined" && args.queryParameters) || {};
let joined = false;
if (/^[0-9a-f]{48}$/.test(q.key || "")) {
  const name = String(q.name || "").slice(0, 28);
  joined = link.key !== q.key;
  link = { key: q.key, name: name, on: joined ? true : link.on, pk: joined ? undefined : link.pk, words: joined ? undefined : link.words, trips: joined ? undefined : link.trips };
  try { own.writeString(linkFile, JSON.stringify(link)); } catch (e) { }
}
function state() { return { on: link.on !== false, pk: link.pk, name: link.name || "", trip: tripNow(), words: topWords() }; }
// The trip you are on today. The card keeps the dates, so a planned trip starts by itself, also without internet.
function tripNow() {
  const d = new Date(), t = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const l = (Array.isArray(link.trips) ? link.trips : []).filter((x) => x.s <= t && (!x.e || x.e >= t));
  return l.length ? { n: l[l.length - 1].n, c: l[l.length - 1].c } : null;
}
async function ask() {
  if (!link.key) { return false; }
  const r = new Request(askUrl);
  r.method = "POST"; r.timeoutInterval = 6;
  r.headers = { "apikey": askKey, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_key: link.key });
  const a = await r.loadJSON();
  if (!a || typeof a.on !== "boolean" || typeof a.pk !== "boolean") { return false; }
  link.on = a.on; link.pk = a.pk;
  link.trips = (Array.isArray(a.trips) ? a.trips : []).filter((x) => x && typeof x.n === "string" && x.n.trim() && /^[A-Z]{3}$/.test(x.c) && !/^(PKR|AED)$/.test(x.c) && /^\d{4}-\d\d-\d\d$/.test(x.s)).slice(0, 5).map((x) => ({ n: x.n.trim().slice(0, 24), c: x.c, s: x.s, e: /^\d{4}-\d\d-\d\d$/.test(x.e || "") ? x.e : null }));
  if (a.words && typeof a.words === "object") {
    link.words = {};
    ["PKR", "AED"].forEach((c) => {
      link.words[c] = (Array.isArray(a.words[c]) ? a.words[c] : []).filter((x) => Array.isArray(x) && typeof x[0] === "string" && x[0].trim() && x[0].length <= 24 && isFinite(x[1])).slice(0, 8).map((x) => [x[0].trim(), Number(x[1])]);
    });
  }
  own.writeString(linkFile, JSON.stringify(link));
  return true;
}

folder = findFolder();
if (!folder) {
  await tell("One step first", "In Scriptable, open Settings, then File Bookmarks. Add a bookmark and pick the Shortcuts folder in iCloud Drive. Name it Shortcuts. Then open AEKSION Cash again.");
} else {
  if (!own.fileExists(readyFile)) {
    Pasteboard.copy(URLScheme.forRunningScript());
    own.writeString(readyFile, "1");
    await tell("Folder found", "The card can now save by itself. The link for your shortcut is copied. Paste it into Open URLs in the AEKSION Cash shortcut.");
  }
  try {
    const f = own.joinPath(folder, "payments.txt");
    if (own.fileExists(f) || own.fileExists(own.joinPath(folder, ".payments.txt.icloud"))) {
      FileManager.iCloud().downloadFileFromiCloud(f).then(() => flush()).catch(() => { });
    }
  } catch (e) { }
  try { flush(); } catch (e) { }
  const view = new WebView();
  let bad = "";
  if (joined) {
    let ok = false;
    try { ok = await ask(); } catch (e) { }
    await tell(ok ? "Connected" : "Almost connected", ok ? "The card now follows AEKSION." : "The card is saved but could not reach AEKSION yet. It will try again each time you open it.");
  }
  const tellPage = () => {
    ask().then((ok) => ok && view.evaluateJavaScript("window.aekMode(" + JSON.stringify(state()) + ")", false)).catch(() => { });
  };
  view.shouldAllowRequest = (request) => {
    const url = String(request.url || "");
    if (url.indexOf("aeksion-cash://check") === 0) { tellPage(); return false; }
    if (url.indexOf(tag) !== 0) { return true; }
    let answer = "window.aekOk()";
    try { keep(decodeURIComponent(url.slice(tag.length))); answer = "window.aekWords(" + JSON.stringify(topWords()) + ");" + answer; }
    catch (e) { answer = "window.aekBad(" + JSON.stringify("Please try again. " + String(e.message || e)) + ")"; }
    Promise.resolve().then(() => view.evaluateJavaScript(answer, false)).catch(() => { });
    return false;
  };
  const timer = new Timer();
  timer.timeInterval = 20000; timer.repeats = true;
  timer.schedule(() => { try { flush(); } catch (e) { } });
  try {
    await view.loadHTML(page.replace("__STATE__", () => JSON.stringify(state()).replace(/</g, "\\u003c")));
    tellPage();
    await view.present(true);
    // Anything the card could not hand over while it was open is saved now.
    const rest = JSON.parse((await view.evaluateJavaScript("JSON.stringify(window.aekLines || [])", false)) || "[]");
    const late = rest.filter((x) => !seen[x]);
    late.forEach(keep);
    if (late.length) { await tell("Saved", late.length === 1 ? "Your cash payment is saved." : late.length + " cash payments are saved."); }
  } catch (e) { bad = String(e.message || e); }
  timer.invalidate();
  try { flush(); } catch (e) { }
  if (bad) { await tell("Cash card problem", bad); }
}
Script.setShortcutOutput("");
Script.complete();
