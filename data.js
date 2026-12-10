/* WorkRadar mock data.
   Times are relative to page load (minutes ago / hours until due) so the demo always reads as "today".
   source: slack | jira | github | email
   status: open | blocked | review | done
   priority: P0..P3 (as set in the source tool, or inferred for Slack/Email) */
window.WR_TEAM = [
  { id: "you", color: "#475569", name: "You", role: "Engineering manager" },
  { id: "priya", color: "#7c3aed", name: "Priya Shah", role: "Frontend engineer" },
  { id: "marcus", color: "#0891b2", name: "Marcus Lee", role: "Backend engineer" },
  { id: "aisha", color: "#db2777", name: "Aisha Khan", role: "QA engineer" },
  { id: "diego", color: "#ea580c", name: "Diego Alvarez", role: "DevOps engineer" },
  { id: "hannah", color: "#16a34a", name: "Hannah Kim", role: "Product designer" },
  { id: "tom", color: "#2563eb", name: "Tom Becker", role: "Mobile engineer" },
  { id: "sara", color: "#ca8a04", name: "Sara Novak", role: "Data analyst", away: "Out tomorrow" }
];

window.WR_ITEMS = [
  {
    id: "INC-231", source: "slack", channel: "#incidents", kind: "Incident alert",
    title: "Checkout payments failing for EU card users",
    body: "Payment gateway is returning 502 for ~3% of EU card checkouts since 07:50. Started right after payment-gateway 3.8.1 was deployed. Revenue impact roughly €1.2k per hour.",
    priority: "P0", status: "open", assignee: "marcus", reporter: "PagerDuty bot", project: "Payments",
    ago: 42, dueIn: 2, customer: true, mentionsYou: true, tags: ["incident", "revenue"],
    suggestion: "Confirm Marcus owns the fix and ask Diego to prepare a rollback of payment-gateway 3.8.1 if it is not resolved by late morning.",
    thread: [
      { who: "PagerDuty bot", ago: 42, text: "TRIGGERED: checkout-eu 5xx rate 3.1% (threshold 1%)." },
      { who: "Marcus Lee", ago: 35, text: "Looking. Errors line up with the 3.8.1 deploy, checking the new 3DS timeout." },
      { who: "Diego Alvarez", ago: 20, text: "Rollback is ready if we need it, just say the word." },
      { who: "Marcus Lee", ago: 8, text: "@you do we roll back now or give me 1h for a hotfix?" }
    ],
    related: ["WR-412", "PR-1842"]
  },
  {
    id: "WR-412", source: "jira", kind: "Epic", title: "Release 4.3 go/no-go: 2 blockers still open",
    body: "Release 4.3 is scheduled for tomorrow 10:00. Open blockers: INC-231 (payments) and QA-301 (regression suite cannot run). Go/no-go decision is due today 17:00.",
    priority: "P1", status: "open", assignee: "you", reporter: "Release bot", project: "Release 4.3",
    ago: 180, dueIn: 6, customer: false, mentionsYou: true, tags: ["release", "decision"],
    suggestion: "Hold the go/no-go until QA-301 is unblocked; if the regression suite cannot run by 15:00, move the release to Monday.",
    thread: [
      { who: "Release bot", ago: 180, text: "Go/no-go checklist created. 2 of 9 items blocking." },
      { who: "Aisha Khan", ago: 95, text: "Regression can't run until staging DB creds are fixed (QA-301)." }
    ],
    related: ["INC-231", "QA-301"]
  },
  {
    id: "PR-1842", source: "github", kind: "Pull request", title: "Migrate session store to Redis",
    body: "Moves user sessions from Postgres to Redis to cut login latency by ~40%. Approved by 1 of 2 required reviewers. Waiting 2 days for the second review.",
    priority: "P2", status: "blocked", assignee: "priya", reporter: "Priya Shah", project: "Platform",
    blockedOn: "INC-231", blockedBy: "Needs a second review from Marcus, who is on the payments incident", blockedFor: 2880,
    ago: 2880, dueIn: 30, customer: false, mentionsYou: false, tags: ["review"],
    suggestion: "Reassign the second review to Diego so Priya is not blocked behind the incident.",
    thread: [
      { who: "Priya Shah", ago: 2880, text: "Ready for review. Load test results attached." },
      { who: "Diego Alvarez", ago: 2600, text: "Approved from the infra side." },
      { who: "Priya Shah", ago: 300, text: "Still need a second approval, anyone free?" }
    ],
    related: ["INC-231"]
  },
  {
    id: "MOB-88", source: "jira", kind: "Bug", title: "iOS build fails on the new Xcode 17 CI runners",
    body: "All iOS builds fail at the signing step since CI runners were upgraded. No TestFlight builds for 2 days.",
    priority: "P1", status: "blocked", assignee: "tom", reporter: "Tom Becker", project: "Mobile",
    blockedBy: "CI runner image needs the new signing certificate; waiting on Diego", blockedFor: 1500,
    ago: 1500, dueIn: 20, customer: false, mentionsYou: false, tags: ["ci", "mobile"],
    suggestion: "Ask Diego to pair with Tom for 30 minutes today; this is a 1-line image change blocking every iOS build.",
    thread: [
      { who: "Tom Becker", ago: 1500, text: "Signing fails: certificate not found in keychain on macos-15 image." },
      { who: "Tom Becker", ago: 240, text: "@diego any ETA on the runner image? Still blocked." }
    ],
    related: ["OPS-77"]
  },
  {
    id: "EM-5521", source: "email", from: "VP Operations, Acme Corp", kind: "Customer email",
    title: "Acme renewal at risk after last week's SSO outages",
    body: "\"We had three SSO outages last week that locked out 400 staff. Before our renewal call on Monday we need a written root cause and a prevention plan.\"",
    priority: "P1", status: "open", assignee: null, reporter: "Acme Corp", project: "Customer",
    ago: 95, dueIn: 8, customer: true, mentionsYou: true, tags: ["customer", "renewal"],
    suggestion: "Assign Marcus to draft the root cause once INC-231 is stable; you send the reply today so Acme hears back within 24h.",
    thread: [
      { who: "VP Operations, Acme Corp", ago: 95, text: "Need a written RCA and prevention plan before Monday's renewal call." },
      { who: "Account manager", ago: 60, text: "Forwarding to engineering. This account is $240k ARR." }
    ],
    related: []
  },
  {
    id: "OPS-77", source: "jira", kind: "Task", title: "Rotate and share staging DB credentials",
    body: "Staging DB credentials were rotated by the security job on Tuesday and were not shared with QA or CI. Blocks the regression suite.",
    priority: "P1", status: "open", assignee: "diego", reporter: "Aisha Khan", project: "Platform",
    ago: 600, dueIn: 3, customer: false, mentionsYou: false, tags: ["unblocks-others"],
    suggestion: "This one task unblocks Aisha and the release; ask Diego to do it before anything else.",
    thread: [
      { who: "Aisha Khan", ago: 600, text: "Can't connect to staging DB from the QA runner." },
      { who: "Diego Alvarez", ago: 400, text: "Will rotate and push to the vault after the incident." }
    ],
    related: ["QA-301", "WR-412"]
  },
  {
    id: "QA-301", source: "jira", kind: "Task", title: "Regression suite blocked: staging DB credentials expired",
    body: "The 4.3 regression suite (1,240 tests) cannot run because staging DB credentials expired.",
    priority: "P1", status: "blocked", assignee: "aisha", reporter: "Aisha Khan", project: "Release 4.3",
    blockedOn: "OPS-77", blockedBy: "Staging DB credentials; waiting on OPS-77 (Diego)", blockedFor: 600,
    ago: 600, dueIn: 5, customer: false, mentionsYou: false, tags: ["release"],
    suggestion: "No action for Aisha until OPS-77 is done; meanwhile she can run the mobile smoke tests.",
    thread: [
      { who: "Aisha Khan", ago: 600, text: "Blocked on OPS-77. Will start the run as soon as creds land." }
    ],
    related: ["OPS-77", "WR-412"]
  },
  {
    id: "GH-SEC-19", source: "github", kind: "Security alert", title: "Critical vulnerability in jsonwebtoken below 9.0.2",
    body: "Dependabot flagged a critical vulnerability (signature bypass) in jsonwebtoken used by the auth service. Fix PR can be generated automatically.",
    priority: "P1", status: "open", assignee: null, reporter: "Dependabot", project: "Platform",
    ago: 300, dueIn: 24, customer: false, mentionsYou: false, tags: ["security"],
    suggestion: "Assign to Priya; the upgrade PR is auto-generated and needs only a test run.",
    thread: [{ who: "Dependabot", ago: 300, text: "Critical severity. Upgrade to 9.0.2." }],
    related: []
  },
  {
    id: "DATA-58", source: "jira", kind: "Bug", title: "KPI dashboard shows zero sign-ups since Tuesday",
    body: "The weekly KPI dashboard shows 0 sign-ups since Tuesday. Raw events look fine, so the ETL job is suspected. Leadership review is tomorrow morning.",
    priority: "P1", status: "open", assignee: "sara", reporter: "Head of Growth", project: "Data",
    ago: 240, dueIn: 5, customer: false, mentionsYou: false, tags: ["leadership"],
    suggestion: "Sara is out tomorrow; make sure the fix or a handoff note lands today.",
    thread: [
      { who: "Head of Growth", ago: 240, text: "Need this right for tomorrow's review." },
      { who: "Sara Novak", ago: 120, text: "Found it: the ETL job filters on the old event name. Fix in progress." }
    ],
    related: ["SL-7781"]
  },
  {
    id: "SL-7781", source: "slack", channel: "#team-core", kind: "Message", title: "Sara is out sick tomorrow: who takes DATA-58?",
    body: "Sara will be out tomorrow and asks who should take over DATA-58 if it is not finished today.",
    priority: "P2", status: "open", assignee: "you", reporter: "Sara Novak", project: "Data",
    ago: 70, dueIn: 7, customer: false, mentionsYou: true, tags: ["people"],
    suggestion: "Reply in thread naming Priya as backup and ask Sara for a 5-line handoff note.",
    thread: [{ who: "Sara Novak", ago: 70, text: "@you I'm out tomorrow. If DATA-58 isn't merged today, who should pick it up?" }],
    related: ["DATA-58"]
  },
  {
    id: "SL-7760", source: "slack", channel: "DM", kind: "Direct message", title: "Sign-off needed on the new onboarding flow",
    body: "Hannah needs your sign-off on the onboarding redesign by Friday so engineering can start on Monday.",
    priority: "P2", status: "open", assignee: "you", reporter: "Hannah Kim", project: "Growth",
    ago: 150, dueIn: 26, customer: false, mentionsYou: true, tags: ["approval"],
    suggestion: "Block 20 minutes tomorrow morning to review the prototype.",
    thread: [{ who: "Hannah Kim", ago: 150, text: "Prototype is ready, could you sign off by Friday?" }],
    related: []
  },
  {
    id: "EM-5530", source: "email", from: "Recruiting", kind: "Email", title: "Interview feedback overdue: backend candidate",
    body: "Your feedback for yesterday's backend candidate was due this morning. The candidate has a competing offer expiring tomorrow.",
    priority: "P2", status: "open", assignee: "you", reporter: "Recruiting", project: "Hiring",
    ago: 200, dueIn: -3, customer: false, mentionsYou: true, tags: ["hiring"],
    suggestion: "Five minutes now: submit feedback so recruiting can move before the competing offer expires.",
    thread: [{ who: "Recruiting", ago: 200, text: "Reminder: feedback was due 9:00. Candidate has a competing offer." }],
    related: []
  },
  {
    id: "EM-5534", source: "email", from: "Finance", kind: "Email", title: "Approve Q1 cloud budget",
    body: "Finance needs approval for the Q1 cloud budget ($84k, up 12%) by Monday.",
    priority: "P3", status: "open", assignee: "you", reporter: "Finance", project: "Budget",
    ago: 400, dueIn: 72, customer: false, mentionsYou: true, tags: ["approval"],
    suggestion: "Can wait until Friday; ask Diego for the cost breakdown first.",
    thread: [{ who: "Finance", ago: 400, text: "Please approve or comment by Monday." }],
    related: []
  },
  {
    id: "PR-1851", source: "github", kind: "Pull request", title: "Add rate limiting to the public API",
    body: "Adds token-bucket rate limiting (100 req/min per key). In review with 6 comments resolved.",
    priority: "P2", status: "review", assignee: "marcus", reporter: "Marcus Lee", project: "Platform",
    ago: 900, dueIn: 48, customer: false, mentionsYou: false, tags: ["review"],
    suggestion: "Fine to wait until the incident is closed.",
    thread: [{ who: "Priya Shah", ago: 500, text: "Looks good, one nit on the headers." }],
    related: []
  },
  {
    id: "WEB-219", source: "jira", kind: "Bug", title: "Search results page slow (p95 3.4s)",
    body: "Search p95 latency regressed from 1.1s to 3.4s after the index change last sprint.",
    priority: "P2", status: "open", assignee: "priya", reporter: "Support", project: "Web",
    ago: 1300, dueIn: 96, customer: true, mentionsYou: false, tags: ["performance"],
    suggestion: "Plan for next sprint unless support tickets grow.",
    thread: [{ who: "Support", ago: 1300, text: "12 tickets this week mention slow search." }],
    related: []
  },
  {
    id: "MOB-91", source: "jira", kind: "Bug", title: "Push notification opt-in dropped on Android 4.2",
    body: "Opt-in rate fell from 61% to 44% after Android 4.2 rolled out. The new permission prompt may show too early.",
    priority: "P2", status: "open", assignee: "tom", reporter: "Sara Novak", project: "Mobile",
    ago: 180, dueIn: 72, customer: false, mentionsYou: false, tags: ["metrics"],
    suggestion: "Tom is blocked on iOS builds; good moment for him to look at this.",
    thread: [{ who: "Sara Novak", ago: 180, text: "Opt-in drop is clear in today's data." }],
    related: ["MOB-88"]
  },
  {
    id: "SL-7702", source: "slack", channel: "#design", kind: "Thread", title: "Accessibility audit: 14 contrast issues found",
    body: "External audit found 14 colour-contrast issues on web, 3 of them on checkout.",
    priority: "P3", status: "open", assignee: "hannah", reporter: "Hannah Kim", project: "Web",
    ago: 1000, dueIn: 120, customer: false, mentionsYou: false, tags: ["a11y"],
    suggestion: "Bundle the 3 checkout fixes into the next sprint.",
    thread: [{ who: "Hannah Kim", ago: 1000, text: "Audit report attached; 3 issues are on checkout." }],
    related: []
  },
  {
    id: "GH-2210", source: "github", kind: "Issue", title: "Flaky test: checkout.spec.ts times out",
    body: "checkout.spec.ts failed 7 of the last 50 CI runs with a timeout.",
    priority: "P3", status: "open", assignee: "aisha", reporter: "CI bot", project: "Web",
    ago: 2000, dueIn: 120, customer: false, mentionsYou: false, tags: ["ci"],
    suggestion: "Low urgency; pick up after the release.",
    thread: [{ who: "CI bot", ago: 2000, text: "Failure rate 14% over 50 runs." }],
    related: []
  },
  /* Things that already happened today */
  {
    id: "PR-1846", source: "github", kind: "Pull request", title: "Upgrade Node to 22 LTS (merged)",
    body: "Merged after a green CI run. All services now on Node 22.",
    priority: "P2", status: "done", assignee: "diego", reporter: "Diego Alvarez", project: "Platform",
    ago: 1400, doneAgo: 120, dueIn: null, tags: ["merged"], thread: [], related: []
  },
  {
    id: "PR-1839", source: "github", kind: "Pull request", title: "Dark mode for settings (merged)",
    body: "Settings screens now follow the system theme.",
    priority: "P3", status: "done", assignee: "priya", reporter: "Priya Shah", project: "Web",
    ago: 3000, doneAgo: 180, dueIn: null, tags: ["merged"], thread: [], related: []
  },
  {
    id: "EM-5519", source: "email", from: "Globex procurement", kind: "Email", title: "Globex signed the phase 2 statement of work",
    body: "Globex countersigned the phase 2 SOW. Kickoff proposed for the 18th.",
    priority: "P2", status: "done", assignee: "you", reporter: "Globex", project: "Customer",
    ago: 260, doneAgo: 240, dueIn: null, customer: true, tags: ["win"], thread: [], related: []
  },
  {
    id: "SL-7740", source: "slack", channel: "#releases", kind: "Release", title: "Android 4.2.0 rolled out to 100% of users",
    body: "Staged rollout completed with a crash-free rate of 99.7%.",
    priority: "P2", status: "done", assignee: "tom", reporter: "Tom Becker", project: "Mobile",
    ago: 320, doneAgo: 300, dueIn: null, tags: ["release"], thread: [], related: ["MOB-91"]
  },
  {
    id: "WEB-205", source: "jira", kind: "Bug", title: "Fix double charge on payment retry (closed)",
    body: "Idempotency key added to retries. Verified in production.",
    priority: "P1", status: "done", assignee: "marcus", reporter: "Support", project: "Payments",
    ago: 2500, doneAgo: 420, dueIn: null, customer: true, tags: ["fixed"], thread: [], related: []
  },
  {
    id: "QA-296", source: "jira", kind: "Task", title: "Payments regression sign-off (done)",
    body: "Payments regression passed: 212 of 212 tests.",
    priority: "P2", status: "done", assignee: "aisha", reporter: "Aisha Khan", project: "Release 4.3",
    ago: 900, doneAgo: 520, dueIn: null, tags: ["qa"], thread: [], related: []
  }
];

