# PostHog Impact Ledger

**Live: https://posthog-impact.pages.dev**

A data-backed ranking of the most impactful engineers in
[PostHog/posthog](https://github.com/PostHog/posthog) over the last 90 days
(2026-04-02 → 2026-07-01), scored against criteria the industry itself publishes —
not vibes.

- **[APPROACH.md](APPROACH.md)** — how this was built: research → spike → data
  interrogation → scoring → UI → deploy, including the data traps caught along the way
  (AI review bots masquerading as humans, dormant priority labels, weak issue–PR linkage).
- **[RESEARCH.md](RESEARCH.md)** — the criteria synthesis from SPACE, DORA, DX Core 4,
  the Beck/Orosz response to McKinsey, Google's code-review study, PR-latency research,
  and public engineering ladders.
- **[DESIGN.md](DESIGN.md)** — the design plan, written before any UI code.
- **[BACKLOG.md](BACKLOG.md)** — prioritized backlog, including deferred non-blockers.
- **TAKE_HOME.txt** — full transcript of the working session that produced this.

## The score

Six criteria, each a percentile (0–99) among the 132 active contributors, combined with
research-derived weights: shipped delivery ×.25, review influence ×.20, user-facing impact
×.20, codebase breadth ×.15, unblocking speed ×.10, collaboration gravity ×.10. Raw LOC and
raw commit counts are deliberately excluded. Bots — including eight AI review services that
present as human accounts — are filtered.

Data: 9,920 merged PRs, 833 issues, and 11,348 deployments pulled from the GitHub GraphQL
and REST APIs.

## Run it

```bash
npm install
npm run fetch-data   # pulls 90 days of PRs/issues/deployments (needs `gh` auth)
npm run score        # aggregates + scores -> src/data/leaderboard.json
npm run dev          # or: npm run build && npx wrangler pages deploy dist
```

The site is fully static — the scored data is baked in at build time, so hosting is free
(Cloudflare Pages) with no runtime dependencies.
