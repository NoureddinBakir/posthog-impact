// Aggregates data/*.json into per-engineer stats and an impact score,
// writing src/data/leaderboard.json for the UI.
// Weights are defined in CRITERIA below; methodology sources in the UI cite the same names.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const prs = JSON.parse(readFileSync(join(ROOT, 'data/prs.json')))
const issues = JSON.parse(readFileSync(join(ROOT, 'data/issues.json')))
const deployments = JSON.parse(readFileSync(join(ROOT, 'data/deployments.json')))

const BOT_RE = /\[bot\]$|^dependabot|^renovate|^posthog-bot$|^github-actions/i
// Machine accounts that review PRs but present as User/Organization rather than Bot
// (verified against the live data: greptile-apps alone posted 5,623 reviews in the window).
const MACHINE_ACCOUNTS = new Set([
  'greptile-apps',
  'stamphog',
  'graphite-app',
  'veria-ai',
  'copilot-pull-request-reviewer',
  'chatgpt-codex-connector',
  'hex-security-app',
  'mendral-app',
  'inkeep',
  'posthog',
  'sentry-io',
  'coderabbitai',
  'cursor-com',
])
const isBot = a => !a || a.__typename === 'Bot' || BOT_RE.test(a.login) || MACHINE_ACCOUNTS.has(a.login)

// ---------- per-engineer aggregation ----------
const eng = new Map()
const get = login => {
  if (!eng.has(login))
    eng.set(login, {
      login,
      prsMerged: 0,
      prsToMaster: 0,
      additions: 0,
      deletions: 0,
      changedFiles: 0,
      prSizes: [],
      scopes: new Map(), // conventional-commit scope -> count
      types: new Map(), // feat/fix/perf/refactor... -> count
      featPRs: 0,
      fixPRs: 0,
      issuesClosedViaPR: 0,
      reviewsGiven: 0,
      approvalsGiven: 0,
      changesRequestedGiven: 0,
      reviewedAuthors: new Set(),
      reviewLatencies: [], // hours from PR creation to this person's review
      reviewsReceived: 0,
      discussionOnOwnPRs: 0,
    })
  return eng.get(login)
}

const TITLE_RE = /^(\w+)(?:\(([^)]+)\))?\s*[:!]/

for (const pr of prs) {
  const author = isBot(pr.author) ? null : pr.author.login
  if (author) {
    const e = get(author)
    e.prsMerged++
    if (pr.baseRefName === 'master') e.prsToMaster++
    e.additions += pr.additions
    e.deletions += pr.deletions
    e.changedFiles += pr.changedFiles
    e.prSizes.push(pr.additions + pr.deletions)
    const m = pr.title.match(TITLE_RE)
    if (m) {
      const type = m[1].toLowerCase()
      e.types.set(type, (e.types.get(type) || 0) + 1)
      if (type === 'feat') e.featPRs++
      if (type === 'fix' || type === 'perf') e.fixPRs++
      if (m[2])
        for (const s of m[2].split(/[,/]/)) {
          const scope = s.trim().toLowerCase()
          if (scope) e.scopes.set(scope, (e.scopes.get(scope) || 0) + 1)
        }
    }
    e.issuesClosedViaPR += pr.closingIssuesReferences?.nodes?.length || 0
    e.reviewsReceived += pr.reviews?.totalCount || 0
    e.discussionOnOwnPRs += pr.comments?.totalCount || 0
  }
  // review influence counts only reviews on human-authored PRs, matching the
  // criterion definition; rubber-stamping bot PRs is not force multiplication
  if (isBot(pr.author)) continue
  for (const r of pr.reviews?.nodes || []) {
    if (!r.author || isBot(r.author)) continue
    if (r.author.login === pr.author.login) continue
    const e = get(r.author.login)
    e.reviewsGiven++
    if (r.state === 'APPROVED') e.approvalsGiven++
    if (r.state === 'CHANGES_REQUESTED') e.changesRequestedGiven++
    e.reviewedAuthors.add(pr.author.login)
    if (r.submittedAt && pr.createdAt) {
      const h = (new Date(r.submittedAt) - new Date(pr.createdAt)) / 36e5
      if (h >= 0 && h < 24 * 30) e.reviewLatencies.push(h)
    }
  }
}

// issues closed where the engineer was assigned (fix ownership beyond PR links)
for (const is of issues) {
  if (!is.closedAt) continue
  for (const a of is.assignees?.nodes || []) {
    if (eng.has(a.login)) get(a.login).issuesAssignedClosed = (get(a.login).issuesAssignedClosed || 0) + 1
  }
}

