/* WorkRadar app: plain JavaScript, no build step. Hash routes:
   #dashboard  #feed  #search  #item-<ID>  #empty-state  #error-state */
{
const NOW = Date.now(), MIN = 60000, HR = 3600000;
const TEAM = window.WR_TEAM;
const SRC = { slack: { l: "S", n: "Slack" }, jira: { l: "J", n: "Jira" }, github: { l: "GH", n: "GitHub" }, email: { l: "@", n: "Email" } };
const KEY = "workradar.v1";
const $ = s => document.querySelector(s);
const app = $("#app"), layer = $("#layer");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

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
let ov = {};
try { ov = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { ov = {}; }
for (const it of items) if (ov[it.id]) Object.assign(it, ov[it.id]);
const save = it => { ov[it.id] = { assignee: it.assignee, status: it.status, doneAt: it.doneAt, snoozedUntil: it.snoozedUntil, log: it.log }; try { localStorage.setItem(KEY, JSON.stringify(ov)); } catch (e) {} };

const ui = { filter: "all", src: "all", sort: "score", q: "", sq: "all", githubDown: false, brief: null, briefState: "idle", briefErr: "", ai: null, aiChecked: false, dirty: false };

/* ---------- helpers ---------- */
const byId = id => items.find(i => i.id === id);
const person = id => TEAM.find(t => t.id === id);
const pname = id => id ? (person(id)?.name || id) : "Unassigned";
const first = id => id === "you" ? "you" : pname(id).split(" ")[0];
const ini = id => id ? pname(id).split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "?";
const hhmm = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const rel = t => { const m = Math.round((NOW - t) / MIN); if (m < 60) return m + " min ago"; const h = Math.round(m / 60); return h < 24 ? h + " h ago" : Math.round(h / 24) + (h < 48 ? " day ago" : " days ago"); };
const dayDiff = t => { const a = new Date(NOW); a.setHours(0, 0, 0, 0); const b = new Date(t); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); };
function dueText(it) {
  if (!it.due) return "";
  const h = (it.due - Date.now()) / HR;
  if (h < 0) return "Overdue " + Math.max(1, Math.round(-h)) + " h";
  if (h < 1) return "Due in " + Math.max(1, Math.round(h * 60)) + " min";
  const d = dayDiff(it.due);
  if (h <= 8 || d === 0) return "Due " + (d === 0 ? "today " : "in " + Math.round(h) + " h, ") + hhmm(it.due);
  if (d === 1) return "Due tomorrow";
  return "Due " + new Date(it.due).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
}
const isSnoozed = it => it.snoozedUntil && it.snoozedUntil > Date.now();
const isOpen = it => it.status !== "done" && !isSnoozed(it);

/* ---------- prioritisation (explainable scoring) ---------- */
function scoreOf(it) {
  const r = [];
  const add = (pts, why, hot) => r.push({ pts, why, hot });
  add({ P0: 40, P1: 28, P2: 16, P3: 6 }[it.priority] || 10, "Priority " + it.priority + " in " + SRC[it.source].n, it.priority === "P0");
  if (it.due) {
    const h = (it.due - Date.now()) / HR;
    if (h < 0) add(30, "Overdue", true);
    else if (h <= 4) add(22, "Due within 4 hours", true);
    else if (h <= 24) add(12, "Due in the next day");
  }
  if (it.status === "blocked") add(12, first(it.assignee)[0].toUpperCase() + first(it.assignee).slice(1) + " is blocked", true);
  if (it.blockedFor > 1440) add(6, "Stuck for over a day");
  const unblocks = items.filter(o => o.status === "blocked" && o.blockedOn === it.id);
  if (unblocks.length && it.status !== "blocked") add(10 * unblocks.length, "Unblocks " + unblocks.map(o => first(o.assignee)).join(", "), true);
  if (it.customer) add(10, "Customer impact");
  if ((it.tags || []).includes("security")) add(8, "Security risk");
  if (it.mentionsYou) add(8, "Asks you directly");
  if (!it.assignee) add(8, "No owner yet", true);
  const s = Math.min(99, r.reduce((a, b) => a + b.pts, 0));
  return { s, r: r.sort((a, b) => b.pts - a.pts) };
}
const sc = it => scoreOf(it).s;
const hot = it => sc(it) >= 70 || (it.due && it.due < Date.now());
const ranked = () => items.filter(isOpen).sort((a, b) => sc(b) - sc(a));
const needsYou = () => ranked().filter(it => (it.assignee === "you" || !it.assignee || it.mentionsYou) && (it.priority === "P0" || (it.due && it.due - Date.now() <= 8 * HR)));
const blocked = () => ranked().filter(it => it.status === "blocked");
const doneToday = () => items.filter(it => it.status === "done" && it.doneAt && Date.now() - it.doneAt < 16 * HR).sort((a, b) => b.doneAt - a.doneAt);
const unblocker = b => { const o = b.blockedOn && byId(b.blockedOn); return o && o.status !== "done" ? o : null; };
const lc1 = t => t ? t[0].toLowerCase() + t.slice(1) : "";

/* ---------- small renderers ---------- */
const srcBadge = it => `<span class="src ${it.source}" title="${SRC[it.source].n}" aria-label="${SRC[it.source].n}">${SRC[it.source].l}</span>`;
const stLabel = it => isSnoozed(it) ? `<span class="st">Snoozed until ${esc(hhmm(it.snoozedUntil))}${dayDiff(it.snoozedUntil) ? " (" + esc(new Date(it.snoozedUntil).toLocaleDateString([], { weekday: "short" })) + ")" : ""}</span>` : `<span class="st ${it.status}">${{ open: "Open", blocked: "Blocked", review: "In review", done: "Done" }[it.status]}</span>`;
const dueSpan = it => it.status === "done" || !it.due ? "" : `<span class="due ${it.due < Date.now() ? "late" : ""}">${esc(dueText(it))}</span>`;
const hl = (t, q) => { let s = esc(t); for (const w of terms(q)) s = s.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); return s; };
const terms = q => esc(q).toLowerCase().split(/\s+/).filter(w => w.length > 1);

