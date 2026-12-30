/* לוח משרות. הנתונים בשורות img:job:<id> של המשתמש המחובר (RLS). data נכתב מהמחשב, user_state נכתב רק מכאן. */
import { createClient } from "./vendor/supabase.js";
const sb = createClient("https://radkgcnrcioicggrpmfz.supabase.co", "sb_publishable_YzM98eEHQl_AvNHIsI1FAQ_fK7UBipN",
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "apt-hunter-auth" } });   // אותה כניסה כמו צייד הדירות
const PRE = "img:job:", $ = q => document.querySelector(q), E = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const B = s => `<bdi dir="${/[א-ת]/.test(s) ? "rtl" : "ltr"}">${E(s)}</bdi>`;   // כותרת מעורבת: לפי העברית, כדי שלא תישבר בירידת שורה
const ic = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const CV = { Web_EN: "עיצוב ובנייה, באנגלית", Web_HE: "עיצוב ובנייה, בעברית", Digital_EN: "ניהול אתר ודיגיטל, באנגלית", Digital_HE: "ניהול אתר ודיגיטל, בעברית" };
const mem = { get: (k, d) => { try { return JSON.parse(localStorage["board." + k]) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage["board." + k] = JSON.stringify(v); } catch {} } };
let uid = null, jobs = [], out = [], loaded = false, kind = mem.get("kind", "שכיר"), view = "new", cur = null, low = false, install = null;
const drafts = mem.get("drafts", {});
const free = j => j.k === "פרילנס", pct = j => j.sc.reduce((a, b) => a + b, 0), un = v => !v || v === "לא צוין";

/* מצב הגשה: מה שביקשתי כאן (ap) מול מה שהמחשב דיווח (agent). האחרון קובע. */
function sent(j) {
  const a = j.u_.ap, g = j.agent;
  if (g && (!a || g.ts >= a.ts)) return g;
  return a ? { s: "בתור", ts: a.ts } : null;
}
const SHOW = {
  "בתור": ["בתור להגשה", ""], "ממלא טופס": ["ממלא את הטופס", ""], "ממתין לאישור האתר": ["נשלח, ממתין לאישור האתר", ""],
  "נשלח": ["הוגש", "good"], "צריך אותך": ["צריך אותך", "bad"], "נכשל": ["ההגשה נכשלה", "bad"], "לא אומת": ["לא ברור אם נשלח", "bad"],
};
const bucket = j => sent(j) ? "sent" : j.u_.mark === "no" ? "no" : j.u_.mark === "star" ? "star" : "new";
const can = j => { const s = sent(j)?.s; return !s || s === "צריך אותך" || s === "נכשל"; };
const inView = v => jobs.filter(j => j.k === kind && bucket(j) === v).sort((a, b) => pct(b) - pct(a));

/* ---------- נתונים ---------- */
async function load() {
  if (!uid) return;
  const { data, error } = await sb.from("listings").select("id,data,user_state").eq("user_id", uid).like("id", PRE + "%");
  if (error) { if (!loaded) render(); return; }
  take(data); mem.set("cache", { uid, data }); loaded = true; render();
}
function take(rows) {
  jobs = rows.filter(r => Array.isArray(r.data?.sc)).map(r => ({ ...r.data, id: r.id.slice(PRE.length), u_: r.user_state ?? {} }));
  out = rows.find(r => r.id === PRE + "_out")?.data.list ?? [];
}
async function patch(id, p) {
  const j = jobs.find(x => x.id === id), was = j.u_;
  j.u_ = { ...was, ...p }; render();
  const q = () => sb.from("listings");
  const c = await q().select("user_state").eq("user_id", uid).eq("id", PRE + id).maybeSingle();
  const r = c.error || !c.data ? { error: 1 } : await q().update({ user_state: { ...c.data.user_state, ...p } }).eq("user_id", uid).eq("id", PRE + id).select("id");
  if (r.error || !r.data?.length) { const k = jobs.find(x => x.id === id); if (k) k.u_ = was; render(); toast("לא נשמר. בדוק את החיבור לאינטרנט ונסה שוב."); return false; }
  return true;
}

