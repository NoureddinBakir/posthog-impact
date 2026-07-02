# Backlog — PostHog Impact Leaderboard

Ranked. Top = must handle early. Non-blockers stay here until the end.

## Now (blocking the core deliverable)
1. Data pipeline: fetch 90d PRs / issues / deployments (scripts/fetch.mjs) — running
2. Research synthesis: consensus impact criteria from arXiv + Stripe/DoorDash/Ramp/DORA/SPACE — agent running
3. Scoring model: turn research into weighted formula (scripts/score.mjs), bot filtering
4. UI: design plan (tokens first, anti-slop constraints), then leaderboard app (Vite + React + Tailwind + shadcn)
5. Local verify (build + browser screenshot), then Cloudflare Pages deploy

## Next (should have before calling it done)
6. Methodology page/section citing sources (research agent deliverable D)
7. Per-engineer "why they're top 5" explanation columns — each criterion, what + how
8. Score-breakdown visualization per engineer (signature element candidate)

## Deferred (non-blockers)
- Refresh pipeline (re-run fetch on a schedule / GitHub Action) — static snapshot is fine for v1
- Deployment→PR SHA mapping for exact "who shipped which deploy" (v1 uses merged-to-master = shipped, verified continuous deploy)
- Review-network graph visualization
- Handle >950-results-per-window edge if PostHog volume spikes (warning logged in fetch)
- README with how-to-regenerate instructions

## Learnings (from spike — artifacts deleted)
- GraphQL search: 1 point / 100 PRs; ~9.9k merged PRs in 90d; 3-day windows dodge the 1000-result cap
- Deployments API live: dev / prod-us / prod-eu, SHA per deploy, continuous deploy on master merge
- Bots filterable via author.__typename == 'Bot'; PR titles carry conventional-commit scopes = free breadth proxy
- gh auth token works for direct fetch() calls; 5000 pts/hr is 40x headroom