/* Upcoming meetings synced from the manager's calendar and email invites.
   startIn: hours from page load; dur: minutes. critical = WorkRadar flags it on the dashboard. */
window.WR_MEETINGS = [
  {
    id: "M-101", title: "Payments incident review", source: "calendar", startIn: 1.5, dur: 30, location: "Zoom",
    organizer: "Head of Payments", attendees: ["you", "marcus", "diego"], critical: true,
    why: "Decides rollback vs hotfix for INC-231 (P0, revenue impact)",
    prep: "Ask Marcus for the hotfix ETA before the call. If it is over 1 hour, approve Diego's rollback of payment-gateway 3.8.1.",
    agenda: ["Current error rate and revenue impact", "Rollback vs hotfix decision", "Customer communication"],
    related: ["INC-231"]
  },
  {
    id: "M-102", title: "Backend candidate debrief", source: "email", startIn: 2.5, dur: 25, location: "Room 4B",
    organizer: "Recruiting", attendees: ["you", "marcus", "priya"], critical: true,
    why: "Your interview feedback is overdue and the candidate has a competing offer",
    prep: "Submit your written feedback (EM-5530) before the debrief so the panel can decide today.",
    agenda: ["Panel feedback", "Hire / no hire", "Offer timeline"],
    related: ["EM-5530"]
  },
  {
    id: "M-103", title: "Release 4.3 go/no-go", source: "calendar", startIn: 4, dur: 45, location: "Zoom",
    organizer: "Release bot", attendees: ["you", "aisha", "diego", "tom", "priya"], critical: true,
    why: "2 release blockers are still open (INC-231, QA-301)",
    prep: "Regression cannot run until OPS-77 lands. Recommend moving the release to Monday unless the suite is green by 15:00.",
    agenda: ["Blocker status", "Regression results", "Go / no-go"],
    related: ["WR-412", "QA-301", "OPS-77"]
  },
  {
    id: "M-104", title: "1:1 with Tom", source: "calendar", startIn: 5, dur: 30, location: "Zoom",
    organizer: "You", attendees: ["you", "tom"], critical: false,
    why: "Tom has been blocked on iOS builds for 2 days",
    prep: "Check how the MOB-88 block is affecting him; offer to escalate the runner image with Diego.",
    agenda: ["Blockers", "Android opt-in drop (MOB-91)", "Growth goals"],
    related: ["MOB-88", "MOB-91"]
  },
  {
    id: "M-105", title: "Leadership KPI review", source: "calendar", startIn: 16, dur: 60, location: "Board room",
    organizer: "Head of Growth", attendees: ["you", "sara"], critical: true,
    why: "Sign-up numbers on the KPI dashboard are wrong (DATA-58) and Sara is out tomorrow",
    prep: "Make sure DATA-58 is fixed today or bring a note explaining the zero sign-ups.",
    agenda: ["Weekly KPIs", "Sign-up funnel", "Q1 targets"],
    related: ["DATA-58", "SL-7781"]
  },
  {
    id: "M-106", title: "Acme Corp renewal prep", source: "email", startIn: 19, dur: 30, location: "Zoom",
    organizer: "Account manager", attendees: ["you", "marcus"], critical: true,
    why: "$240k ARR renewal at risk after SSO outages",
    prep: "Have the SSO root cause and prevention plan drafted (EM-5521) before this prep call.",
    agenda: ["Root cause summary", "Prevention plan", "Renewal call strategy"],
    related: ["EM-5521"]
  },
  {
    id: "M-107", title: "Design review: onboarding flow", source: "calendar", startIn: 22, dur: 45, location: "Room 2A",
    organizer: "Hannah Kim", attendees: ["you", "hannah", "priya"], critical: false,
    why: "Hannah needs your sign-off by Friday",
    prep: "Review the prototype beforehand (SL-7760).",
    agenda: ["Walkthrough", "Open questions", "Sign-off"],
    related: ["SL-7760"]
  },
  {
    id: "M-108", title: "Sprint planning", source: "calendar", startIn: 70, dur: 60, location: "Zoom",
    organizer: "You", attendees: ["you", "priya", "marcus", "aisha", "diego", "hannah", "tom", "sara"], critical: false,
    why: "Regular team ceremony", prep: "Pull WEB-219 and the 3 checkout accessibility fixes into scope.",
    agenda: ["Sprint goal", "Capacity", "Scope"], related: ["WEB-219", "SL-7702"]
  }
];