/* ---------- תצוגה ---------- */
const mode = j => un(j.m) ? "לא צוין אם מהבית" : j.m;
function row(j) {
  const s = sent(j), t = s && SHOW[s.s];
  return `<button class="row ${pct(j) >= 75 ? "hi" : ""}" data-id="${E(j.id)}" aria-current="${cur === j.id}"><div><h2>${B(j.t)}</h2><p>${B(j.c)}</p>
  <p class="mode">${free(j) ? E(j.pay || "מחיר לא צוין") + ", " + E(j.s) : E(j.p) + ", " + E(mode(j))}</p>${t ? `<p class="tag ${t[1]}">${E(t[0])}</p>` : ""}</div><span class="pct">${pct(j)}%</span></button>`;
}
function list() {
  if (view === "more") return more();
  const L = inView(view), g = (n, a) => a.length ? (n ? `<h2 class="grp">${n}</h2>` : "") + a.map(row).join("") : "";
  if (!L.length) {
    const [a, b] = !loaded && !jobs.length ? ["טוען", "עוד רגע המשרות כאן."] : { new: ["סיימת לעבור על הכול", "משרות חדשות יופיעו כאן אחרי הסריקה הבאה."], star: ["עוד לא שמרת משרות", "הכוכב בתוך משרה שומר אותה כאן."], sent: ["עוד לא הגשת", "משרות שתגיש יופיעו כאן, עם מצב ההגשה."], no: ["אין כאן כלום", ""] }[view];
    return `<div class="empty"><b>${a}</b>${b}</div>`;
  }
  if (view !== "new") return g("", L);
  const lo = L.filter(j => pct(j) < 60);
  return g("התאמה גבוהה", L.filter(j => pct(j) >= 75)) + g("שווה לבדוק", L.filter(j => pct(j) >= 60 && pct(j) < 75)) +
    (lo.length ? low ? g("התאמה נמוכה", lo) : `<button class="more" data-a="low">עוד ${lo.length} עם התאמה נמוכה</button>` : "");
}
function more() {
  const no = jobs.filter(j => bucket(j) === "no"), ios = /iPhone|iPad/.test(navigator.userAgent), app = matchMedia("(display-mode: standalone)").matches;
  return `<div class="set">${app ? "" : `<h2>התקנה כאפליקציה</h2>${install ? `<button class="btn go" data-a="install">התקן במכשיר הזה</button>` : `<p>${ios ? "ב־Safari: כפתור השיתוף, ואז \"הוספה למסך הבית\"." : "בתפריט של כרום (שלוש נקודות): \"התקנת האפליקציה\" או \"הוספה למסך הבית\"."}</p>`}`}
  <h2>סימנתי לא מתאים (${no.length})</h2>${no.length ? no.map(row).join("") : "<p>עוד לא הורדת משרות.</p>"}
  <h2>נפסלו בבדיקה (${out.length})</h2><ul>${out.map(x => `<li>${B(x.name)}: ${E(x.why)}</li>`).join("")}</ul>
  <h2>חשבון</h2><p>אותו חשבון של צייד הדירות. התנתקות כאן מנתקת גם אותו בדפדפן הזה.</p><button class="btn" data-a="logout">התנתקות</button></div>`;
}
function detail(j) {
  const s = sent(j), t = s && SHOW[s.s], when = s?.ts ? new Date(s.ts).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  const why = s?.s === "בתור" ? (j.auto ? "נשלח לבד תוך כמה דקות, כשהמחשב שלך דולק וכרום פתוח." : "האתר הזה דורש מילוי ידני. כתוב לקלוד \"תגיש\" והוא ימשיך מכאן.") : s?.note;
  const f = free(j) ? [["תשלום", j.pay || "לא צוין"], ["היקף", j.s], ["איפה", j.p]] : [["איפה", j.p], ["אופן עבודה", mode(j)], ["היקף", j.s], ...(j.pay ? [["שכר", j.pay]] : [])];
  return `<div class="dbar"><button class="ic" data-a="back" aria-label="חזרה לרשימה">${ic("back")}</button><div class="marks">
  <button data-a="star" aria-pressed="${j.u_.mark === "star"}">${ic("star")}מעניין</button><button data-a="no" aria-pressed="${j.u_.mark === "no"}">${ic("no")}לא מתאים</button></div></div>
  <div class="dbody"><div class="dtop"><div><h2>${B(j.t)}</h2><p class="co">${B(j.c)}</p></div><span class="pct">${pct(j)}%</span></div>
  ${t ? `<div class="st ${t[1]}"><b>${E(t[0])}${when ? ", " + when : ""}</b>${E(why)}</div>` : ""}
  <dl class="facts">${f.map(([a, b]) => `<div><dt>${a}</dt><dd>${E(b)}</dd></div>`).join("")}</dl>
  <h3>למה זה מתאים לך</h3><p>${E(j.why)}</p><h3>מה חסר או צריך לברר</h3><p>${E(j.gap)}</p>
  <h3>ממה מורכב הציון</h3><div class="bars">${["מקצוע", "דרישות", "מיקום", "תנאים"].map((n, i) => { const m = [40, 25, 25, 10][i]; return `<span>${n}</span><i style="--w:${j.sc[i] / m * 100}%"></i><span>${j.sc[i]} מתוך ${m}</span>`; }).join("")}</div>
  <p class="src">פורסם ${E(j.d)}. ${E(j.ok)}.</p></div>
  <div class="act">${can(j) ? `<button class="btn go" data-a="apply">${ic("send")}${s ? "נסה שוב" : free(j) ? "הגש הצעה" : "הגש מועמדות"}</button>` : s.s === "בתור" ? `<button class="btn" data-a="cancel">בטל הגשה</button>` : ""}
  ${/^https:\/\//.test(j.u) ? `<a class="btn" href="${E(j.u)}" target="_blank" rel="noopener">${ic("out")}למודעה</a>` : ""}</div>`;
}
function render() {
  if (!uid) return;
  const n = v => inView(v).length, NAV = [["new", "list", "לבדוק"], ["star", "star", "מעניין"], ["sent", "send", "הגשות"], ["more", "more", "עוד"]];
  const wide = innerWidth >= 900; if (wide && view !== "more" && !inView(view).some(j => j.id === cur)) cur = inView(view)[0]?.id ?? null;
  const j = jobs.find(x => x.id === cur), top = $(".list")?.dataset.v === view + kind ? $(".list").scrollTop : 0, dt = $(".det")?.dataset.id === cur ? $(".dbody")?.scrollTop : 0;
  const fa = document.activeElement?.closest?.("[data-id],[data-a],[data-v],[data-k]"), key = fa && ["a", "v", "k", "id"].map(k => fa.dataset[k] && !(k === "id" && fa.matches(".det")) ? `[data-${k}="${CSS.escape(fa.dataset[k])}"]` : "").find(Boolean);
  document.body.className = kind === "פרילנס" ? "free" : "";
  const anim = !$(".det:not(.off)");
  $("#app").innerHTML = `<div class="shell ${view === "more" ? "wide" : ""}"><header class="head"><h1>${NAV.find(x => x[0] === view)[2]}</h1>
  ${view === "more" ? "" : `<div class="seg" role="group" aria-label="סוג עבודה">${["שכיר", "פרילנס"].map(k => `<button data-k="${k}" aria-pressed="${k === kind}">${k}<span>${jobs.filter(x => x.k === k && bucket(x) === view).length}</span></button>`).join("")}</div>`}</header>
  <main class="list" data-v="${view + kind}">${list()}</main>
  ${j && view !== "more" || j && !wide ? `<section class="det" data-id="${E(j.id)}" aria-label="פירוט" ${anim ? "" : 'style="animation:none"'}>${detail(j)}</section>` : `<div class="none">בחר משרה מהרשימה</div>`}
  <nav class="nav" aria-label="ראשי">${NAV.map(([v, i, t]) => `<button data-v="${v}" ${v === view ? 'aria-current="page"' : ""}>${ic(i)}<span>${t}${wide || v === "more" || !n(v) ? "" : `<i>${n(v)}</i>`}</span>${wide && v !== "more" ? `<i>${n(v)}</i>` : ""}</button>`).join("")}</nav></div>`;
  $(".list").scrollTop = top; if (dt && $(".dbody")) $(".dbody").scrollTop = dt;
  if (key) document.querySelector(key)?.focus({ preventScroll: true });
}
let tt;
function toast(t, undo) { const b = $("#toast"); b.innerHTML = `<span>${E(t)}</span>${undo ? "<button>ביטול</button>" : ""}`; b.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => b.classList.remove("on"), 6000); if (undo) b.querySelector("button").onclick = () => { b.classList.remove("on"); undo(); }; }
const open = id => { const was = cur; cur = id; if (innerWidth < 900 && !was) history.pushState({ d: 1 }, ""); render(); $(".dbody").scrollTop = 0; };
const close = () => { if (history.state?.d) history.back(); else { cur = null; render(); } };
addEventListener("popstate", () => { if (innerWidth < 900) { cur = null; render(); } });

