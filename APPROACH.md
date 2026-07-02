# Approach — PostHog Impact Ledger

Live: https://posthog-impact.pages.dev
Task: from the last 90 days of PostHog/posthog activity, identify the top 5 most impactful
engineers using criteria the industry actually endorses, explain each pick with evidence, and
host the result as an interactive leaderboard.

## 1. Research before code

We compiled a consensus definition of "impact" from the published record rather than inventing
one: the SPACE framework (Forsgren et al.), DORA's four keys, the DX Core 4, the Beck/Orosz
response to McKinsey, Google's ICSE 2018 code-review study, PR-latency research
(arXiv:2108.09946), and public engineering ladders (Dropbox IC5). The synthesis (RESEARCH.md)
produced six criteria, each with a GitHub-computable proxy, plus explicit anti-criteria: no raw
lines of code, no single metric, no individual-output-only views.

## 2. Spike before building

Before committing to any architecture we spent ~10 API calls confirming the core assumptions:

- GitHub GraphQL search returns merged PRs with author, diff stats, reviews, and labels at
  1 rate-limit point per 100 PRs — the whole 90-day window costs ~110 of 5,000 hourly points.
- The search API's 1,000-result cap is dodged with 3-day merge-date windows.
- PostHog's Deployments API is live (dev / prod-us / prod-eu, one SHA per deploy) and the repo
  deploys master continuously — so "merged to master" genuinely means "shipped to production."
- 99.8% of PR titles are conventional commits and 91% carry a scope (feat(flags): …), giving a
  free breadth-of-codebase signal without fetching file lists.

The spike scripts were deleted; only these learnings were kept.

## 3. Pull the data, then interrogate it before trusting it

One fetch script (scripts/fetch.mjs) pulled 9,920 merged PRs, 833 issues, and 11,348
deployments into local JSON. A profiling pass (scripts/explore.mjs) over the raw data caught
three things that would have silently corrupted the ranking:

- AI review bots dominate review volume: greptile-apps alone posted 5,623 reviews, and eight
  machine accounts (Copilot, Codex, Graphite, Veria, …) present as User/Organization rather
  than Bot. Fixed by refetching with reviewer account types plus a verified denylist —
  otherwise "review influence" would have crowned a fleet of bots.
- Only 1.7% of PRs auto-close issues in this repo, so issue-closure was demoted from a primary
  criterion to a bonus signal within user-facing impact.
- PostHog's explicit priority machinery (P0–P3 labels) is dormant in this window (zero uses),
  so we did not weight by priority labels; scope-level merge volume serves as the revealed
  priority map instead.

We also aligned computation with definition: reviews given on bot-authored PRs (rubber-stamping
automation) do not count toward review influence.

## 4. Scoring model

score = Σ weight × percentile, computed among active contributors (≥3 merged PRs or ≥10
reviews; 132 engineers qualify):

| Criterion | Weight | Proxy |
|---|---|---|
| Shipped delivery | .25 | PRs merged to master, extra credit for ≥50-line changes |
| Review influence | .20 | Reviews on others' merged PRs + distinct authors reviewed |
| User-facing impact | .20 | Issues closed by their PRs + feat/fix/perf PRs shipped |
| Codebase breadth | .15 | Distinct conventional-commit scopes |
| Unblocking speed | .10 | Median hours from PR open to their review (10+ reviews) |
| Collaboration gravity | .10 | Reviews + discussion attracted by their own PRs |

Percentiles (capped at 99th) keep any runaway metric from dominating — the window contains a
1.5M-line PR that scores the same as any other 99th-percentile delivery. Weights follow the
research emphasis: outcomes first (.45), force-multiplication second (.30), scope and pull
(.25).

Result: 1. pauldambra (97.4) 2. andrewm4894 (96.0) 3. Gilbert09 (94.4) 4. rnegron (93.7)
5. skoob13 (93.1). The profiles differ visibly — an all-rounder across 98 areas, a volume
leader with 851 shipped PRs, reviewer-multipliers with ~250 reviews each — which is exactly
what a multidimensional score should surface.

## 5. UI under anti-slop constraints

Design tokens were defined before any component code (DESIGN.md): a palette derived from
PostHog's actual brand (orange #F54E00, blue #1D4AFF, yellow #F9BD2B on near-white paper and
ink), two deliberate typefaces (Bricolage Grotesque display, IBM Plex Sans/Mono body and data),
and a newspaper-agate ledger layout — ranked full-width rows separated by rules, an asymmetric
masthead, no card grids, no gradients, no eyebrow labels. The one signature element is the
impact fingerprint: a segmented bar per engineer whose segment widths are each criterion's
contribution to their score, so the visualization is the explanation. Every fingerprint
segment is hoverable/focusable for the underlying evidence; each top-5 row expands into a
per-criterion evidence panel; the full 132-engineer table re-sorts by any column. shadcn
primitives (table, tooltip, tabs, button) supply the interaction layer, restyled by our tokens.
The methodology section cites all seven sources and states what we deliberately do not count.

## 6. Hosting at zero cost

The scoring output is baked into the bundle at build time, so the deliverable is a fully
static Vite build — no backend, no runtime API calls, no keys to expire. Deployed with
wrangler to Cloudflare Pages (free tier, direct upload, no build minutes): three files,
~400 KB, ~140 ms TTFB, no expiry.

Refresh cycle when wanted:
`npm run fetch-data && npm run score && npm run build && npx wrangler pages deploy dist --project-name posthog-impact`

## Known limitations

The window is a fixed snapshot (2026-04-02 → 2026-07-01). All qualitative dimensions are
proxied through repo activity — mentorship, design docs, incident response, and anything
outside this one repository are invisible to it. The footer says what the score is: a measure
of repo activity against published criteria, a proxy and not a verdict on anyone's worth.