function row(it, rank, o = {}) {
  const { s, r } = scoreOf(it), h = hot(it);
  const acts = it.status === "done"
    ? `<button class="btn" data-act="reopen" data-id="${esc(it.id)}">Reopen</button>`
    : isSnoozed(it) ? `<button class="btn" data-act="unsnooze" data-id="${esc(it.id)}">Unsnooze</button>`
    : `<button class="btn" data-act="assign" data-id="${esc(it.id)}">Assign</button><button class="btn" data-act="done" data-id="${esc(it.id)}">Mark done</button><button class="btn" data-act="snooze" data-id="${esc(it.id)}">Snooze</button>`;
  return `<li class="row ${h && it.status !== "done" ? "hot" : ""} ${rank === "" || rank == null ? "nr" : ""}">
    <div class="rk">${rank ?? ""}</div>
    <div class="main">
      <a class="t" href="#item-${esc(it.id)}">${o.q ? hl(it.title, o.q) : esc(it.title)}</a>
      <div class="meta">${srcBadge(it)}<span>${esc(it.id)}</span>${stLabel(it)}<span>${esc(pname(it.assignee))}</span>${dueSpan(it)}<span>${esc(it.project)}</span></div>
      ${o.q ? `<div class="small" style="margin-top:4px">${hl(it.body.slice(0, 160), o.q)}…</div>` : ""}
      ${o.why !== false && it.status !== "done" ? `<div class="why">${r.slice(0, 3).map(x => `<span class="chip ${x.hot ? "red" : ""}">${esc(x.why)}</span>`).join("")}</div>` : ""}
    </div>
    <div class="score"><b>${s}</b>score<div class="bar"><i style="width:${s}%"></i></div></div>
    ${o.actions === false ? "" : `<div class="qa">${acts}</div>`}
  </li>`;
}

const stateBlock = (kind, title, text, actions, art) => `<section class="state ${kind}">${art}<div><h2>${title}</h2><p>${text}</p>${actions}</div></section>`;
const ART_EMPTY = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="100" cy="100" r="56" fill="none" stroke="currentColor" stroke-width="3" opacity=".4"/><circle cx="100" cy="100" r="24" fill="none" stroke="currentColor" stroke-width="3" opacity=".25"/><path d="M100 100 L168 56" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M72 104l18 18 38-42" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ART_ERR = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" stroke-width="6" stroke-dasharray="18 12"/><circle cx="100" cy="100" r="56" fill="none" stroke="currentColor" stroke-width="3" opacity=".4"/><path d="M100 54v60" stroke="#e4002b" stroke-width="14" stroke-linecap="round"/><circle cx="100" cy="142" r="8" fill="#e4002b"/></svg>`;
const ART_SEARCH = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="86" cy="86" r="56" fill="none" stroke="currentColor" stroke-width="8"/><path d="M128 128l44 44" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><path d="M64 86h44" stroke="currentColor" stroke-width="8" stroke-linecap="round" opacity=".35"/></svg>`;

