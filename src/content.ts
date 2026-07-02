import type { CriterionKey, Engineer } from './types'

export function ord(n: number): string {
  const r = Math.round(n)
  const suffix =
    r % 100 >= 11 && r % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[r % 10] ?? 'th'
  return `${r}${suffix}`
}

// One fill per criterion, all derived from PostHog's three brand hues + ink.
// Color never carries meaning alone; every segment is labeled on interaction.
export const CRITERION_COLOR: Record<CriterionKey, string> = {
  delivery: '#f54e00',
  user_impact: '#b23c00',
  review: '#1d4aff',
  velocity: '#8ea8ff',
  breadth: '#f9bd2b',
  collaboration: '#181818',
}

export interface CriterionContent {
  short: string
  definition: string
  computed: string
  evidence: (e: Engineer) => string
}

export const CRITERION_CONTENT: Record<CriterionKey, CriterionContent> = {
  delivery: {
    short: 'Ships to production',
    definition:
      'Sustained delivery of meaningful changes to the deployed branch. PostHog deploys master continuously, so a merge to master is a production ship.',
    computed: 'PRs merged to master, with extra credit for substantial changes (≥50 lines).',
    evidence: e =>
      `${e.prsToMaster} PRs merged to master (${e.substantialPRs} substantial), median size ${e.medianPRSize} lines.`,
  },
  review: {
    short: 'Multiplies others',
    definition:
      'Code review is the clearest force-multiplier signal in the literature: reviewing widely spreads context and raises the quality bar for other people’s work.',
    computed: 'Reviews submitted on other people’s merged PRs, plus distinct authors reviewed.',
    evidence: e =>
      `${e.reviewsGiven} reviews across ${e.authorsReviewed} different engineers (${e.approvalsGiven} approvals, ${e.changesRequestedGiven} change requests).`,
  },
  velocity: {
    short: 'Unblocks fast',
    definition:
      'Waiting on review is a top developer-experience drag. Engineers who review quickly keep everyone else moving.',
    computed: 'Median hours from PR creation to their review, for engineers with 10+ reviews. Lower is better.',
    evidence: e =>
      e.reviewsGiven >= 10
        ? `Median ${e.medianReviewLatencyH}h from PR open to their review.`
        : 'Not enough reviews in the window to measure.',
  },
  breadth: {
    short: 'Ranges widely',
    definition:
      'Impact concentrated in one corner is fragile; engineers trusted across many areas carry more of the system in their heads.',
    computed: 'Distinct conventional-commit scopes (feat(flags):, fix(error-tracking): …) in their merged PRs.',
    evidence: e =>
      `${e.scopeCount} distinct areas; most active: ${e.topScopes
        .slice(0, 3)
        .map(([s, n]) => `${s} (${n})`)
        .join(', ')}.`,
  },
  user_impact: {
    short: 'Moves the product',
    definition:
      'Closing real issues and shipping features or fixes is the part of impact users actually feel, as opposed to activity for its own sake.',
    computed: 'Issues auto-closed by their merged PRs, plus feat/fix/perf PRs shipped.',
    evidence: e =>
      `${e.issuesClosedViaPR} issues closed by their PRs, ${e.featPRs} features and ${e.fixPRs} fixes shipped.`,
  },
  collaboration: {
    short: 'Draws collaboration',
    definition:
      'Work that others engage with, discuss, and review deeply tends to be work that matters to the team, a proxy for influence beyond the diff.',
    computed: 'Review and comment activity that their own merged PRs attracted.',
    evidence: e =>
      `${e.reviewsReceived} reviews and ${e.discussionOnOwnPRs} discussion comments on their PRs.`,
  },
}

export interface Citation {
  title: string
  url: string
  takeaway: string
}

// From RESEARCH.md; rendered in Methodology.
export const CITATIONS: Citation[] = [
  {
    title: 'The SPACE of Developer Productivity',
    url: 'https://queue.acm.org/detail.cfm?id=3454124',
    takeaway: 'Forsgren et al.: productivity is multidimensional, never one metric.',
  },
  {
    title: "DORA's Four Keys",
    url: 'https://dora.dev/guides/dora-metrics-four-keys/',
    takeaway: 'Deployment frequency and lead time as the core delivery outcomes.',
  },
  {
    title: 'The DX Core 4',
    url: 'https://getdx.com/research/measuring-developer-productivity-with-the-dx-core-4/',
    takeaway: 'Speed, effectiveness, quality, impact; unifies DORA, SPACE and DevEx.',
  },
  {
    title: 'A response to McKinsey',
    url: 'https://newsletter.pragmaticengineer.com/p/measuring-developer-productivity',
    takeaway: 'Beck and Orosz on why individual output metrics are dangerous and gameable.',
  },
  {
    title: 'Modern Code Review: A Case Study at Google',
    url: 'https://research.google/pubs/modern-code-review-a-case-study-at-google/',
    takeaway: 'Review is knowledge transfer; fast turnaround is the norm that keeps teams moving.',
  },
  {
    title: 'Pull Request Latency Explained',
    url: 'https://arxiv.org/abs/2108.09946',
    takeaway: 'Waiting on review is a primary flow bottleneck in PR-based development.',
  },
  {
    title: 'Dropbox Engineering Career Framework',
    url: 'https://dropbox.github.io/dbx-career-framework/',
    takeaway: 'What ladders reward at staff level: force multiplication, breadth, mentorship.',
  },
]