const median = arr => {
  if (!arr.length) return 0
  const s = [...arr].sort((x, y) => x - y)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

// ---------- derived metrics ----------
const rows = [...eng.values()].map(e => ({
  login: e.login,
  prsMerged: e.prsMerged,
  prsToMaster: e.prsToMaster,
  additions: e.additions,
  deletions: e.deletions,
  medianPRSize: Math.round(median(e.prSizes)),
  substantialPRs: e.prSizes.filter(s => s >= 50).length,
  featPRs: e.featPRs,
  fixPRs: e.fixPRs,
  scopeCount: e.scopes.size,
  topScopes: [...e.scopes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
  issuesClosedViaPR: e.issuesClosedViaPR,
  issuesAssignedClosed: e.issuesAssignedClosed || 0,
  reviewsGiven: e.reviewsGiven,
  approvalsGiven: e.approvalsGiven,
  changesRequestedGiven: e.changesRequestedGiven,
  authorsReviewed: e.reviewedAuthors.size,
  medianReviewLatencyH: Math.round(median(e.reviewLatencies) * 10) / 10,
  reviewsReceived: e.reviewsReceived,
  discussionOnOwnPRs: e.discussionOnOwnPRs,
}))

// ---------- scoring ----------
// Each criterion: research-backed name, weight, and a raw-value extractor.
// Raw values are converted to a 0-100 percentile within the active contributor pool,
// so no single runaway metric (e.g. LOC) dominates — per the anti-criteria consensus.
// Weights are set from the research synthesis (see METHODOLOGY in the UI).
export const CRITERIA = [
  { key: 'delivery', name: 'Shipped delivery', weight: 0.25, raw: r => r.prsToMaster + 0.5 * r.substantialPRs },
  { key: 'review', name: 'Review influence', weight: 0.2, raw: r => r.reviewsGiven + 2 * r.authorsReviewed },
  { key: 'velocity', name: 'Unblocking speed', weight: 0.1, raw: r => (r.reviewsGiven >= 10 ? -r.medianReviewLatencyH : -1e9) },
  { key: 'breadth', name: 'Codebase breadth', weight: 0.15, raw: r => r.scopeCount },
  { key: 'user_impact', name: 'User-facing impact', weight: 0.2, raw: r => r.issuesClosedViaPR + r.fixPRs * 0.3 + r.featPRs * 0.3 },
  { key: 'collaboration', name: 'Collaboration gravity', weight: 0.1, raw: r => r.discussionOnOwnPRs + r.reviewsReceived },
]

// pool: engineers with a minimum footprint, so percentiles aren't distorted by drive-bys
const pool = rows.filter(r => r.prsMerged >= 3 || r.reviewsGiven >= 10)

function percentileMap(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return v => {
    let lo = 0, hi = sorted.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (sorted[mid] <= v) lo = mid + 1
      else hi = mid
    }
    return (lo / sorted.length) * 100
  }
}

for (const c of CRITERIA) {
  const pm = percentileMap(pool.map(c.raw))
  for (const r of pool) (r.breakdown ??= {})[c.key] = Math.min(Math.round(pm(c.raw(r)) * 10) / 10, 99)
}
for (const r of pool) {
  r.score = Math.round(CRITERIA.reduce((acc, c) => acc + c.weight * r.breakdown[c.key], 0) * 10) / 10
}
pool.sort((a, b) => b.score - a.score)
pool.forEach((r, i) => (r.rank = i + 1))

// ---------- repo-level context ----------
const deploysByEnv = {}
for (const d of deployments) deploysByEnv[d.env] = (deploysByEnv[d.env] || 0) + 1
const humanPRs = prs.filter(p => !isBot(p.author))

const out = {
  generatedAt: new Date().toISOString(),
  window: { since: '2026-04-02', until: '2026-07-01', days: 90 },
  repo: 'PostHog/posthog',
  totals: {
    mergedPRs: prs.length,
    humanMergedPRs: humanPRs.length,
    engineers: pool.length,
    issuesTouched: issues.length,
    deployments: deployments.length,
    deploysByEnv,
  },
  criteria: CRITERIA.map(({ key, name, weight }) => ({ key, name, weight })),
  engineers: pool,
}

mkdirSync(join(ROOT, 'src/data'), { recursive: true })
writeFileSync(join(ROOT, 'src/data/leaderboard.json'), JSON.stringify(out, null, 1))
console.log(`scored ${pool.length} engineers; top 5:`)
for (const r of pool.slice(0, 5))
  console.log(
    `#${r.rank} ${r.login} score=${r.score} prs=${r.prsMerged} reviews=${r.reviewsGiven} scopes=${r.scopeCount} issuesClosed=${r.issuesClosedViaPR}`,
  )
