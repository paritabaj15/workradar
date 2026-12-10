/* WorkRadar app: plain JavaScript, no build step. Hash routes:
   #dashboard  #feed  #meetings  #meeting-<ID>  #team  #search  #item-<ID>  #empty-state  #error-state */
{
const NOW = Date.now(), MIN = 60000, HR = 3600000;
const TEAM = window.WR_TEAM, MEMBERS = TEAM.filter(t => t.id !== "you");
const SRC = { slack: "Slack", jira: "Jira", github: "GitHub", email: "Email", calendar: "Calendar" };
const KEY = "workradar.v1";
const $ = s => document.querySelector(s);
const app = $("#app"), layer = $("#layer"), side = $("#side"), tip = $("#tip");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- icons (stroke icons, 24px grid) ---------- */
const P = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  userx: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  spark: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2zM19 3v4M21 5h-4"/>',
  slack: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  jira: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 12 2 2 4-4"/>',
  github: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  done: '<path d="M20 6 9 17l-5-5"/>',
  snooze: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  left: '<path d="m12 19-7-7 7-7M19 12H5"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  off: '<path d="M12 20h.01M8.5 16.43a5 5 0 0 1 7 0M2 8.82a15 15 0 0 1 4.17-2.65M10.66 5c4.01-.36 8.14.9 11.34 3.76M16.85 11.25a10 10 0 0 1 2.22 1.68M5 13a10 10 0 0 1 5.24-2.76M2 2l20 20"/>'
};
P.calendar = P.cal;
const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;

/* ---------- state ---------- */
let items = window.WR_ITEMS.map(d => ({
  ...d,
  createdAt: NOW - d.ago * MIN,
  due: d.dueIn == null ? null : NOW + d.dueIn * HR,
  doneAt: d.doneAgo != null ? NOW - d.doneAgo * MIN : null,
  snoozedUntil: null,
  thread: (d.thread || []).map(m => ({ ...m, at: NOW - m.ago * MIN })),
  log: []
}));
const seed = JSON.parse(JSON.stringify(items));
const meetings = (window.WR_MEETINGS || []).map(m => {
  const d = new Date(NOW + m.startIn * HR);
  d.setMinutes(Math.round(d.getMinutes() / 5) * 5, 0, 0);
  return { ...m, start: +d };
}).sort((a, b) => a.start - b.start);
let ov = {};
try { ov = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { ov = {}; }
for (const it of items) if (ov[it.id]) Object.assign(it, ov[it.id]);
const save = it => { ov[it.id] = { assignee: it.assignee, status: it.status, doneAt: it.doneAt, snoozedUntil: it.snoozedUntil, log: it.log }; try { localStorage.setItem(KEY, JSON.stringify(ov)); } catch (e) {} };

const ui = { filter: "all", src: "all", sort: "score", q: "", act: "all", mf: "critical", githubDown: false, brief: null, briefState: "idle", briefErr: "", ai: null, dirty: false };

/* ---------- helpers ---------- */
const byId = id => items.find(i => i.id === id);
const mtg = id => meetings.find(m => m.id === id);
const person = id => TEAM.find(t => t.id === id);
const pname = id => id ? (person(id)?.name || id) : "Unassigned";
const first = id => id === "you" ? "you" : pname(id).split(" ")[0];
const ini = n => n.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
const av = (id, cls = "") => { if (!id) return `<span class="av none ${cls}" title="Unassigned">?</span>`; const p = person(id); return `<span class="av ${cls}" style="background:${p ? p.color : "#94a3b8"}" title="${esc(pname(id))}">${esc(p ? (id === "you" ? "YO" : ini(p.name)) : ini(id))}</span>`; };
const avName = n => { const p = TEAM.find(t => t.name === n); return p ? av(p.id) : `<span class="av" style="background:#94a3b8">${esc(ini(n))}</span>`; };
const hhmm = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const rel = t => { const m = Math.round((Date.now() - t) / MIN); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.round(m / 60); return h < 24 ? h + " h ago" : Math.round(h / 24) + (h < 48 ? " day ago" : " days ago"); };
const dur = m => m < 60 ? m + " min" : Math.round(m / 60) + (m < 120 ? " hour" : " hours");
const dayDiff = t => { const a = new Date(NOW); a.setHours(0, 0, 0, 0); const b = new Date(t); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); };
const dayName = t => { const d = dayDiff(t); return d === 0 ? "Today" : d === 1 ? "Tomorrow" : new Date(t).toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" }); };
const inTxt = t => { const m = Math.round((t - Date.now()) / MIN); return m < 60 ? "in " + Math.max(m, 0) + " min" : m < 24 * 60 ? "in " + (Math.round(m / 6) / 10).toString() + " h" : dayName(t).toLowerCase(); };
function dueText(it) {
  if (!it.due) return "";
  const h = (it.due - Date.now()) / HR;
  if (h < 0) return "Overdue " + Math.max(1, Math.round(-h)) + " h";
  if (h < 1) return "Due in " + Math.max(1, Math.round(h * 60)) + " min";
  if (h <= 12) return "Due in " + Math.round(h) + " h";
  if (dayDiff(it.due) === 1) return "Due tomorrow";
  return "Due " + new Date(it.due).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
}
const isSnoozed = it => it.snoozedUntil && it.snoozedUntil > Date.now();
const isOpen = it => it.status !== "done" && !isSnoozed(it);
const lc1 = t => t ? t[0].toLowerCase() + t.slice(1) : "";
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);

/* ---------- prioritisation (explainable scoring) ---------- */
function scoreOf(it) {
  const r = [];
  const add = (pts, why, hot) => r.push({ pts, why, hot });
  add({ P0: 40, P1: 28, P2: 16, P3: 6 }[it.priority] || 10, "Priority " + it.priority + " in " + SRC[it.source], it.priority === "P0");
  if (it.due) {
    const h = (it.due - Date.now()) / HR;
    if (h < 0) add(30, "Overdue", true);
    else if (h <= 4) add(22, "Due within 4 hours", true);
    else if (h <= 24) add(12, "Due in the next day");
  }
  if (it.status === "blocked") add(12, pname(it.assignee).split(" ")[0] + " is blocked", true);
  if (it.blockedFor > 1440) add(6, "Stuck for over a day");
  const unblocks = items.filter(o => o.status === "blocked" && o.blockedOn === it.id);
  if (unblocks.length && it.status !== "blocked") add(10 * unblocks.length, "Unblocks " + unblocks.map(o => first(o.assignee)).join(", "), true);
  if (it.customer) add(10, "Customer impact");
  if ((it.tags || []).includes("security")) add(8, "Security risk");
  if (meetings.some(m => m.critical && m.start > Date.now() && m.start - Date.now() < 24 * HR && m.related.includes(it.id))) add(6, "On a critical meeting's agenda");
  if (it.mentionsYou) add(8, "Asks you directly");
  if (!it.assignee) add(8, "No owner yet", true);
  const s = Math.min(99, r.reduce((a, b) => a + b.pts, 0));
  return { s, r: r.sort((a, b) => b.pts - a.pts) };
}
const sc = it => scoreOf(it).s;
const hot = it => it.status !== "done" && (sc(it) >= 70 || (it.due && it.due < Date.now()));
const ranked = () => items.filter(isOpen).sort((a, b) => sc(b) - sc(a));
const needsYou = () => ranked().filter(it => (it.assignee === "you" || !it.assignee || it.mentionsYou) && (it.priority === "P0" || (it.due && it.due - Date.now() <= 8 * HR)));
const blocked = () => ranked().filter(it => it.status === "blocked");
const doneToday = () => items.filter(it => it.status === "done" && it.doneAt && Date.now() - it.doneAt < 16 * HR).sort((a, b) => b.doneAt - a.doneAt);
const unblocker = b => { const o = b.blockedOn && byId(b.blockedOn); return o && o.status !== "done" ? o : null; };
const upcoming = () => meetings.filter(m => m.start + m.dur * MIN > Date.now());
const critMeetings = () => upcoming().filter(m => m.critical && m.start - Date.now() < 36 * HR);
const overdueN = () => ranked().filter(i => i.due && i.due < Date.now()).length;