function ask(j) {
  const d = $("#dlg"), f = free(j);
  d.innerHTML = `<form method="dialog"><h2 id="dlg-t">${B(j.t)}, ${B(j.c)}</h2>
  <p>${j.auto ? "אחרי האישור נשלחים בשמך: שם, מייל, טלפון, קישור לאתר, קורות חיים (" + E(CV[j.cv]) + ") וההודעה הזו." : f ? "ההצעה נכנסת לתור, וקלוד מגיש אותה כשתכתוב לו \"תגיש\"." : "האתר הזה דורש מילוי ידני, אז המשרה נכנסת לתור, וקלוד מגיש כשתכתוב לו \"תגיש\". קורות חיים: " + E(CV[j.cv]) + "."}</p>
  <label for="nt">${f ? "מחיר וזמינות" : "הודעה למעסיק"}</label><textarea id="nt" maxlength="3000" ${/^[\x00-\x7f]+$/.test(j.note || "") && j.note ? 'dir="ltr"' : 'dir="auto"'}>${E(drafts[j.id] ?? j.note ?? "")}</textarea><p class="err" role="alert" hidden>צריך לכתוב מחיר.</p>
  <div class="act"><button class="btn go" type="button" id="ok">${j.auto ? "אשר ושלח" : "הכנס לתור"}</button><button class="btn">ביטול</button></div></form>`;
  const n = $("#nt"); n.oninput = () => { drafts[j.id] = n.value; mem.set("drafts", drafts); };
  $("#ok").onclick = async e => {
    if (f && !n.value.trim()) { d.querySelector(".err").hidden = false; return n.focus(); }
    const k = jobs.find(x => x.id === j.id); if (!k || !can(k)) return d.close();
    e.target.disabled = true; const v = n.value.trim(); d.close();
    if (await patch(j.id, { ap: { note: v, ts: new Date().toISOString() } })) { delete drafts[j.id]; mem.set("drafts", drafts); toast(j.auto ? "אושר. ההגשה תצא מהמחשב." : "נכנס לתור ההגשות."); }
  };
  d.showModal();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("#app button"); if (!b) return;
  const { a, v, k, id } = b.dataset, j = jobs.find(x => x.id === cur);
  if (v) { view = v; cur = null; low = false; render(); }
  else if (k) { kind = k; mem.set("kind", k); cur = null; low = false; render(); }
  else if (id) { if (view === "more" && innerWidth >= 900) { const x = jobs.find(y => y.id === id); patch(id, { mark: null }).then(ok => ok && toast(`${x.c} חזרה לרשימה`)); } else open(id); }
  else if (a === "low") { low = true; render(); } else if (a === "back") close(); else if (a === "apply") ask(j);
  else if (a === "cancel") patch(j.id, { ap: null });
  else if (a === "star" || a === "no") {
    const was = j.u_.mark ?? null, m = was === a ? null : a;
    if (a === "no" && m && innerWidth < 900) close();
    if (await patch(j.id, { mark: m }) && m) toast(a === "no" ? "הוסרה מהרשימה" : "נשמרה במעניין", () => patch(j.id, { mark: was }));
  }
  else if (a === "install") { install.prompt(); await install.userChoice; install = null; render(); }
  else if (a === "logout") { await sb.auth.signOut({ scope: "local" }); mem.set("cache", null); mem.set("drafts", {}); uid = null; jobs = []; login(); }
});
addEventListener("beforeinstallprompt", e => { e.preventDefault(); install = e; if (view === "more") render(); });
let w = innerWidth >= 900; addEventListener("resize", () => { if (w !== innerWidth >= 900) { w = !w; cur = null; render(); } });

function login() {
  $("#app").innerHTML = `<form class="login"><img src="icons/192.png" alt=""><h1>לוח משרות</h1><p>הכניסה היא עם המייל והסיסמה של צייד הדירות.</p>
  <label>מייל<input name="e" type="email" autocomplete="username" dir="ltr" required></label><label>סיסמה<input name="p" type="password" autocomplete="current-password" dir="ltr" required></label><p class="err" role="alert"></p><button class="btn go" style="max-width:none">כניסה</button></form>`;
  $(".login").onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = f.querySelector("button"); b.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
    if (error) { b.disabled = false; f.querySelector(".err").textContent = /invalid login/i.test(error.message) ? "המייל או הסיסמה לא נכונים." : "הכניסה לא הצליחה. בדוק את החיבור ונסה שוב."; return; }
    start(data.user);
  };
}
function start(u) { uid = u.id; const c = mem.get("cache"); if (c?.uid === uid) take(c.data); render(); load(); }
const { data } = await sb.auth.getSession();
data.session ? start(data.session.user) : login();
setInterval(() => { if (!document.hidden && !$("#dlg").open) load(); }, 45e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#dlg").open) load(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
