# WorkRadar

An AI-powered work prioritization dashboard for engineering managers. WorkRadar pulls team work from Slack, Jira, GitHub, email and calendar into one ranked view, so a manager can see in one screen:

- **Top work today**: every open item, ranked by an explainable priority score
- **What happened today**: a team activity feed of completions, comments and new items
- **Immediate actions required**: items that need the manager personally (decisions, replies, overdue, unowned)
- **Who is blocked**: each blocked person, what they wait on, and which item unblocks them
- **Team**: member count, current workload per person (chart) and recent activity
- **Critical meetings**: upcoming meetings synced from calendar and email invites, linked to urgent work, with an AI prep note

All data is mock data (`data.js`). There is no backend.

## Run it

No build step and no install. Either:

- open `index.html` in a browser, or
- serve the folder: `npx serve .` and open the printed URL.

Live demo (hosted as a Claude artifact): https://claude.ai/artifact/JjN5nEssUmiKs6NvwxQSeJ

## Screens (hash routes)

| Screen | URL |
| --- | --- |
| Dashboard: KPI cards, AI summary, critical meetings, top priorities, who is blocked, team workload chart, work-by-source chart, today's activity | `#dashboard` |
| Priority feed (filters, source filter, sort) | `#feed` |
| Item detail (score breakdown, thread, suggested next step) | `#item-INC-231` |
| Meetings (critical / all) | `#meetings` |
| Meeting detail (AI prep note, agenda, attendees, linked work) | `#meeting-M-103` |
| Team (workload chart, member cards with status) | `#team` |
| Search across all sources, including meetings | `#search` |
| Empty state | `#empty-state` (also: any feed filter with no results, a search with no results) |
| Error state | `#error-state`, `#item-NOPE-1` (not found), "Simulate GitHub sync error" in the sidebar |

Every screen is linked from the "Screens" row at the bottom of each page.

## Features

- **Design.** Modern SaaS layout: sidebar navigation, card grid, line icons, Inter type, light and dark themes. KPI cards: Immediate Actions Required, Blocked Team Members, Completed Today, Open Work Items.
- **Charts.** Team workload (stacked bars: open / in review / blocked per person) and open work by source (donut), with legends and hover tooltips.
- **AI summary.** Five short sections with icons (top priority, needs your action, who is blocked, next critical meeting, done today). The instant summary is generated from the live data every time something changes (biggest risk and suggested action, what needs you, who is blocked and what unblocks them, what got done). In the hosted demo, **Write with Claude** sends the ranked items to Claude and shows Claude's written brief; it falls back to the instant brief on any error.
- **Priority scoring.** Transparent points model: source priority (P0–P3), deadline (overdue, within 4 h, within a day), blocked, stuck over a day, unblocks a teammate, customer impact, security risk, asks the manager directly, no owner. The detail page shows every reason and its points.
- **Actions.** Assign (with each person's open load), Mark done, Snooze (1 h, 3 h, tomorrow 9:00, Monday 9:00), plus Reopen / Unsnooze. Every action has Undo and is logged on the item. State is saved in the browser's localStorage; "Reset demo data" restores it.
- **Search.** Matches ids, titles, message text, people, projects, sources, status, tags and the keyword "overdue", with highlighting and status filter. Press `/` anywhere to search.
- Responsive down to 360 px, light and dark themes, keyboard accessible (focus rings, Esc closes dialogs).

## Files

- `index.html`: shell, top navigation
- `styles.css`: design system (Inter, card grid, status colours, chart palette)
- `data.js`: mock team, 24 work items and 8 meetings (times are relative to page load so the demo always reads as "today")
- `app.js`: scoring, AI brief, views, router and actions
- `AI_WORKFLOW_LOG.md`: where AI was used and what was changed by hand