/* ---------- small renderers ---------- */
const srcIc = s => `<span class="srcic ${s}" title="${SRC[s]}" aria-label="${SRC[s]}">${ic(s)}</span>`;
const prPill = it => `<span class="pill ${it.priority === "P0" ? "crit" : it.priority === "P1" ? "warn" : ""}">${esc(it.priority)}</span>`;
const stPill = it => isSnoozed(it) ? `<span class="pill brand">${ic("snooze")} Snoozed until ${esc(hhmm(it.snoozedUntil))}</span>`
  : { open: `<span class="pill">Open</span>`, blocked: `<span class="pill crit">Blocked</span>`, review: `<span class="pill brand">In review</span>`, done: `<span class="pill good">Done</span>` }[it.status];
const dueSpan = it => it.status === "done" || !it.due ? "" : `<span class="due ${it.due < Date.now() ? "late" : ""}">${esc(dueText(it))}</span>`;
const terms = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
const hl = (t, q) => { let s = esc(t); for (const w of terms(q)) s = s.replace(new RegExp("(" + esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); return s; };

function row(it, rank, o = {}) {
  const s = sc(it), h = hot(it);
  const acts = it.status === "done"
    ? `<button class="ib" data-act="reopen" data-id="${esc(it.id)}" title="Reopen" aria-label="Reopen ${esc(it.id)}">${ic("undo")}</button>`
    : isSnoozed(it) ? `<button class="ib" data-act="unsnooze" data-id="${esc(it.id)}" title="Unsnooze" aria-label="Unsnooze ${esc(it.id)}">${ic("refresh")}</button>`
    : `<button class="ib" data-act="assign" data-id="${esc(it.id)}" title="Assign" aria-label="Assign ${esc(it.id)}">${ic("userplus")}</button><button class="ib" data-act="done" data-id="${esc(it.id)}" title="Mark done" aria-label="Mark ${esc(it.id)} done">${ic("done")}</button><button class="ib" data-act="snooze" data-id="${esc(it.id)}" title="Snooze" aria-label="Snooze ${esc(it.id)}">${ic("snooze")}</button>`;
  return `<li class="it">
    ${srcIc(it.source)}
    <div>
      <a class="t" href="#item-${esc(it.id)}">${rank ? `<span class="muted">${rank}.</span> ` : ""}${o.q ? hl(it.title, o.q) : esc(it.title)}</a>
      <div class="m">${av(it.assignee)}<span>${esc(pname(it.assignee))}</span><span>${esc(it.id)}</span>${it.status !== "open" || isSnoozed(it) ? stPill(it) : ""}${dueSpan(it)}</div>
      ${o.q ? `<div class="why">${hl(it.body.slice(0, 150), o.q)}…</div>` : o.why && it.status !== "done" ? `<div class="why">${esc(scoreOf(it).r.slice(0, 3).map(x => x.why).join(" · "))}</div>` : ""}
    </div>
    <div class="r">${prPill(it)}<span class="sc ${h ? "hot" : ""}" title="Priority score">${it.status === "done" ? "–" : s}</span>${o.actions === false ? "" : `<span class="acts">${acts}</span>`}</div>
  </li>`;
}
const stateBlock = (kind, icon, title, text, actions) => `<section class="state ${kind}"><div class="big">${ic(icon)}</div><h2>${title}</h2><p>${text}</p><div class="acts">${actions}</div></section>`;
const banner = () => ui.githubDown ? `<div class="banner" role="alert">${ic("off")}<span><b>GitHub did not sync.</b> Pull requests and alerts may be up to 14 minutes old.</span><span class="sp"></span><button class="btn" data-act="retry-gh">${ic("refresh")} Retry sync</button></div>` : "";

/* ---------- sidebar ---------- */
function renderSide(nav) {
  const ago = { slack: 1, jira: 2, github: ui.githubDown ? 14 : 3, email: 1, calendar: 5 };
  const N = [["dashboard", "dash", "Dashboard"], ["feed", "list", "Priority feed", needsYou().length], ["meetings", "cal", "Meetings", critMeetings().length, true], ["team", "users", "Team"], ["search", "search", "Search"]];
  side.innerHTML = `<a class="logo" href="#dashboard"><span class="mk">${ic("activity")}</span>WorkRadar</a>
  <nav class="nav" aria-label="Main">${N.map(([k, i, l, n, soft]) => `<a href="#${k}" ${nav === k ? 'aria-current="page"' : ""}>${ic(i)}<span class="lbl">${l}</span>${n ? `<span class="badge" ${soft ? 'style="background:var(--brand)"' : ""}>${n}</span>` : ""}</a>`).join("")}</nav>
  <div class="sidesrc"><div class="sidelabel">Connected sources</div><ul class="srcs">${Object.keys(SRC).map(k => `<li><i class="dot ${k === "github" && ui.githubDown ? "bad" : ""}"></i>${SRC[k]}<span class="when">${k === "github" && ui.githubDown ? "failed" : ago[k] + "m ago"}</span></li>`).join("")}</ul></div>
  <div class="sidefoot"><div style="margin-bottom:6px">Demo · mock data</div><button data-act="toggle-gh">${ui.githubDown ? "Fix" : "Simulate"} GitHub sync error</button><button data-act="reset">Reset demo data</button></div>`;
}

/* ---------- AI summary ---------- */
function rulesBrief() {
  const r = ranked(), ny = needsYou(), bl = blocked(), dn = doneToday(), cm = critMeetings();
  const out = [];
  if (!r.length) return [{ k: "top", t: "Nothing is open. Everything is done or snoozed." }];
  const t = r[0];
  out.push({ k: "top", t: `${t.title} (${t.id}), owned by ${t.assignee ? pname(t.assignee) : "nobody yet"}. ${t.suggestion || ""}` });
  const mine = ny.filter(i => i.id !== t.id);
  if (mine.length) out.push({ k: "you", t: `${plural(mine.length, "item", "items")}: ${mine.slice(0, 4).map(i => `${i.title.replace(/:.*/, "")} (${lc1(dueText(i)) || i.priority})`).join("; ")}.` });
  if (bl.length) {
    const fix = bl.map(unblocker).filter(Boolean)[0];
    out.push({ k: "blocked", t: `${bl.map(b => `${first(b.assignee)} on ${b.id}`).join(", ")}.${fix ? ` Finishing ${fix.id} (${first(fix.assignee)}) unblocks ${first(bl.find(b => b.blockedOn === fix.id).assignee)}.` : ""}` });
  } else out.push({ k: "blocked", t: "Nobody is blocked right now." });
  if (cm.length) out.push({ k: "meet", t: `${cm[0].title}, ${inTxt(cm[0].start)}. ${cm[0].prep}` });
  if (dn.length) out.push({ k: "done", t: `${plural(dn.length, "item", "items")} closed, including ${dn.slice(0, 3).map(d => d.title.replace(/ \((merged|closed|done)\)/, "")).join("; ")}.` });
  return out;
}
const BK = { top: ["alert", "crit", "Top priority"], you: ["inbox", "", "Needs your action"], blocked: ["userx", "warn", "Who is blocked"], meet: ["cal", "", "Next critical meeting"], done: ["check", "good", "Done today"] };

async function askClaude() {
  if (!ui.ai) return;
  ui.briefState = "loading"; renderBrief();
  const data = {
    now: new Date().toString(),
    open: ranked().map(i => ({ id: i.id, source: SRC[i.source], title: i.title, status: i.status, owner: pname(i.assignee), due: dueText(i), priority: i.priority, score: sc(i), blockedBy: i.blockedBy || null, detail: i.body })),
    doneToday: doneToday().map(i => ({ id: i.id, title: i.title, owner: pname(i.assignee) })),
    meetings: critMeetings().map(m => ({ title: m.title, starts: inTxt(m.start), why: m.why, related: m.related }))
  };
  const prompt = `You are WorkRadar, an assistant that briefs an engineering manager on their team's day. The items below come from Slack, Jira, GitHub, email and calendar, already scored for priority (higher = more urgent).
Write a short brief with exactly these keys, one or two plain sentences each (max 35 words per key), using first names and item ids, no markdown:
"top": the single biggest risk and the concrete action to take,
"you": what needs the manager personally today,
"blocked": who is blocked and the one action that unblocks the most people,
"meet": the next critical meeting and how to prepare,
"done": what got done today.
Return only JSON: {"top":"...","you":"...","blocked":"...","meet":"...","done":"..."}
Data:
${JSON.stringify(data)}`;
  try {
    const res = await ui.ai(prompt, { modelTier: "default" });
    const t = res.text; let j;
    try { j = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { j = { top: t }; }
    ui.brief = { at: Date.now(), parts: Object.keys(BK).filter(k => j[k]).map(k => ({ k, t: String(j[k]) })) };
    ui.briefState = "idle"; ui.dirty = false;
  } catch (e) {
    ui.briefState = "error";
    ui.briefErr = e && e.code === "rate_limited" ? "Claude is busy right now. Try again in a minute." : e && e.code === "not_granted" ? "AI access was not allowed for this page." : "Claude could not write the summary this time.";
  }
  renderBrief();
}
function briefHTML() {
  const useAI = !!ui.brief;
  const parts = useAI ? ui.brief.parts : rulesBrief();
  const meta = useAI ? `Written by Claude at ${hhmm(ui.brief.at)}.${ui.dirty ? " Work changed since then." : ""}` : `Instant summary · updates as work changes`;
  return `<section class="card ai ${ui.briefState === "loading" ? "loading" : ""}" id="brief" aria-live="polite">
    <header><h2><span class="ibox" style="width:30px;height:30px">${ic("spark")}</span>AI summary</h2><span class="tag">${useAI ? "Claude" : "Auto"}</span></header>
    <div class="body"><ul>${parts.map(p => { const b = BK[p.k] || BK.top; return `<li><span class="ibox ${b[1]}">${ic(b[0])}</span><div><b>${b[2]}</b><p>${esc(p.t)}</p></div></li>`; }).join("")}</ul></div>
    <div class="foot">${ui.briefState === "loading" ? "<span>Claude is reading 5 sources…</span>" : ui.briefState === "error" ? `<span class="err">${esc(ui.briefErr)}</span>` : `<span>${meta}</span>`}<span class="sp"></span>
      ${useAI ? `<button class="btn" data-act="ai-reset">Instant view</button>` : ""}${ui.ai ? `<button class="btn pri" data-act="ai">${ic("spark")} ${useAI ? "Regenerate" : "Write with Claude"}</button>` : ""}</div>
  </section>`;
}
function renderBrief() { const b = $("#brief"); if (b) b.outerHTML = briefHTML(); }

/* ---------- charts ---------- */
function workload(list = MEMBERS) {
  const rows = list.map(m => {
    const mine = items.filter(i => i.assignee === m.id && isOpen(i));
    return { m, open: mine.filter(i => i.status === "open").length, review: mine.filter(i => i.status === "review").length, blocked: mine.filter(i => i.status === "blocked").length, total: mine.length };
  }).sort((a, b) => b.total - a.total);
  const max = Math.max(4, ...rows.map(r => r.total));
  const seg = (r, k, l) => r[k] ? `<i class="${k}" style="width:${r[k] / max * 100}%" data-tip="${esc(r.m.name)}: ${r[k]} ${l}"></i>` : "";
  return `<div class="wl" role="img" aria-label="Open items per team member">${rows.map(r => `<div class="wlr"><a class="who" href="#team">${av(r.m.id)}<span>${esc(r.m.name.split(" ")[0])}</span></a><div class="bar">${seg(r, "open", "open")}${seg(r, "review", "in review")}${seg(r, "blocked", "blocked")}</div><span class="n">${plural(r.total, "item", "items")}</span></div>`).join("")}</div>
  <div class="legend"><span><i style="background:var(--w-open)"></i>Open</span><span><i style="background:var(--w-review)"></i>In review</span><span><i style="background:var(--w-blocked)"></i>Blocked</span></div>`;
}
function donut() {
  const open = ranked(), keys = ["slack", "jira", "github", "email"];
  const n = keys.map(k => open.filter(i => i.source === k).length), tot = n.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const arcs = keys.map((k, i) => { if (!n[i]) return ""; const pct = n[i] / tot * 100, s = acc, L = Math.max(pct - 1.2, .5); acc += pct;
    return `<circle cx="80" cy="80" r="62" fill="none" stroke="var(--s-${k})" stroke-width="20" pathLength="100" stroke-dasharray="${L} ${100 - L}" stroke-dashoffset="${-s}" transform="rotate(-90 80 80)" data-tip="${SRC[k]}: ${n[i]} open (${Math.round(pct)}%)"/>`; }).join("");
  return `<div class="donut"><svg viewBox="0 0 160 160" role="img" aria-label="Open items by source">${arcs}<text x="80" y="80" text-anchor="middle" font-size="30" font-weight="700" fill="currentColor">${open.length}</text><text x="80" y="100" text-anchor="middle" font-size="13" fill="var(--mute)">open items</text></svg>
  <ul class="dleg">${keys.map((k, i) => `<li><i style="background:var(--s-${k})"></i><span>${SRC[k]}</span><b>${n[i]}</b></li>`).join("")}</ul></div>`;
}

/* ---------- activity ---------- */
function activity() {
  const ev = [], since = Date.now() - 12 * HR;
  for (const it of items) {
    if (it.status === "done" && it.doneAt > since) ev.push({ at: it.doneAt, kind: "done", who: pname(it.assignee), html: `completed <a class="lk" href="#item-${esc(it.id)}">${esc(it.title.replace(/ \((merged|closed|done)\)/, ""))}</a>` });
    if (it.createdAt > since && it.status !== "done") ev.push({ at: it.createdAt, kind: "new", who: it.from || it.reporter, html: `raised <a class="lk" href="#item-${esc(it.id)}">${esc(it.title)}</a>` });
    for (const m of it.thread) if (m.at > since && !/bot$/i.test(m.who)) ev.push({ at: m.at, kind: "comment", who: m.who, html: `on <a class="lk" href="#item-${esc(it.id)}">${esc(it.id)}</a>: “${esc(m.text)}”` });
    for (const l of it.log) ev.push({ at: l.at, kind: "you", who: "You", html: esc(l.text) });
  }
  const f = ui.act === "all" ? ev : ev.filter(e => e.kind === ui.act);
  return f.sort((a, b) => b.at - a.at).slice(0, 8);
}

/* ---------- views ---------- */
function vDashboard() {
  const r = ranked(), ny = needsYou(), bl = blocked(), dn = doneToday(), cm = critMeetings();
  const ppl = [...new Set(bl.map(b => b.assignee))];
  const hr = new Date().getHours(), hi = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const kpi = (f, icon, tone, label, n, sub) => `<a class="card kpi c3" href="#feed" data-f="${f}"><div class="top"><span>${label}</span><span class="ibox ${tone}">${ic(icon)}</span></div><b>${n}</b><small>${sub}</small></a>`;
  const ev = activity();
  return `<div class="phead"><div><h1>${hi}</h1><p>${esc(today)} · ${r.length ? `${plural(ny.length, "action needs", "actions need")} you and ${plural(ppl.length, "team member is", "team members are")} blocked.` : "All clear."}</p></div>
    <span class="small" style="display:flex;gap:6px;align-items:center">${ic("refresh")} Synced ${ui.githubDown ? "4 of 5 sources" : "all 5 sources"} · 1 min ago</span></div>
  ${banner()}
  <div class="grid">
    ${kpi("attention", "alert", "crit", "Immediate Actions Required", ny.length, overdueN() ? `${overdueN()} overdue` : "Due within 8 hours")}
    ${kpi("blocked", "userx", "warn", "Blocked Team Members", ppl.length, `${plural(bl.length, "item", "items")} waiting`)}
    ${kpi("done", "check", "good", "Completed Today", dn.length, "Merged, shipped or closed")}
    ${kpi("all", "inbox", "", "Open Work Items", r.length, "Across Slack, Jira, GitHub, Email")}

    <div class="c8">${briefHTML()}</div>
    <section class="card c4"><header><h2>${ic("cal")} Critical meetings</h2><a href="#meetings">All ${ic("right")}</a></header>
      ${cm.length ? cm.slice(0, 4).map(m => `<div class="mt"><div class="tm">${esc(hhmm(m.start))}<small>${esc(dayDiff(m.start) ? "Tomorrow" : inTxt(m.start))}</small></div><div><a class="nm" href="#meeting-${esc(m.id)}">${esc(m.title)}</a><div class="why">${esc(m.why)}</div><div class="small" style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="avs">${m.attendees.slice(0, 4).map(a => av(a)).join("")}</span>${m.source === "email" ? "From email invite" : "Calendar"}</div></div></div>`).join("") : `<p class="small">No critical meetings in the next day.</p>`}
    </section>

    <section class="card flush c8"><header><h2>${ic("list")} Top priorities today</h2><a href="#feed">Priority feed ${ic("right")}</a></header>
      <ul class="list" style="margin-top:12px">${r.slice(0, 6).map((it, i) => row(it, i + 1)).join("")}</ul></section>
    <section class="card c4"><header><h2>${ic("userx")} Who is blocked</h2><a href="#feed" data-f="blocked">View ${ic("right")}</a></header>
      ${bl.length ? `<ul class="rows">${bl.map(b => { const u = unblocker(b); const dz = b.blockedOn && byId(b.blockedOn)?.status === "done"; return `<li>${av(b.assignee)}<div><div class="nm">${esc(pname(b.assignee))}</div><a class="lk" href="#item-${esc(b.id)}">${esc(b.title)}</a><div class="sub">${u ? `Waiting on ${esc(u.id)} (${esc(first(u.assignee))})` : dz ? `${esc(b.blockedOn)} is done. Check in to resume.` : esc(b.blockedBy.split(";")[0])}</div></div><span class="pill ${b.blockedFor > 1440 ? "crit" : "warn"}">${esc(rel(NOW - (b.blockedFor || 0) * MIN).replace(" ago", ""))}</span></li>`; }).join("")}</ul>` : `<p class="small">Nobody is blocked.</p>`}</section>

    <section class="card c8"><header><h2>${ic("users")} Team workload</h2><a href="#team">Team ${ic("right")}</a></header>
      <div class="teamhead"><b>${MEMBERS.length}</b><div><div style="font-weight:600">Team members</div><div class="small">${r.filter(i => i.assignee && i.assignee !== "you").length} open items assigned · ${MEMBERS.filter(m => m.away).length} out tomorrow</div></div><span class="avs" style="margin-left:auto">${MEMBERS.map(m => av(m.id)).join("")}</span></div>
      ${workload()}</section>
    <section class="card c4"><header><h2>${ic("pie")} Open work by source</h2></header>${donut()}</section>

    <section class="card c12"><header><h2>${ic("activity")} What happened today</h2><div class="seg" role="group" aria-label="Activity filter">${[["all", "All activity"], ["done", "Completed"], ["comment", "Comments"], ["new", "New items"]].map(([k, l]) => `<button data-actf="${k}" aria-pressed="${ui.act === k}">${l}</button>`).join("")}</div></header>
      ${ev.length ? `<ul class="rows">${ev.map(e => `<li>${avName(e.who)}<div><span class="nm">${esc(e.who)}</span> ${e.html}</div><span class="when">${e.kind === "done" ? `<span class="pill good">Done</span> ` : ""}${esc(hhmm(e.at))}</span></li>`).join("")}</ul>` : `<p class="small">No activity of this kind today.</p>`}</section>
  </div>`;
}

function feedList() {
  let l;
  switch (ui.filter) {
    case "attention": l = needsYou(); break;
    case "blocked": l = blocked(); break;
    case "mine": l = ranked().filter(i => i.assignee === "you"); break;
    case "unassigned": l = ranked().filter(i => !i.assignee); break;
    case "snoozed": l = items.filter(i => i.status !== "done" && isSnoozed(i)); break;
    case "done": l = items.filter(i => i.status === "done").sort((a, b) => b.doneAt - a.doneAt); break;
    default: l = ranked();
  }
  if (ui.src !== "all") l = l.filter(i => i.source === ui.src);
  if (ui.sort === "due") l = [...l].sort((a, b) => (a.due ?? 9e15) - (b.due ?? 9e15));
  if (ui.sort === "new") l = [...l].sort((a, b) => b.createdAt - a.createdAt);
  return l;
}
function vFeed(forceEmpty) {
  const l = forceEmpty ? [] : feedList();
  const cnt = { all: ranked().length, attention: needsYou().length, blocked: blocked().length, mine: ranked().filter(i => i.assignee === "you").length, unassigned: ranked().filter(i => !i.assignee).length, snoozed: items.filter(i => i.status !== "done" && isSnoozed(i)).length, done: items.filter(i => i.status === "done").length };
  const F = [["all", "All open"], ["attention", "Action required"], ["blocked", "Blocked"], ["mine", "Mine"], ["unassigned", "Unassigned"], ["snoozed", "Snoozed"], ["done", "Done"]];
  const empty = forceEmpty
    ? stateBlock("", "check", "You're all caught up", "No open work across Slack, Jira, GitHub and email. New items will show up here as soon as they arrive.", `<a class="btn pri big" href="#dashboard">Back to dashboard</a><a class="btn big" href="#feed">Show real feed</a>`)
    : stateBlock("", "inbox", "Nothing in this view", ui.filter === "snoozed" ? "No snoozed items. Snoozed work comes back to the feed on its own." : "No items match these filters.", `<button class="btn pri big" data-act="clear-f">Show all open items</button>`);
  return `<div class="phead"><div><h1>Priority feed</h1><p>${forceEmpty ? "Empty state preview" : "All open work, ranked by urgency, impact and who is waiting."}</p></div></div>
  ${banner()}
  <section class="card flush">
    <div class="ctl"><div class="seg" role="group" aria-label="View">${F.map(([k, t]) => `<button data-filter="${k}" aria-pressed="${!forceEmpty && ui.filter === k}">${t} <span class="small">${forceEmpty ? 0 : cnt[k]}</span></button>`).join("")}</div><span class="sp"></span>
      <select id="srcf" aria-label="Source"><option value="all">All sources</option>${["slack", "jira", "github", "email"].map(k => `<option value="${k}" ${ui.src === k ? "selected" : ""}>${SRC[k]}</option>`).join("")}</select>
      <select id="sort" aria-label="Sort"><option value="score" ${ui.sort === "score" ? "selected" : ""}>Sort: Priority</option><option value="due" ${ui.sort === "due" ? "selected" : ""}>Sort: Due soonest</option><option value="new" ${ui.sort === "new" ? "selected" : ""}>Sort: Newest</option></select></div>
    ${l.length ? `<ul class="list">${l.map((it, i) => row(it, ui.filter === "done" || ui.filter === "snoozed" ? "" : i + 1, { why: true })).join("")}</ul>` : empty}
  </section>`;
}

function vDetail(id) {
  const it = byId(id);
  if (!it) return `<div class="card" style="margin-top:20px">${stateBlock("err", "alert", "We couldn't find that item", `There is no item called “${esc(id)}”. It may have been deleted in its source tool, or the link is wrong.`, `<a class="btn pri big" href="#feed">Go to priority feed</a><a class="btn big" href="#search">Search instead</a>`)}</div>`;
  const { s, r } = scoreOf(it), h = hot(it), rank = ranked().indexOf(it) + 1, mx = Math.max(...r.map(x => x.pts));
  const rel2 = (it.related || []).map(byId).filter(Boolean), ms = meetings.filter(m => m.related.includes(it.id) && m.start > Date.now());
  const acts = it.status === "done" ? `<button class="btn big" data-act="reopen" data-id="${esc(it.id)}">${ic("undo")} Reopen</button>`
    : `<button class="btn pri big" data-act="assign" data-id="${esc(it.id)}">${ic("userplus")} Assign</button><button class="btn big" data-act="done" data-id="${esc(it.id)}">${ic("done")} Mark done</button>${isSnoozed(it) ? `<button class="btn big" data-act="unsnooze" data-id="${esc(it.id)}">${ic("refresh")} Unsnooze</button>` : `<button class="btn big" data-act="snooze" data-id="${esc(it.id)}">${ic("snooze")} Snooze</button>`}`;
  return `<a class="back" href="#feed">${ic("left")} Priority feed</a>
  <div class="grid">
    <div class="c8" style="display:grid;gap:20px;align-content:start">
      <section class="card">
        <div class="dmeta">${srcIc(it.source)}<span class="small">${esc(SRC[it.source])}${it.channel ? " " + esc(it.channel) : ""} · ${esc(it.kind)} · ${esc(it.id)}</span>${prPill(it)}${stPill(it)}${dueSpan(it) ? `<span class="pill ${it.due < Date.now() ? "crit" : ""}">${ic("clock")} ${esc(dueText(it))}</span>` : ""}</div>
        <h1>${esc(it.title)}</h1>
        <div class="actbar" style="margin:16px 0">${acts}</div>
        ${it.status === "blocked" ? `<div class="blk">${ic("userx")}<div><b>Blocked:</b> ${esc(it.blockedBy)}${unblocker(it) ? ` · <a href="#item-${esc(unblocker(it).id)}" style="text-decoration:underline">Open ${esc(unblocker(it).id)}</a>` : ""}</div></div>` : ""}
        <p class="lead">${esc(it.body)}</p>
        ${it.suggestion && it.status !== "done" ? `<div class="next"><span class="ibox">${ic("spark")}</span><div><b>AI suggested next step</b><br>${esc(it.suggestion)}</div></div>` : ""}
      </section>
      <section class="card"><header><h2>${ic("chat")} ${it.source === "email" ? "Email thread" : it.source === "slack" ? "Conversation" : "Activity in " + SRC[it.source]}</h2></header>
        ${it.thread.length ? `<ul class="msgs">${it.thread.map(m => `<li>${avName(m.who)}<div><span class="who">${esc(m.who)}</span> <span class="when">${esc(hhmm(m.at))} · ${esc(rel(m.at))}</span><div>${esc(m.text)}</div></div></li>`).join("")}</ul>` : `<p class="small">No comments in the source.</p>`}</section>
      <section class="card"><header><h2>${ic("activity")} WorkRadar activity</h2></header>
        ${it.log.length ? `<ul class="msgs">${it.log.slice().reverse().map(m => `<li>${av("you")}<div><span class="who">You</span> <span class="when">${esc(hhmm(m.at))}</span><div>${esc(m.text)}</div></div></li>`).join("")}</ul>` : `<p class="small">No actions yet. Assign, complete or snooze this item to see it here.</p>`}</section>
    </div>
    <div class="c4" style="display:grid;gap:20px;align-content:start">
      <section class="card"><header><h2>Priority score</h2>${rank ? `<span class="pill">#${rank} of ${ranked().length}</span>` : ""}</header>
        <div class="bigs"><b style="color:${h ? "var(--crit)" : "inherit"}">${it.status === "done" ? "–" : s}</b><span class="small">out of 99.<br>Why it ranks here:</span></div>
        <ul class="reasons">${r.map(x => `<li class="${x.hot ? "hot" : ""}"><span>${esc(x.why)}</span><span class="rb"><i style="width:${x.pts / mx * 100}%"></i></span><span>+${x.pts}</span></li>`).join("")}</ul></section>
      <section class="card"><header><h2>Details</h2></header>
        <dl class="facts"><dt>Owner</dt><dd>${av(it.assignee)}${esc(pname(it.assignee))}</dd><dt>Reported by</dt><dd>${esc(it.from || it.reporter)}</dd><dt>Project</dt><dd>${esc(it.project)}</dd><dt>Created</dt><dd>${esc(rel(it.createdAt))}</dd>${it.doneAt ? `<dt>Completed</dt><dd>${esc(hhmm(it.doneAt))}</dd>` : ""}</dl>
        <p class="small" style="margin:12px 0 0">Open in ${esc(SRC[it.source])} is disabled in this demo.</p></section>
      ${ms.length ? `<section class="card"><header><h2>${ic("cal")} Upcoming meetings</h2></header>${ms.map(m => `<div class="mt"><div class="tm">${esc(hhmm(m.start))}<small>${esc(dayName(m.start))}</small></div><div><a class="nm" href="#meeting-${esc(m.id)}">${esc(m.title)}</a></div></div>`).join("")}</section>` : ""}
      ${rel2.length ? `<section class="card flush"><header><h2>Related work</h2></header><ul class="list" style="margin-top:12px">${rel2.map(o => row(o, "", { actions: false })).join("")}</ul></section>` : ""}
    </div>
  </div>`;
}

function meetCard(m) {
  return `<div class="mt"><div class="tm">${esc(hhmm(m.start))}<small>${esc(dur(m.dur))}</small></div><div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><a class="nm" href="#meeting-${esc(m.id)}">${esc(m.title)}</a>${m.critical ? `<span class="pill crit">Critical</span>` : ""}<span class="pill">${m.source === "email" ? ic("email") + " Email invite" : ic("cal") + " Calendar"}</span></div>
    <div class="why">${esc(m.why)}</div>
    <div class="small" style="display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap"><span class="avs">${m.attendees.slice(0, 5).map(a => av(a)).join("")}</span>${m.attendees.length > 5 ? `+${m.attendees.length - 5}` : ""}<span style="display:inline-flex;gap:4px;align-items:center">${ic("pin")} ${esc(m.location)}</span><span>Linked: ${m.related.map(esc).join(", ")}</span></div>
  </div></div>`;
}
function vMeetings() {
  const l = upcoming().filter(m => ui.mf === "all" || m.critical);
  const days = [...new Set(l.map(m => dayName(m.start)))];
  return `<div class="phead"><div><h1>Meetings</h1><p>Synced from your calendar and email invites. Critical ones are linked to urgent work.</p></div>
    <div class="seg" role="group" aria-label="Meetings filter"><button data-mf="critical" aria-pressed="${ui.mf === "critical"}">Critical (${upcoming().filter(m => m.critical).length})</button><button data-mf="all" aria-pressed="${ui.mf === "all"}">All (${upcoming().length})</button></div></div>
  <div class="grid">${days.length ? days.map(d => `<section class="card c12"><header><h2>${esc(d)}</h2><span class="sub">${plural(l.filter(m => dayName(m.start) === d).length, "meeting", "meetings")}</span></header>${l.filter(m => dayName(m.start) === d).map(meetCard).join("")}</section>`).join("")
    : `<div class="card c12">${stateBlock("", "cal", "No upcoming meetings", "Your calendar is clear.", "")}</div>`}</div>`;
}
function vMeeting(id) {
  const m = mtg(id);
  if (!m) return `<div class="card" style="margin-top:20px">${stateBlock("err", "alert", "Meeting not found", "It may have been cancelled or moved in your calendar.", `<a class="btn pri big" href="#meetings">All meetings</a>`)}</div>`;
  const rel2 = m.related.map(byId).filter(Boolean);
  return `<a class="back" href="#meetings">${ic("left")} Meetings</a>
  <div class="grid">
    <div class="c8" style="display:grid;gap:20px;align-content:start">
      <section class="card"><div class="dmeta">${srcIc(m.source === "email" ? "email" : "calendar")}<span class="small">${m.source === "email" ? "From email invite" : "Calendar"} · organised by ${esc(m.organizer)}</span>${m.critical ? `<span class="pill crit">Critical</span>` : ""}</div>
        <h1>${esc(m.title)}</h1>
        <p class="lead" style="margin-top:10px">${esc(dayName(m.start))}, ${esc(hhmm(m.start))}–${esc(hhmm(m.start + m.dur * MIN))} · ${esc(m.location)} · starts ${esc(inTxt(m.start))}</p>
        <div class="next"><span class="ibox">${ic("spark")}</span><div><b>AI prep note</b><br>${esc(m.prep)}</div></div>
        <p class="small" style="margin:14px 0 0"><b>Why it's flagged:</b> ${esc(m.why)}</p></section>
      ${rel2.length ? `<section class="card flush"><header><h2>Linked work items</h2></header><ul class="list" style="margin-top:12px">${rel2.map(o => row(o, "")).join("")}</ul></section>` : ""}
    </div>
    <div class="c4" style="display:grid;gap:20px;align-content:start">
      <section class="card"><header><h2>Agenda</h2></header><ol style="margin:0;padding-left:20px">${m.agenda.map(a => `<li style="padding:3px 0">${esc(a)}</li>`).join("")}</ol></section>
      <section class="card"><header><h2>Attendees</h2><span class="sub">${m.attendees.length}</span></header><ul class="rows">${m.attendees.map(a => `<li>${av(a)}<div><div class="nm">${esc(pname(a))}</div><div class="sub">${esc(person(a)?.role || "")}</div></div><span></span></li>`).join("")}</ul></section>
    </div>
  </div>`;
}

function vTeam() {
  const r = ranked();
  return `<div class="phead"><div><h1>Team</h1><p>${MEMBERS.length} team members · ${r.filter(i => i.assignee && i.assignee !== "you").length} open items assigned · ${blocked().length} blocked</p></div></div>
  <div class="grid">
    <section class="card c12"><header><h2>${ic("users")} Current workload</h2><span class="sub">Open items per person</span></header>${workload()}</section>
    ${MEMBERS.map(m => {
      const mine = r.filter(i => i.assignee === m.id), b = mine.some(i => i.status === "blocked");
      const st = b ? `<span class="pill crit">Blocked</span>` : m.away ? `<span class="pill warn">${esc(m.away)}</span>` : mine.length >= 3 ? `<span class="pill brand">Busy</span>` : `<span class="pill good">Available</span>`;
      const last = items.flatMap(i => i.thread.filter(t => t.who === m.name)).sort((a, z) => z.at - a.at)[0];
      return `<section class="card c4"><header><div style="display:flex;gap:12px;align-items:center">${av(m.id, "lg")}<div><div style="font-weight:600">${esc(m.name)}</div><div class="small">${esc(m.role)}</div></div></div>${st}</header>
        <div class="small" style="margin-bottom:8px">${plural(mine.length, "open item", "open items")}${last ? ` · last active ${esc(rel(last.at))}` : ""}</div>
        <ul class="rows">${mine.slice(0, 3).map(i => `<li>${srcIc(i.source)}<div><a class="lk" href="#item-${esc(i.id)}">${esc(i.title)}</a><div class="sub">${esc(i.id)} · ${esc(dueText(i) || i.priority)}</div></div>${i.status === "blocked" ? `<span class="pill crit">Blocked</span>` : `<span></span>`}</li>`).join("") || `<li><span></span><div class="sub">No open items</div><span></span></li>`}</ul></section>`;
    }).join("")}
  </div>`;
}

function vSearch() {
  const q = ui.q.trim(), ws = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = it => [it.id, it.title, it.body, it.project, pname(it.assignee), it.reporter, it.from, SRC[it.source], it.status, it.kind, it.channel, it.priority, ...(it.tags || []), it.due && it.due < Date.now() && it.status !== "done" ? "overdue" : ""].join(" ").toLowerCase();
  const mh = m => [m.title, m.why, m.organizer, m.location, ...m.attendees.map(pname), "meeting", ...m.related].join(" ").toLowerCase();
  const res = ws.length ? items.filter(it => ws.every(w => hay(it).includes(w))).sort((a, b) => (a.status === "done") - (b.status === "done") || sc(b) - sc(a)) : [];
  const mres = ws.length ? upcoming().filter(m => ws.every(w => mh(m).includes(w))) : [];
  const tries = ["blocked", "payments", "Marcus", "overdue", "customer", "release 4.3", "meeting"];
  return `<div class="phead"><div><h1>Search</h1><p>One search across Slack, Jira, GitHub, email and calendar.</p></div></div>
  <form class="sbox" id="sform" role="search">${ic("search")}<input id="sIn" type="search" value="${esc(q)}" placeholder="Search by keyword, person, project or id" aria-label="Search" autocomplete="off"></form>
  ${!q ? `<div class="chips"><span class="small">Try:</span>${tries.map(t => `<button class="chip" data-try="${esc(t)}">${esc(t)}</button>`).join("")}</div>`
    : res.length || mres.length ? `<p class="small">${res.length + mres.length} results for “${esc(q)}”</p>
      ${mres.length ? `<section class="card" style="margin-bottom:16px"><header><h2>${ic("cal")} Meetings</h2></header>${mres.map(meetCard).join("")}</section>` : ""}
      ${res.length ? `<section class="card flush"><header><h2>${ic("list")} Work items</h2></header><ul class="list" style="margin-top:12px">${res.map(it => row(it, "", { q })).join("")}</ul></section>` : ""}`
    : `<div class="card">${stateBlock("", "search", `No results for “${esc(q)}”`, "Check the spelling, search for a person or project, or try one of these.", tries.slice(0, 5).map(t => `<button class="chip" data-try="${esc(t)}">${esc(t)}</button>`).join(""))}</div>`}`;
}

function vError() {
  return `<div class="card" style="margin-top:20px">${stateBlock("err", "off", "We couldn't refresh your dashboard", "WorkRadar couldn't reach 2 of 5 sources. You're seeing data from 09:12, so priorities and blockers may be out of date. We'll keep retrying every minute.",
    `<ul class="srclist"><li><i class="dot"></i>Slack · synced 1 min ago</li><li><i class="dot bad"></i>Jira · timed out after 30 s</li><li><i class="dot bad"></i>GitHub · token expired, reconnect needed</li><li><i class="dot"></i>Email · synced 2 min ago</li><li><i class="dot"></i>Calendar · synced 5 min ago</li></ul></div><div class="acts"><button class="btn pri big" data-act="retry-all">${ic("refresh")} Retry now</button><a class="btn big" href="#dashboard">View cached data</a>`)}</div>`;
}

const footer = () => `<nav class="screens" aria-label="Screens for design review"><b>Screens:</b><a href="#dashboard">Dashboard</a><a href="#feed">Priority feed</a><a href="#item-INC-231">Item detail</a><a href="#meetings">Meetings</a><a href="#meeting-M-103">Meeting detail</a><a href="#team">Team</a><a href="#search">Search</a><a href="#empty-state">Empty state</a><a href="#error-state">Error state</a><a href="#item-NOPE-1">Not found</a></nav>`;

/* ---------- router ---------- */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || "dashboard";
  let html, nav = h;
  if (h === "feed") html = vFeed();
  else if (h === "search") html = vSearch();
  else if (h === "team") html = vTeam();
  else if (h === "meetings") html = vMeetings();
  else if (h.startsWith("meeting-")) { html = vMeeting(h.slice(8)); nav = "meetings"; }
  else if (h === "empty-state") { html = vFeed(true); nav = "feed"; }
  else if (h === "error-state") { html = vError(); nav = ""; }
  else if (h.startsWith("item-")) { html = vDetail(h.slice(5)); nav = "feed"; }
  else { html = vDashboard(); nav = "dashboard"; }
  app.innerHTML = html + footer();
  renderSide(nav);
  const it = h.startsWith("item-") && byId(h.slice(5)), m = h.startsWith("meeting-") && mtg(h.slice(8));
  document.title = (it ? it.title + " · " : m ? m.title + " · " : "") + "WorkRadar";
}
function go(hash) { if (location.hash === "#" + hash) route(); else location.hash = hash; }
const rerender = () => { const y = scrollY; route(); scrollTo(0, y); };

/* ---------- actions ---------- */
let toastT;
function toast(msg, undo) {
  clearTimeout(toastT);
  document.querySelectorAll(".toast").forEach(x => x.remove());
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
  t.innerHTML = `${ic("check")}<span>${esc(msg)}</span>${undo ? `<button>Undo</button>` : ""}`;
  document.body.appendChild(t);
  if (undo) t.querySelector("button").onclick = () => { undo(); t.remove(); };
  toastT = setTimeout(() => t.remove(), 6000);
}
function change(it, fn, msg) {
  const before = JSON.parse(JSON.stringify({ assignee: it.assignee, status: it.status, doneAt: it.doneAt, snoozedUntil: it.snoozedUntil, log: it.log }));
  fn(it); it.log.push({ at: Date.now(), text: msg }); save(it); ui.dirty = true; rerender();
  toast(msg, () => { Object.assign(it, before); save(it); rerender(); toast("Undone"); });
}
function modal(html, onClick) {
  layer.innerHTML = `<div class="scrim" id="scrim"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mh">${html}<button class="btn big" data-close>Cancel</button></div></div>`;
  const s = $("#scrim");
  s.onclick = e => { if (e.target === s || e.target.closest("[data-close]")) close(); else onClick(e); };
  s.querySelector(".opts button")?.focus();
}
const close = () => { layer.innerHTML = ""; };
function assign(it) {
  const load = id => ranked().filter(i => i.assignee === id).length;
  modal(`<h2 id="mh">Assign ${esc(it.id)}</h2><p class="small">${esc(it.title)}</p><ul class="opts">${TEAM.map(t => `<li><button data-who="${t.id}" class="${it.assignee === t.id ? "cur" : ""}">${av(t.id)}<span><b>${esc(t.name)}</b><br><span class="small">${esc(t.role)}${it.assignee === t.id ? " · current owner" : ""}${t.away ? " · " + esc(t.away) : ""}</span></span><span class="pill ${load(t.id) >= 4 ? "warn" : ""}">${load(t.id)} open</span></button></li>`).join("")}</ul>`,
    e => { const b = e.target.closest("[data-who]"); if (!b) return; close(); const w = b.dataset.who; if (w === it.assignee) return; change(it, x => { x.assignee = w; }, `Assigned ${it.id} to ${pname(w)}`); });
}
function snooze(it) {
  const d = new Date(); const tom = new Date(d); tom.setDate(d.getDate() + 1); tom.setHours(9, 0, 0, 0);
  const mon = new Date(d); mon.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); mon.setHours(9, 0, 0, 0);
  const opts = [["1 hour", Date.now() + HR], ["3 hours", Date.now() + 3 * HR], ["Tomorrow 9:00", +tom], ["Monday 9:00", +mon]];
  modal(`<h2 id="mh">Snooze ${esc(it.id)}</h2><p class="small">It leaves your feed and comes back on its own.</p><ul class="opts">${opts.map(([l, t], i) => `<li><button data-sn="${i}"><span class="ibox">${ic("snooze")}</span><span><b>${l}</b><br><span class="small">${esc(new Date(t).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" }))}</span></span><span></span></button></li>`).join("")}</ul>`,
    e => { const b = e.target.closest("[data-sn]"); if (!b) return; close(); const [l, t] = opts[+b.dataset.sn]; change(it, x => { x.snoozedUntil = t; }, `Snoozed ${it.id} ${+b.dataset.sn < 2 ? "for " + l : "until " + l}`); });
}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-act],[data-filter],[data-try],[data-f],[data-actf],[data-mf]");
  if (!a) return;
  if (a.dataset.f) { ui.filter = a.dataset.f; ui.src = "all"; return; }
  e.preventDefault();
  if (a.dataset.filter) { ui.filter = a.dataset.filter; return location.hash === "#empty-state" ? go("feed") : rerender(); }
  if (a.dataset.actf) { ui.act = a.dataset.actf; return rerender(); }
  if (a.dataset.mf) { ui.mf = a.dataset.mf; return rerender(); }
  if (a.dataset.try) { ui.q = a.dataset.try; return go("search"); }
  const it = byId(a.dataset.id);
  switch (a.dataset.act) {
    case "assign": return assign(it);
    case "snooze": return snooze(it);
    case "done": return change(it, x => { x.status = "done"; x.doneAt = Date.now(); x.snoozedUntil = null; }, `Marked ${it.id} done`);
    case "reopen": return change(it, x => { x.status = x.blockedBy ? "blocked" : "open"; x.doneAt = null; }, `Reopened ${it.id}`);
    case "unsnooze": return change(it, x => { x.snoozedUntil = null; }, `${it.id} is back in your feed`);
    case "clear-f": ui.filter = "all"; ui.src = "all"; return rerender();
    case "ai": return askClaude();
    case "ai-reset": ui.brief = null; ui.briefState = "idle"; return renderBrief();
    case "toggle-gh": ui.githubDown = !ui.githubDown; return rerender();
    case "retry-gh": a.textContent = "Syncing…"; a.disabled = true; setTimeout(() => { ui.githubDown = false; rerender(); toast("GitHub synced. No new items."); }, 900); return;
    case "retry-all": a.textContent = "Retrying…"; a.disabled = true; setTimeout(() => { go("dashboard"); toast("All 5 sources synced"); }, 1100); return;
    case "reset": items = JSON.parse(JSON.stringify(seed)); ov = {}; try { localStorage.removeItem(KEY); } catch (er) {} ui.githubDown = false; ui.brief = null; rerender(); return toast("Demo data reset");
  }
});
document.addEventListener("change", e => {
  if (e.target.id === "sort") { ui.sort = e.target.value; rerender(); }
  if (e.target.id === "srcf") { ui.src = e.target.value; rerender(); }
});
const refocus = () => { const i = $("#sIn"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "qs") { ui.q = $("#qsIn").value; $("#qsIn").value = ""; $("#qsIn").blur(); go("search"); }
  if (e.target.id === "sform") { ui.q = $("#sIn").value; route(); refocus(); }
});
let st;
document.addEventListener("input", e => { if (e.target.id === "sIn") { clearTimeout(st); st = setTimeout(() => { ui.q = e.target.value; route(); refocus(); }, 180); } });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && layer.innerHTML) close();
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); ($("#sIn") || $("#qsIn")).focus(); }
});
document.addEventListener("pointermove", e => {
  const t = e.target.closest && e.target.closest("[data-tip]");
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.getAttribute("data-tip"); tip.hidden = false;
  tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = (e.clientY + 14) + "px";
});
addEventListener("hashchange", () => { route(); if (location.hash !== "#search") scrollTo(0, 0); });
route();

/* live AI (only inside the hosted artifact; the ZIP build keeps the instant summary) */
(async () => {
  try { ui.ai = window.claude && window.claude.use ? await window.claude.use("sample") : null; } catch (e) { ui.ai = null; }
  renderBrief();
})();
}
