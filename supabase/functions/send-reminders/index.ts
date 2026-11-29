// @ts-nocheck
/* Finance Control Centre - reminder core (Web Push + reminder rules). No secrets in this file. */
const enc = new TextEncoder();
const b64u = (buf) => { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s); const o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; };
const cat = (...a) => { let n = 0; a.forEach((x) => n += x.length); const o = new Uint8Array(n); let p = 0; a.forEach((x) => { o.set(x, p); p += x.length; }); return o; };
async function hkdf(salt, ikm, info, len) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8)); }

// RFC 8291 (aes128gcm) encryption of a payload for one browser subscription.
async function encryptPayload(sub, text) {
  const uaPub = unb64u(sub.p256dh), auth = unb64u(sub.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, secret, cat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), asPub, ct);
}

// VAPID (RFC 8292) header value.
async function vapidHeader(endpoint, env, nowSec) {
  const pub = unb64u(env.VAPID_PUBLIC);
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: (nowSec || Math.floor(Date.now() / 1000)) + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:admin@example.com' })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + claims)));
  return 'vapid t=' + head + '.' + claims + '.' + b64u(sig) + ', k=' + env.VAPID_PUBLIC;
}

// Sends one push. Returns the HTTP status (404/410 mean the subscription is dead).
async function sendPush(sub, payload, env, fetchFn) {
  const body = await encryptPayload(sub, JSON.stringify(payload));
  const r = await (fetchFn || fetch)(sub.endpoint, { method: 'POST', headers: { Authorization: await vapidHeader(sub.endpoint, env), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' }, body });
  return r.status;
}

/* ---------------- reminder rules ---------------- */
function localParts(now, tz) {
  let f;
  try { f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  catch (e) { f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  const p = {}; f.formatToParts(now).forEach((x) => { p[x.type] = x.value; });
  return { date: p.year + '-' + p.month + '-' + p.day, ym: p.year + '-' + p.month, day: +p.day, hour: +p.hour, min: +p.minute, mins: (+p.hour) * 60 + (+p.minute) };
}
const dayNum = (d) => { const a = d.split('-'); return Math.round(Date.UTC(+a[0], +a[1] - 1, +a[2]) / 86400000); };
const diffDays = (a, b) => dayNum(a) - dayNum(b);
const prevYm = (ym) => { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1; if (m < 1) { y--; m = 12; } return y + '-' + String(m).padStart(2, '0'); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const money = (cur, n) => cur + ' ' + (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
function lines(arr) { return arr.length > 3 ? arr.slice(0, 3).join('\n') + '\n+' + (arr.length - 3) + ' more' : arr.join('\n'); }

/* data: {accounts,categories,recurring,loans,loan_payments,budgets,transactions,base}
   prefs: {bills,owed,budget,daily,monthend,backup,backup_time,last_backup,daily_time,tz,last_sent}
   returns {messages:[{title,body,tag}], lastSent} */
function buildReminders(data, prefs, now) {
  const L = localParts(now, prefs.tz), ls = Object.assign({}, prefs.last_sent || {}), msgs = [];
  const base = data.base || 'AED', after9 = L.hour >= 9;
  const accCur = {}; (data.accounts || []).forEach((a) => { accCur[a.id] = a.currency; });
  Object.keys(ls).forEach((k) => { if (k.indexOf('budget:') === 0 && k.slice(-6) !== L.ym.replace('-', '')) delete ls[k]; });

  if (prefs.bills && after9 && ls.bills !== L.date) {
    const out = [];
    (data.recurring || []).filter((r) => r.active !== false && r.kind === 'expense' && r.next_date && !(r.end_date && r.end_date < L.date)).forEach((r) => {
      const d = diffDays(r.next_date, L.date), lead = r.remind_days_before == null ? 2 : r.remind_days_before;
      if (d > lead || d < -7) return;
      const w = d === 0 ? 'is due today' : d === 1 ? 'is due tomorrow' : d > 1 ? 'is due in ' + plural(d, 'day') : 'was due ' + plural(-d, 'day') + ' ago';
      out.push({ d, t: (r.description || 'A bill') + ' ' + w + ' (' + money(accCur[r.account_id] || base, r.amount) + ')' });
    });
    if (out.length) { out.sort((a, b) => a.d - b.d); msgs.push({ title: out.length === 1 ? 'Bill reminder' : out.length + ' bills coming up', body: lines(out.map((x) => x.t)), tag: 'bills' }); ls.bills = L.date; }
  }

  if (prefs.owed && after9) {
    const paid = {}; (data.loan_payments || []).forEach((p) => { paid[p.loan_id] = (paid[p.loan_id] || 0) + Number(p.amount); });
    const out = [], marks = {};
    (data.loans || []).forEach((l) => {
      const rem = Number(l.amount) - (paid[l.id] || 0); if (!(rem > 0.004)) return;
      const key = 'owed:' + l.id, last = ls[key], gap = last ? diffDays(L.date, last) : 999;
      let due = false, tail = '';
      if (l.due_date) { const d = diffDays(l.due_date, L.date); if (d <= 3) { due = gap >= 3; tail = d < 0 ? ', ' + plural(-d, 'day') + ' late' : d === 0 ? ', due today' : ', due in ' + plural(d, 'day'); } }
      else due = gap >= 14;
      if (!due) return;
      const who = l.person || 'Someone', amt = money(base, rem);
      out.push(l.direction === 'borrowed' ? 'You owe ' + who + ' ' + amt + tail : who + ' owes you ' + amt + tail); marks[key] = L.date;
    });
    if (out.length) { msgs.push({ title: 'Money to settle', body: lines(out), tag: 'owed' }); Object.assign(ls, marks); }
  }

  const live = (data.transactions || []).filter((t) => !t.deleted_at);
  if (prefs.budget && after9 && (data.budgets || []).length) {
    const cats = {}; (data.categories || []).forEach((c) => { cats[c.id] = c; });
    const top = (id) => { let c = cats[id], n = 0; while (c && c.parent_id && cats[c.parent_id] && n++ < 5) c = cats[c.parent_id]; return c; };
    const spent = {};
    live.forEach((t) => {
      if (t.is_adjustment || t.kind === 'transfer' || !t.category_id || String(t.date).slice(0, 7) !== L.ym) return;
      const tp = top(t.category_id); if (!tp) return;
      if (t.kind === 'expense') spent[tp.id] = (spent[tp.id] || 0) + Number(t.amount_base);
      else if (t.kind === 'income' && t.is_refund) spent[tp.id] = (spent[tp.id] || 0) - Number(t.amount_base);
    });
    const out = [], marks = {};
    data.budgets.forEach((b) => {
      const lim = Number(b.monthly_limit), c = cats[b.category_id]; if (!c || !(lim > 0)) return;
      const sp = spent[b.category_id] || 0, pct = sp / lim * 100, lvl = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
      const key = 'budget:' + b.category_id + ':' + L.ym.replace('-', '');
      if (lvl && lvl > (ls[key] || 0)) { out.push(lvl === 100 ? c.name + ': over budget (' + money(base, sp) + ' of ' + money(base, lim) + ')' : c.name + ': ' + Math.round(pct) + '% used (' + money(base, sp) + ' of ' + money(base, lim) + ')'); marks[key] = lvl; }
    });
    if (out.length) { msgs.push({ title: 'Budget warning', body: lines(out), tag: 'budget' }); Object.assign(ls, marks); }
  }

  if (prefs.monthend && after9 && L.day <= 2) {
    const pm = prevYm(L.ym);
    if (ls.monthend !== pm) {
      let sp = 0, inc = 0;
      live.forEach((t) => { if (t.is_adjustment || t.kind === 'transfer' || String(t.date).slice(0, 7) !== pm) return; if (t.kind === 'expense') sp += Number(t.amount_base); else if (t.kind === 'income') { if (t.is_refund) sp -= Number(t.amount_base); else inc += Number(t.amount_base); } });
      msgs.push({ title: MONTHS[+pm.slice(5, 7) - 1] + ' statement is ready', body: 'Spent ' + money(base, sp) + ', income ' + money(base, inc) + '. Open History to see every entry.', tag: 'monthend' }); ls.monthend = pm;
    }
  }

  if (prefs.backup === true && ls.backup !== L.ym && L.day === new Date(Date.UTC(+L.ym.slice(0, 4), +L.ym.slice(5, 7), 0)).getUTCDate()) {
    const bt = String(prefs.backup_time || '21:00').split(':'), bat = (+bt[0]) * 60 + (+bt[1] || 0);
    if (L.mins >= bat && !(prefs.last_backup && String(prefs.last_backup) >= L.ym + '-01')) {
      msgs.push({ title: 'Time for your monthly backup', body: 'Open the app, then Settings, then Back up now. It takes a few seconds.', tag: 'backup' }); ls.backup = L.ym;
    }
  }

  if (prefs.daily && ls.daily !== L.date) {
    const t = String(prefs.daily_time || '21:00').split(':'), at = (+t[0]) * 60 + (+t[1] || 0);
    if (L.mins >= at) {
      const n = live.filter((x) => !x.is_adjustment && x.date === L.date).length;
      msgs.push({ title: 'Did you log today?', body: n ? 'You have logged ' + plural(n, 'entry').replace('entrys', 'entries') + ' today. Anything else to add?' : 'Nothing recorded yet today. It takes a few seconds.', tag: 'daily' }); ls.daily = L.date;
    }
  }
  return { messages: msgs, lastSent: ls };
}


/* ---------------- Supabase Edge Function ---------------- */
import { createClient } from "npm:@supabase/supabase-js@2";
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-cron-secret, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const env = () => ({ VAPID_PUBLIC: Deno.env.get('VAPID_PUBLIC'), VAPID_PRIVATE: Deno.env.get('VAPID_PRIVATE'), VAPID_SUBJECT: Deno.env.get('VAPID_SUBJECT') });

async function all(admin, table, uid, extra) {
  let out = [];
  for (let i = 0; ; i += 1000) {
    let q = admin.from(table).select('*').eq('user_id', uid);
    if (extra) q = extra(q);
    const r = await q.order('id').range(i, i + 999);
    if (r.error) throw r.error;
    out = out.concat(r.data); if (r.data.length < 1000) break;
  }
  return out;
}
async function deliver(admin, subs, msgs, E) {
  let sent = 0, dead = 0;
  for (const m of msgs) for (const s of subs) {
    try {
      const st = await sendPush(s, { title: m.title, body: m.body, tag: m.tag, url: './' }, E);
      if (st === 404 || st === 410) { dead++; await admin.from('push_subscriptions').delete().eq('id', s.id); } else if (st >= 200 && st < 300) sent++;
    } catch (e) { console.log('push failed', String(e)); }
  }
  return { sent, dead };
}
async function runAll(admin, E, nowD) {
  const prefs = await admin.from('push_prefs').select('*'); if (prefs.error) throw prefs.error;
  let total = 0;
  for (const p of prefs.data) {
    const subs = await admin.from('push_subscriptions').select('*').eq('user_id', p.user_id);
    if (subs.error || !subs.data.length) continue;
    const L = localParts(nowD, p.tz), start = prevYm(L.ym) + '-01';
    const [accounts, categories, recurring, loans, loan_payments, budgets, transactions, st] = await Promise.all([
      all(admin, 'accounts', p.user_id), all(admin, 'categories', p.user_id), all(admin, 'recurring', p.user_id).catch(() => []),
      all(admin, 'loans', p.user_id).catch(() => []), all(admin, 'loan_payments', p.user_id).catch(() => []), all(admin, 'budgets', p.user_id),
      all(admin, 'transactions', p.user_id, (q) => q.gte('date', start)), admin.from('settings').select('base_currency').eq('user_id', p.user_id)]);
    const base = st.data && st.data[0] && st.data[0].base_currency || 'AED';
    const r = buildReminders({ accounts, categories, recurring, loans, loan_payments, budgets, transactions, base }, p, nowD);
    if (r.messages.length) { const d = await deliver(admin, subs.data, r.messages, E); total += d.sent; if (d.sent) await admin.from('push_prefs').update({ last_sent: r.lastSent }).eq('id', p.id); }
  }
  return { ok: true, sent: total };
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const E = env(); if (!E.VAPID_PUBLIC || !E.VAPID_PRIVATE) return J({ error: 'VAPID keys are not set' }, 500);
    const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
    const body = await req.json().catch(() => ({}));
    const cron = req.headers.get('x-cron-secret');
    if (cron) { if (cron !== Deno.env.get('CRON_SECRET')) return J({ error: 'no' }, 401); return J(await runAll(admin, E, new Date())); }
    const tok = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
    const u = await admin.auth.getUser(tok); if (u.error || !u.data.user) return J({ error: 'Please sign in again' }, 401);
    if (!body.test) return J({ error: 'nothing to do' }, 400);
    const subs = await admin.from('push_subscriptions').select('*').eq('user_id', u.data.user.id);
    if (subs.error || !subs.data.length) return J({ error: 'This phone is not signed up for reminders yet.' }, 400);
    const d = await deliver(admin, subs.data, [{ title: 'Reminders are working', body: 'You will get your reminders here.', tag: 'test' }], E);
    return J({ ok: true, ...d });
  } catch (e) { return J({ error: String(e && e.message || e) }, 500); }
});