function sourcesStrip() {
  const ago = { slack: 1, jira: 2, github: ui.githubDown ? 14 : 3, email: 1 };
  return `<div class="sources" aria-label="Connected sources">${Object.keys(SRC).map(k => `<span><i class="dot ${k === "github" && ui.githubDown ? "bad" : ""}"></i>${SRC[k].n} ${k === "github" && ui.githubDown ? "sync failed" : "synced"} ${ago[k]} min ago</span>`).join("")}<span>Mock data for demo</span></div>`;
}
const banner = () => ui.githubDown ? `<div class="banner" role="alert"><b>GitHub did not sync.</b><span>Pull requests and security alerts may be up to 14 minutes old.</span><span class="sp"></span><button class="btn" data-act="retry-gh">Retry sync</button></div>` : "";

/* ---------- AI brief ---------- */
function rulesBrief() {
  const r = ranked(), ny = needsYou(), bl = blocked(), dn = doneToday();
  const hr = new Date().getHours();
  const hi = hr < 12 ? "Good morning." : hr < 18 ? "Good afternoon." : "Good evening.";
  if (!r.length) return [`${hi} Nothing is open on your radar. Everything is done or snoozed.`];
  const t = r[0], why = scoreOf(t).r.slice(0, 2).map(x => lc1(x.why)).join(", ");
  const p = [];
  p.push(`${hi} The biggest risk today is <strong>${esc(t.title)}</strong> (${esc(t.id)}): ${esc(why)}. ${t.assignee ? esc(pname(t.assignee)) + " owns it." : "It has no owner yet."} ${t.suggestion ? esc(t.suggestion) : ""}`);
  const mine = ny.filter(i => i.id !== t.id);
  if (mine.length) p.push(`${mine.length} more ${mine.length === 1 ? "item needs" : "items need"} you soon: ${mine.slice(0, 4).map(i => `${esc(i.title.replace(/:.*/, ""))} (${esc(dueText(i).toLowerCase() || i.priority)})`).join("; ")}.`);
  if (bl.length) {
    const names = [...new Set(bl.map(b => first(b.assignee)))];
    const fix = bl.map(unblocker).filter(Boolean)[0];
    p.push(`${names.length} ${names.length === 1 ? "person is" : "people are"} blocked: ${bl.map(b => `${esc(first(b.assignee))} on ${esc(b.id)} (${esc(lc1(b.blockedBy.split(";")[0]))})`).join(", ")}.${fix ? ` Finishing <strong>${esc(fix.id)}</strong> (${esc(first(fix.assignee))}) unblocks ${esc(first(bl.find(b => b.blockedOn === fix.id).assignee))}.` : ""}`);
  } else p.push("Nobody is blocked right now.");
  if (dn.length) p.push(`Today the team closed ${dn.length}: ${dn.slice(0, 4).map(d => esc(d.title.replace(/ \((merged|closed|done)\)/, ""))).join("; ")}.`);
  return p;
}

async function askClaude() {
  if (!ui.ai) return;
  ui.briefState = "loading"; renderBriefOnly();
  const data = {
    now: new Date().toString(),
    open: ranked().map(i => ({ id: i.id, source: SRC[i.source].n, title: i.title, status: i.status, owner: pname(i.assignee), due: dueText(i), priority: i.priority, score: sc(i), blockedBy: i.blockedBy || null, detail: i.body })),
    doneToday: doneToday().map(i => ({ id: i.id, title: i.title, owner: pname(i.assignee) }))
  };
  const prompt = `You are WorkRadar, an assistant that briefs an engineering manager on their team's day. The items below come from Slack, Jira, GitHub and email, already scored for priority (higher = more urgent).
Write today's brief in 3 or 4 short paragraphs, under 150 words in total:
1) the single biggest risk and the concrete action the manager should take,
2) what needs the manager personally today,
3) who is blocked and the one action that unblocks the most people,
4) what got done today.
Use first names and item ids. No greetings beyond a few words, no markdown, no bullet characters.
Return only JSON: {"paragraphs":["...","..."]}
Items:
${JSON.stringify(data)}`;
  try {
    const res = await ui.ai(prompt, { modelTier: "default" });
    let paras;
    try { const t = res.text; paras = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)).paragraphs; } catch (e) { paras = res.text.split(/\n\s*\n/); }
    ui.brief = { by: "claude", paras: paras.filter(Boolean).map(esc), at: Date.now() };
    ui.briefState = "idle"; ui.dirty = false;
  } catch (e) {
    ui.briefState = "error";
    ui.briefErr = e && e.code === "rate_limited" ? "Claude is busy right now. Try again in a minute." : e && e.code === "not_granted" ? "AI access was not allowed for this page." : "Claude could not write the brief this time.";
  }
  renderBriefOnly();
}

