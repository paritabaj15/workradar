# WorkRadar: AI workflow log (Steps 2 and 3)

Raw notes for the AI Workflow document. Keep adding to the "Manual changes" section as you edit.

## Tools used

| Tool | Used for |
| --- | --- |
| Claude (Opus 5.5) in Claude Code, inside a Claude project | Product breakdown, mock data, UI design, all application code, testing, README |
| Headless Chrome + Playwright (run by Claude) | Screenshots of every screen at 1280 px and 390 px, scripted clicks through Assign / Done / Snooze, console-error check |
| Claude artifacts | Hosting the live demo; the `sample` capability lets the hosted page call Claude for the AI summary |
| Claude (at runtime, in the app) | "Write with Claude" button generates the manager's daily brief from the ranked items |

## Significant prompts

1. **Build prompt (from Pari, via the project):** the full assignment brief and the 6-step checklist, with Steps 2 and 3 handed to this thread: "a polished, high-fidelity working web app WorkRadar with mock data (Slack/Jira/GitHub/Email items for a team): Dashboard, AI-generated summary (top work today, what happened today, needs attention, who is blocked), Priority feed, Search, Item detail page, Empty/Error states, and actions Assign / Mark Done / Snooze. It must be a live demo with a shareable link… The live app doubles as the UX design deliverable."
2. **Runtime AI prompt (inside `app.js`, `askClaude`)**: "You are WorkRadar, an assistant that briefs an engineering manager on their team's day… Write today's brief in 3 or 4 short paragraphs, under 150 words: 1) the single biggest risk and the concrete action, 2) what needs the manager personally today, 3) who is blocked and the one action that unblocks the most people, 4) what got done today. Use first names and item ids… Return only JSON: {"paragraphs":[…]}" followed by the ranked items as JSON.

## What AI generated

- The mock world: a 7-person team and 24 items across 4 sources, written as one connected story (a payments incident, a release go/no-go, a credentials problem that blocks QA and the release, a customer renewal at risk, a sick-day handoff, overdue interview feedback, and 6 things shipped today).
- The explainable priority score (points per reason) and the four dashboard buckets.
- The instant (rule-based) brief generator and the Claude-written brief with fallback.
- Visual design: "departure board" concept, Archivo type, black/white with one red for urgent, large rank numerals.
- All screens, empty and error states, Assign / Done / Snooze with Undo, search with highlighting, routing, localStorage persistence, README.

## Changes made after reviewing the output (by Claude, from screenshots)

1. **Wrong "unblocks" logic.** v1 inferred blockers from the `related` field, so the brief claimed "finishing WR-412 unblocks Aisha" (wrong: the release ticket doesn't unblock QA). Added an explicit `blockedOn` field to the data; scoring and the brief now use it, so the brief correctly says "Finishing OPS-77 (Diego) unblocks Aisha."
2. **Lower-casing broke proper nouns** in the brief ("priority p0 in slack", "staging db"). Replaced with first-letter-only lower-casing.
3. **Snooze toast read "for until Tomorrow 9:00".** Fixed wording.
4. **Blocked person whose blocker is finished** had no hint. Added "OPS-77 is done. Check in with Aisha to resume."
5. Layout polish: empty rank column on unranked lists (search, attention), timeline time/badge spacing, underlined button links, feed subtitle wording.

## Manual changes by Pari

_(Fill in: anything you changed yourself, e.g. copy, data, scoring weights, design.)_

## Key trade-offs

- **No framework, no build step.** Plain HTML/CSS/JS keeps the ZIP runnable by double-click and the hosted demo identical to the source. Cost: hand-written rendering instead of components.
- **Two-layer AI summary.** An instant, deterministic brief always works (offline, from the ZIP, under rate limits); the Claude-written brief is on demand. Avoids an AI call on every page load and never leaves the manager with a blank summary.
- **Explainable rules for ranking, AI for language.** Priority comes from a transparent points model shown on every item, because managers must trust why something is #1; the LLM is used where it adds most: turning the ranked list into a readable brief and suggestions.
- **Mock data with relative times.** Items are stored as "minutes ago / hours until due", so the demo reads as today whenever it is opened.
- **Browser-only persistence.** Actions are saved in localStorage per viewer; no shared backend, as the brief allows mock data.
- **Live app as the UX deliverable.** High-fidelity screens are the working app itself (with a "Screens" index), instead of a separate Figma file that could drift from the build.
