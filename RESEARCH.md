# Research synthesis — what the industry actually counts as engineering impact

Compiled 2026-07-01 from framework papers, academic studies, and public engineering-ladder
documents. This grounds the scoring model in scripts/score.mjs; the UI cites the same sources.

## A. Consensus criteria (and the GitHub-computable proxy we use)

1. Shipped delivery (quant). Every framework leads with delivered outcomes: DORA's
   deployment frequency and lead time, DX Core 4's "speed" diff throughput. PostHog deploys
   master continuously, so merges to master are production ships.
   Proxy: PRs merged to master, extra credit for substantial (≥50 line) changes.

2. Review influence / force multiplication (mixed). Google's ICSE 2018 study frames review
   as knowledge transfer and group problem solving; staff-level ladders (Dropbox IC5) define
   seniority as multiplying other engineers. The literature calls reviewing widely the
   clearest multiplier signal visible in repo data.
   Proxy: reviews on others' merged PRs + distinct authors reviewed.

3. Unblocking speed (quant). Google's review norms: initial feedback in under an hour for
   small changes, overall median under 4 hours; PR-latency research (arXiv 2108.09946) treats
   waiting-for-review as a primary flow drag.
   Proxy: median hours from PR open to the person's review (10+ reviews required).

4. Breadth (qual, proxied). Staff ladders reward cross-system scope and "wider implications";
   SPACE warns single-dimension views miss it.
   Proxy: distinct conventional-commit scopes in merged PRs (91% coverage in this repo).

5. User-facing impact (mixed). DX Core 4's "impact" dimension and the entire anti-McKinsey
   argument: activity is not outcome; what matters is what users feel.
   Proxy: issues auto-closed by PRs + feat/fix/perf PRs shipped. (Note: only 1.7% of PostHog
   PRs link issues, so issue-closing is a bonus, not the base.)

6. Collaboration gravity (qual, proxied). SPACE's communication & collaboration dimension:
   work that others engage with deeply is work that matters to the team.
   Proxy: reviews + discussion comments attracted by one's own PRs.

## B. Anti-criteria — what the consensus explicitly rejects

- Raw lines of code: rewards churn, penalizes deletion; universally rejected (SPACE,
  Beck/Orosz). We use LOC only as a substance floor, never as a score input.
- Raw commit/PR counts alone: gameable via salami-slicing; must be blended with review,
  breadth, and outcome signals (the whole point of SPACE/Core 4 being multidimensional).
- Any single metric: the SPACE paper's core claim; hence six weighted percentiles.
- Individual-only views of effort (McKinsey critique): we mitigate by measuring contributions
  to others (reviews given, unblocking speed) alongside personal output.

## C. Scoring model (implemented in scripts/score.mjs)

score = Σ weight_c × percentile_c, percentile within active contributors (≥3 PRs or ≥10 reviews).
Weights: delivery .25, review .20, user impact .20, breadth .15, unblocking .10, collaboration .10.
Rationale: outcomes first (delivery + user impact = .45), multiplier effects close behind
(review + unblocking = .30), scope and pull rounding it out (.25). Percentiles cap outliers
(the window contains a 1.5M-line PR) and make criteria comparable, per SPACE's warning about
mixing raw scales.

## D. Citations (rendered in the UI)

- The SPACE of Developer Productivity — Forsgren et al., ACM Queue 2021.
  https://queue.acm.org/detail.cfm?id=3454124 — productivity is multidimensional; never one metric.
- DORA's Four Keys — https://dora.dev/guides/dora-metrics-four-keys/ — deployment frequency
  and lead time as delivery outcomes.
- Measuring developer productivity with the DX Core 4 — Noda/Tacho.
  https://getdx.com/research/measuring-developer-productivity-with-the-dx-core-4/ — speed,
  effectiveness, quality, impact; unifies DORA/SPACE/DevEx.
- Measuring developer productivity? A response to McKinsey — Beck & Orosz, 2023.
  https://newsletter.pragmaticengineer.com/p/measuring-developer-productivity — individual
  output metrics are dangerous and gameable.
- Modern Code Review: A Case Study at Google — Sadowski et al., ICSE 2018.
  https://research.google/pubs/modern-code-review-a-case-study-at-google/ — review as
  knowledge transfer; fast turnaround as a norm.
- Pull Request Latency Explained — arXiv:2108.09946 — review wait time as a flow bottleneck.
- Dropbox Engineering Career Framework — https://dropbox.github.io/dbx-career-framework/ —
  what companies reward at staff level: force multiplication, breadth, mentorship.