function briefHTML() {
  const useAI = ui.brief && ui.brief.by === "claude";
  const paras = useAI ? ui.brief.paras : rulesBrief();
  const err = ui.briefState === "error";
  const btn = ui.ai ? `<button data-act="ai">${useAI ? "Regenerate with Claude" : "Write with Claude"}</button>` : "";
  const back = useAI ? `<button data-act="ai-reset">Use instant brief</button>` : "";
  const meta = useAI
    ? `Written by Claude at ${hhmm(ui.brief.at)} from ${ranked().length + doneToday().length} items.${ui.dirty ? " Items changed since then: regenerate for the latest." : ""}`
    : `Instant brief, rebuilt from ${ranked().length} open items every time something changes.${ui.ai ? " Ask Claude for a written version." : ui.aiChecked ? " Live AI writing is available in the hosted demo." : ""}`;
  return `<section class="brief ${ui.briefState === "loading" ? "loading" : ""}" id="brief" aria-live="polite">
    <h2><svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z" fill="currentColor"/></svg>AI summary</h2>
    <div class="acts">${btn}${back}</div>
    <div class="txt">${ui.briefState === "loading" ? "<p>Claude is reading 4 sources and writing your brief…</p>" : ""}${paras.map(p => `<p>${p}</p>`).join("")}</div>
    ${err ? `<div class="meta" role="alert" style="opacity:1"><b>${esc(ui.briefErr)}</b> Showing the instant brief instead.</div>` : ""}
    <div class="meta">${meta}</div>
  </section>`;
}
function renderBriefOnly() { const b = $("#brief"); if (b) b.outerHTML = briefHTML(); }

