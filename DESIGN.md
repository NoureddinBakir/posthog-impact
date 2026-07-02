# Design plan — PostHog Impact Ledger

Written before any UI code. Checked against the generic default: a generic brief would get a
centered hero + stat cards + purple/Inter/bento. Everything below deviates on purpose.

## Concept (one sentence)
A newspaper sports-agate ledger: ranked full-width rows separated by hairline rules, an
asymmetric masthead, dense tabular data set in mono — not a SaaS dashboard.

## Colors (subject-derived: PostHog's real brand)
- ink #181818, ink-soft #4A4A45 (text)
- paper #FCFCFA, paper-dim #F3F3EE (ground; not cream, not slate)
- accent #F54E00 (PostHog orange; the single loud element)
- interactive #1D4AFF (PostHog blue; links/controls only)
- highlight #F9BD2B (PostHog yellow; rank-1 marker only)
- rule #DBDBD3 (hairlines)

## Type (two families, defined roles)
- Display: Bricolage Grotesque (masthead, rank numerals, engineer names)
- Body/data: IBM Plex Sans; IBM Plex Mono for numbers and table cells (tabular figures)
- Scale steps ≥1.25x

## Signature element (boldness spent here, once)
The impact fingerprint: per engineer, one segmented horizontal bar; each segment = one scoring
criterion, width = contribution to total score. Click/hover a segment -> criterion definition +
that engineer's evidence. It is the explanation, not decoration; every engineer's shape differs
because the data differs.

## Layout
- Masthead: asymmetric two-column (title block left, data-window facts + method one-liner right)
- Top 5: full-width dossier rows, big display-face rank numerals (a leaderboard is a genuinely
  ordered sequence, so numerals are earned), expandable evidence
- Below: sortable full-contributor table (shadcn table primitives, restyled by our tokens)
- Methodology: prose with citations, two-column where space allows
- Depth: one cue only (rules/dividers); no card grids, no glassmorphism, no one-side accent borders

## Explicit nevers for this project (inherited from anti-slop brief)
No Inter/Geist/Space Grotesk; no purple gradients or gradient text; no eyebrow labels or
decorative dots; no hero-metric block; no icon-card grids; no live badges; no corner-stuffing;
no cards-in-cards; max radius 6px on panels; motion = one orchestrated load sequence, transform/
opacity only, reduced-motion respected; copy plain, no buzzwords, ≤2 em-dashes page-wide.

## Quality floor
Responsive to mobile, visible keyboard focus, 4.5:1 contrast minimum, reduced motion respected.