/* ---------- views ---------- */
function vDashboard() {
  const r = ranked(), ny = needsYou(), bl = blocked(), dn = doneToday();
  const ppl = [...new Set(bl.map(b => b.assignee))];
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const headline = !r.length ? "All clear. Nothing needs you right now."
    : `${ny.length} ${ny.length === 1 ? "thing needs" : "things need"} you today, and ${ppl.length || "no"} ${ppl.length === 1 ? "person is" : "people are"} blocked.`;
  if (!r.length) return `<div class="date">${esc(today)}</div><h1>${headline}</h1>${sourcesStrip()}${briefHTML()}${stateBlock("", "Inbox zero for your team", "Every item is done or snoozed. New work from Slack, Jira, GitHub and email will appear here as it arrives.", `<a class="btn big pri" href="#feed">Open priority feed</a> <button class="btn big" data-act="reset">Reset demo data</button>`, ART_EMPTY)}`;
  return `<div class="date">${esc(today)}</div>
  <h1>${headline}</h1>
  ${sourcesStrip()}${banner()}
  <div class="stats">
    <a class="stat hot" href="#feed" data-f="attention"><b>${ny.length}</b><span>Need you now</span><small>decisions, replies, overdue</small></a>
    <a class="stat ${ppl.length ? "hot" : ""}" href="#feed" data-f="blocked"><b>${ppl.length}</b><span>People blocked</span><small>${bl.length} items waiting</small></a>
    <a class="stat" href="#feed" data-f="done"><b>${dn.length}</b><span>Done today</span><small>merged, shipped, closed</small></a>
    <a class="stat" href="#feed" data-f="all"><b>${r.length}</b><span>Open items</span><small>across 4 sources</small></a>
  </div>
  ${briefHTML()}
  <div class="cols">
    <div>
      <section class="sec"><header><h2>Top work today</h2><a href="#feed">Full priority feed</a></header>
        <p class="small" style="margin:0">Ranked by urgency, deadline, customer impact and who is waiting.</p>
        <ol class="rows">${r.slice(0, 6).map((it, i) => row(it, i + 1)).join("")}</ol></section>
    </div>
    <div>
      <section class="sec"><header><h2>Needs immediate attention</h2><a href="#feed" data-f="attention">See all</a></header>
        ${ny.length ? `<ol class="rows">${ny.slice(0, 5).map(it => row(it, "", { why: false, actions: false })).join("")}</ol>` : `<p class="small">Nothing urgent needs you.</p>`}</section>
      <section class="sec"><header><h2>Who is blocked</h2><a href="#feed" data-f="blocked">See all</a></header>
        ${bl.length ? `<ul class="ppl">${bl.map(b => { const u = unblocker(b); return `<li><div class="av blocked">${esc(ini(b.assignee))}</div><div><b>${esc(pname(b.assignee))}</b><a href="#item-${esc(b.id)}">${esc(b.title)}</a><div class="small">${esc(b.blockedBy)} · ${esc(rel(NOW - (b.blockedFor || 0) * MIN).replace(" ago", ""))}</div>${u ? `<div class="small">Unblocked by <a href="#item-${esc(u.id)}">${esc(u.id)}</a> (${esc(pname(u.assignee))})</div>` : b.blockedOn && byId(b.blockedOn)?.status === "done" ? `<div class="small"><b>${esc(b.blockedOn)} is done.</b> Check in with ${esc(first(b.assignee))} to resume.</div>` : ""}</div></li>`; }).join("")}</ul>` : `<p class="small">Nobody is blocked.</p>`}</section>
      <section class="sec"><header><h2>What happened today</h2></header>
        ${dn.length ? `<ul class="tl">${dn.map(d => `<li><time>${esc(hhmm(d.doneAt))}</time><div>${srcBadge(d)} <a href="#item-${esc(d.id)}">${esc(d.title)}</a><div class="small">${esc(pname(d.assignee))} · ${esc(d.project)}</div></div></li>`).join("")}</ul>` : `<p class="small">Nothing closed yet today.</p>`}</section>
    </div>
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
  const n = f => ({ all: ranked().length, attention: needsYou().length, blocked: blocked().length, mine: ranked().filter(i => i.assignee === "you").length, unassigned: ranked().filter(i => !i.assignee).length, snoozed: items.filter(i => i.status !== "done" && isSnoozed(i)).length, done: items.filter(i => i.status === "done").length }[f]);
  const F = [["all", "All open"], ["attention", "Needs you"], ["blocked", "Blocked"], ["mine", "Assigned to you"], ["unassigned", "Unassigned"], ["snoozed", "Snoozed"], ["done", "Done"]];
  const empty = forceEmpty
    ? stateBlock("", "You're all caught up", "No open items across Slack, Jira, GitHub and email. WorkRadar will surface new work here as soon as it arrives.", `<a class="btn big pri" href="#dashboard">Back to today</a> <a class="btn big" href="#feed">Show the real feed</a>`, ART_EMPTY)
    : stateBlock("", "Nothing in this view", ui.filter === "snoozed" ? "No snoozed items. Snoozed work comes back to the feed on its own when the time is up." : "No items match these filters. Try another source or view.", `<button class="btn big pri" data-act="clear-f">Show all open items</button>`, ART_EMPTY);
  return `<h1>Priority feed</h1><p class="sub">${forceEmpty ? "Empty state preview." : `Every open item from 4 sources, ranked by WorkRadar's priority score. Open any item to see why it ranks where it does.`}</p>
  ${banner()}
  <div class="ctl"><div class="seg" role="group" aria-label="View">${F.map(([k, t]) => `<button data-filter="${k}" aria-pressed="${ui.filter === k}">${t} <span class="small">${n(k)}</span></button>`).join("")}</div></div>
  <div class="ctl"><div class="seg" role="group" aria-label="Source"><button data-srcf="all" aria-pressed="${ui.src === "all"}">All sources</button>${Object.keys(SRC).map(k => `<button data-srcf="${k}" aria-pressed="${ui.src === k}">${srcBadge({ source: k })} ${SRC[k].n}</button>`).join("")}</div><span class="sp"></span>
  <label class="small" for="sort">Sort</label><select id="sort"><option value="score" ${ui.sort === "score" ? "selected" : ""}>Priority score</option><option value="due" ${ui.sort === "due" ? "selected" : ""}>Due soonest</option><option value="new" ${ui.sort === "new" ? "selected" : ""}>Newest</option></select></div>
  ${l.length ? `<ol class="rows">${l.map((it, i) => row(it, ui.filter === "done" || ui.filter === "snoozed" ? "" : i + 1)).join("")}</ol>` : empty}`;
}

function vDetail(id) {
  const it = byId(id);
  if (!it) return stateBlock("err", "We couldn't find that item", `There is no item called “${esc(id)}”. It may have been deleted in its source tool, or the link is wrong.`, `<a class="btn big pri" href="#feed">Go to priority feed</a> <a class="btn big" href="#search">Search instead</a>`, ART_ERR);
  const { s, r } = scoreOf(it), h = hot(it) && it.status !== "done";
  const rank = ranked().indexOf(it) + 1;
  const rel2 = (it.related || []).map(byId).filter(Boolean);
  const acts = it.status === "done" ? `<button class="btn big" data-act="reopen" data-id="${esc(it.id)}">Reopen</button>`
    : `<button class="btn big pri" data-act="assign" data-id="${esc(it.id)}">Assign</button><button class="btn big" data-act="done" data-id="${esc(it.id)}">Mark done</button>${isSnoozed(it) ? `<button class="btn big" data-act="unsnooze" data-id="${esc(it.id)}">Unsnooze</button>` : `<button class="btn big" data-act="snooze" data-id="${esc(it.id)}">Snooze</button>`}`;
  return `<a class="back" href="#feed">← Priority feed</a>
  <div class="dhead">${srcBadge(it)} ${esc(SRC[it.source].n)}${it.channel ? " " + esc(it.channel) : ""} · ${esc(it.kind)} · ${esc(it.id)} · ${stLabel(it)}</div>
  <h1>${esc(it.title)}</h1>
  <div class="actbar">${acts}</div>
  ${it.status === "blocked" ? `<div class="blk"><b>Blocked:</b> ${esc(it.blockedBy)}${unblocker(it) ? ` · <a href="#item-${esc(unblocker(it).id)}">Open ${esc(unblocker(it).id)}</a>` : ""}</div>` : ""}
  <div class="dgrid">
    <div>
      <p class="lead">${esc(it.body)}</p>
      ${it.suggestion && it.status !== "done" ? `<div class="suggest ${h ? "hot" : ""}"><b>Suggested next step</b><br>${esc(it.suggestion)}</div>` : ""}
      <section class="sec"><header><h2>${it.source === "email" ? "Email thread" : it.source === "slack" ? "Conversation" : "Activity in " + SRC[it.source].n}</h2></header>
        ${it.thread.length ? `<ul class="thread">${it.thread.map(m => `<li><span class="who">${esc(m.who)}</span><span class="when">${esc(hhmm(m.at))} · ${esc(rel(m.at))}</span><div>${esc(m.text)}</div></li>`).join("")}</ul>` : `<p class="small">No comments in the source.</p>`}</section>
      <section class="sec"><header><h2>WorkRadar activity</h2></header>
        ${it.log.length ? `<ul class="thread">${it.log.slice().reverse().map(m => `<li><span class="who">You</span><span class="when">${esc(hhmm(m.at))}</span><div>${esc(m.text)}</div></li>`).join("")}</ul>` : `<p class="small">No actions yet. Assign, complete or snooze this item to see it here.</p>`}</section>
    </div>
    <aside>
      <div class="bigscore ${h ? "hot" : ""}"><b>${s}</b><span>priority score${rank ? `<br><span class="small">#${rank} of ${ranked().length} open</span>` : ""}</span></div>
      <h2 style="margin-top:14px">Why it ranks here</h2>
      <ul class="reasons">${r.map(x => `<li><span>${esc(x.why)}</span><span>+${x.pts}</span></li>`).join("")}</ul>
      <section class="sec" style="margin-top:24px"><header><h2>Details</h2></header>
        <dl class="facts"><dt>Owner</dt><dd>${esc(pname(it.assignee))}</dd><dt>Reported by</dt><dd>${esc(it.from || it.reporter)}</dd><dt>Project</dt><dd>${esc(it.project)}</dd><dt>Priority</dt><dd>${esc(it.priority)}</dd><dt>Created</dt><dd>${esc(rel(it.createdAt))}</dd>${it.due && it.status !== "done" ? `<dt>Due</dt><dd>${esc(dueText(it))}</dd>` : ""}${it.doneAt ? `<dt>Completed</dt><dd>${esc(hhmm(it.doneAt))}</dd>` : ""}</dl></section>
      ${rel2.length ? `<section class="sec"><header><h2>Related</h2></header><ul class="tl">${rel2.map(o => `<li><time>${esc(o.id.split("-")[0])}</time><div><a href="#item-${esc(o.id)}">${esc(o.title)}</a><div class="small">${esc(pname(o.assignee))} · ${o.status}</div></div></li>`).join("")}</ul></section>` : ""}
      <p class="small">Open in ${esc(SRC[it.source].n)} is disabled in this demo (mock data).</p>
    </aside>
  </div>`;
}

function vSearch() {
  const q = ui.q.trim();
  const ws = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = it => [it.id, it.title, it.body, it.project, pname(it.assignee), it.reporter, it.from, SRC[it.source].n, it.status, it.kind, it.channel, it.priority, ...(it.tags || []), it.due && it.due < Date.now() && it.status !== "done" ? "overdue" : ""].join(" ").toLowerCase();
  let res = ws.length ? items.filter(it => ws.every(w => hay(it).includes(w))) : [];
  if (ui.sq !== "all") res = res.filter(i => ui.sq === "open" ? i.status !== "done" : i.status === "done");
  res.sort((a, b) => (a.status === "done") - (b.status === "done") || sc(b) - sc(a));
  const tries = ["blocked", "payments", "Marcus", "overdue", "customer", "release 4.3", "security"];
  return `<h1>Search</h1><p class="sub">Search across Slack, Jira, GitHub and email at once: titles, messages, people, projects and ids.</p>
  <form class="sbox" id="sform" role="search"><input id="sIn" type="search" value="${esc(q)}" placeholder="Try “blocked”, “Acme” or “PR-1842”" aria-label="Search" autocomplete="off"><button class="btn big pri">Search</button></form>
  <div class="ctl"><div class="seg" role="group" aria-label="Status">${[["all", "Everything"], ["open", "Open"], ["done", "Done"]].map(([k, t]) => `<button data-sq="${k}" aria-pressed="${ui.sq === k}">${t}</button>`).join("")}</div></div>
  ${!q ? `<div class="hints"><span class="small">Try:</span>${tries.map(t => `<button class="chip btn" data-try="${esc(t)}">${esc(t)}</button>`).join("")}</div>`
    : res.length ? `<p class="small">${res.length} result${res.length > 1 ? "s" : ""} for “${esc(q)}”</p><ol class="rows">${res.map(it => row(it, "", { q })).join("")}</ol>`
    : stateBlock("", `No results for “${esc(q)}”`, "Check the spelling, search for a person or project, or try one of these.", `<div class="hints">${tries.slice(0, 5).map(t => `<button class="chip btn" data-try="${esc(t)}">${esc(t)}</button>`).join("")}</div>`, ART_SEARCH)}`;
}

function vError() {
  return `<h1>Couldn't refresh your radar</h1><p class="sub">Error state preview.</p>
  ${stateBlock("err", "2 of 4 sources failed to sync", "WorkRadar couldn't reach GitHub and Jira. Your last good data is from 09:12, so priorities and blockers may be out of date. We'll keep retrying every minute.", `<ul class="srclist"><li><i class="dot"></i>Slack · synced 1 min ago</li><li><i class="dot bad"></i>Jira · timed out after 30 s</li><li><i class="dot bad"></i>GitHub · token expired, reconnect needed</li><li><i class="dot"></i>Email · synced 2 min ago</li></ul><button class="btn big pri" data-act="retry-all">Retry now</button> <a class="btn big" href="#dashboard">View cached data</a>`, ART_ERR)}`;
}

const footer = () => `<nav class="screens" aria-label="Screens for design review"><b>Screens</b><a href="#dashboard">Dashboard</a><a href="#feed">Priority feed</a><a href="#item-INC-231">Item detail</a><a href="#search">Search</a><a href="#empty-state">Empty state</a><a href="#error-state">Error state</a><a href="#item-NOPE-1">Not found</a></nav>
  <details class="demo"><summary>Demo controls</summary><div class="seg"><button data-act="toggle-gh" aria-pressed="${ui.githubDown}">Simulate GitHub sync failure</button><button data-act="reset">Reset demo data</button></div><p class="small">All items are mock data. Your actions are saved in this browser only.</p></details>`;

/* ---------- router ---------- */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || "dashboard";
  let html, nav = h;
  if (h === "feed") html = vFeed();
  else if (h === "search") html = vSearch();
  else if (h === "empty-state") { html = vFeed(true); nav = "feed"; }
  else if (h === "error-state") { html = vError(); nav = ""; }
  else if (h.startsWith("item-")) { html = vDetail(h.slice(5)); nav = ""; }
  else { html = vDashboard(); nav = "dashboard"; }
  app.innerHTML = html + footer();
  document.querySelectorAll("[data-nav]").forEach(a => a.dataset.nav === nav ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const c = needsYou().length; $("#navCount").textContent = c || ""; $("#navCount").hidden = !c;
  document.title = h.startsWith("item-") && byId(h.slice(5)) ? byId(h.slice(5)).title + " · WorkRadar" : "WorkRadar";
}
function go(hash) { if (location.hash === "#" + hash) route(); else location.hash = hash; }
const rerender = () => { const y = scrollY; route(); scrollTo(0, y); };

/* ---------- actions ---------- */
let toastT;
function toast(msg, undo) {
  clearTimeout(toastT);
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button>Undo</button>` : ""}`;
  document.querySelectorAll(".toast").forEach(x => x.remove());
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
  s.querySelector("button")?.focus();
}
const close = () => { layer.innerHTML = ""; };
function assign(it) {
  const load = id => ranked().filter(i => i.assignee === id).length;
  modal(`<h2 id="mh">Assign ${esc(it.id)}</h2><p class="small">${esc(it.title)}</p><ul class="opts">${TEAM.map(t => `<li><button data-who="${t.id}" class="${it.assignee === t.id ? "cur" : ""}"><span class="av">${esc(ini(t.id))}</span><span><b>${esc(t.name)}</b><br><span class="small">${esc(t.role)}${it.assignee === t.id ? " · current owner" : ""}</span></span><span class="small">${load(t.id)} open</span></button></li>`).join("")}</ul>`,
    e => { const b = e.target.closest("[data-who]"); if (!b) return; close(); const w = b.dataset.who; if (w === it.assignee) return; change(it, x => { x.assignee = w; }, `Assigned ${it.id} to ${pname(w)}`); });
}
function snooze(it) {
  const d = new Date(); const tom = new Date(d); tom.setDate(d.getDate() + 1); tom.setHours(9, 0, 0, 0);
  const mon = new Date(d); mon.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); mon.setHours(9, 0, 0, 0);
  const opts = [["1 hour", Date.now() + HR], ["3 hours", Date.now() + 3 * HR], ["Tomorrow 9:00", +tom], ["Monday 9:00", +mon]];
  modal(`<h2 id="mh">Snooze ${esc(it.id)}</h2><p class="small">It leaves your feed and comes back on its own.</p><ul class="opts">${opts.map(([l, t], i) => `<li><button data-sn="${i}"><span class="av">${i + 1}</span><span><b>${l}</b><br><span class="small">${esc(new Date(t).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" }))}</span></span><span></span></button></li>`).join("")}</ul>`,
    e => { const b = e.target.closest("[data-sn]"); if (!b) return; close(); const [l, t] = opts[+b.dataset.sn]; change(it, x => { x.snoozedUntil = t; }, `Snoozed ${it.id} ${+b.dataset.sn < 2 ? "for " + l : "until " + l}`); });
}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-act],[data-filter],[data-srcf],[data-try],[data-sq],[data-f]");
  if (!a) return;
  if (a.dataset.f) { ui.filter = a.dataset.f; ui.src = "all"; return; }
  e.preventDefault();
  if (a.dataset.filter) { ui.filter = a.dataset.filter; return rerender(); }
  if (a.dataset.srcf) { ui.src = a.dataset.srcf; return rerender(); }
  if (a.dataset.sq) { ui.sq = a.dataset.sq; return rerender(); }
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
    case "ai-reset": ui.brief = null; ui.briefState = "idle"; return renderBriefOnly();
    case "toggle-gh": ui.githubDown = !ui.githubDown; return rerender();
    case "retry-gh": a.textContent = "Syncing…"; a.disabled = true; setTimeout(() => { ui.githubDown = false; rerender(); toast("GitHub synced. 0 new items."); }, 900); return;
    case "retry-all": a.textContent = "Retrying…"; a.disabled = true; setTimeout(() => { go("dashboard"); toast("All 4 sources synced"); }, 1100); return;
    case "reset": items = JSON.parse(JSON.stringify(seed)); ov = {}; try { localStorage.removeItem(KEY); } catch (er) {} ui.githubDown = false; ui.brief = null; rerender(); return toast("Demo data reset");
  }
});
document.addEventListener("change", e => { if (e.target.id === "sort") { ui.sort = e.target.value; rerender(); } });
document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "qs") { ui.q = $("#qsIn").value; $("#qsIn").value = ""; $("#qsIn").blur(); go("search"); }
  if (e.target.id === "sform") { ui.q = $("#sIn").value; route(); const i = $("#sIn"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
});
let st;
document.addEventListener("input", e => { if (e.target.id === "sIn") { clearTimeout(st); st = setTimeout(() => { ui.q = e.target.value; route(); const i = $("#sIn"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 180); } });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && layer.innerHTML) close();
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); ($("#sIn") || $("#qsIn")).focus(); }
});
addEventListener("hashchange", () => { route(); if (!location.hash.startsWith("#search")) scrollTo(0, 0); });
route();

/* live AI (only inside the hosted artifact; the ZIP build falls back to the instant brief) */
(async () => {
  try { ui.ai = window.claude && window.claude.use ? await window.claude.use("sample") : null; } catch (e) { ui.ai = null; }
  ui.aiChecked = true; renderBriefOnly();
})();
}
