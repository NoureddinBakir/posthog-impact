// Pulls 90 days of PostHog/posthog activity into data/*.json
// Usage: node scripts/fetch.mjs   (requires `gh` to be authenticated)
import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'data')
mkdirSync(DATA, { recursive: true })

const TOKEN = execSync('gh auth token').toString().trim()
const SINCE = '2026-04-02'
const UNTIL = '2026-07-01'

async function graphql(query, variables = {}) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    })
    if (res.ok) {
      const body = await res.json()
      if (!body.errors) return body.data
      // secondary rate limit errors come back as errors with 200
      console.error('graphql errors:', JSON.stringify(body.errors).slice(0, 300))
    } else {
      console.error(`graphql http ${res.status}`)
    }
    await new Promise(r => setTimeout(r, attempt * 5000))
  }
  throw new Error('graphql failed after retries')
}

async function rest(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Authorization: `bearer ${TOKEN}`, Accept: 'application/vnd.github+json' },
  })
  if (!res.ok) throw new Error(`rest ${path} -> ${res.status}`)
  return res.json()
}

// ---- merged PRs, sliced into 3-day windows to stay under the 1000-result search cap ----
const PR_QUERY = `
query($q: String!, $cursor: String) {
  search(query: $q, type: ISSUE, first: 100, after: $cursor) {
    issueCount
    pageInfo { hasNextPage endCursor }
    nodes {
      ... on PullRequest {
        number title createdAt mergedAt baseRefName
        additions deletions changedFiles
        author { login __typename }
        labels(first: 10) { nodes { name } }
        reviews(first: 30) { totalCount nodes { author { login __typename } state submittedAt } }
        comments { totalCount }
        closingIssuesReferences(first: 5) { nodes { number } }
      }
    }
  }
  rateLimit { remaining }
}`

function* windows(since, until, days) {
  let start = new Date(since + 'T00:00:00Z')
  const end = new Date(until + 'T00:00:00Z')
  while (start <= end) {
    const stop = new Date(Math.min(start.getTime() + (days - 1) * 86400e3, end.getTime()))
    yield [start.toISOString().slice(0, 10), stop.toISOString().slice(0, 10)]
    start = new Date(stop.getTime() + 86400e3)
  }
}

async function fetchPRs() {
  const prs = new Map()
  for (const [a, b] of windows(SINCE, UNTIL, 3)) {
    const q = `repo:PostHog/posthog is:pr is:merged merged:${a}..${b}`
    let cursor = null
    for (;;) {
      const data = await graphql(PR_QUERY, { q, cursor })
      const s = data.search
      if (s.issueCount > 950) console.warn(`WARNING window ${a}..${b} has ${s.issueCount} results (cap risk)`)
      for (const n of s.nodes) if (n && n.number) prs.set(n.number, n)
      if (!s.pageInfo.hasNextPage) break
      cursor = s.pageInfo.endCursor
    }
    console.log(`PRs ${a}..${b}: total so far ${prs.size}`)
  }
  writeFileSync(join(DATA, 'prs.json'), JSON.stringify([...prs.values()]))
  console.log(`wrote data/prs.json (${prs.size} PRs)`)
}

// ---- issues touched in the window (created or closed) ----
const ISSUE_QUERY = `
query($q: String!, $cursor: String) {
  search(query: $q, type: ISSUE, first: 100, after: $cursor) {
    issueCount
    pageInfo { hasNextPage endCursor }
    nodes {
      ... on Issue {
        number title state createdAt closedAt
        author { login __typename }
        assignees(first: 5) { nodes { login } }
        labels(first: 10) { nodes { name } }
        comments { totalCount }
      }
    }
  }
}`

async function fetchIssues() {
  const issues = new Map()
  for (const kind of [`created:${SINCE}..${UNTIL}`, `closed:${SINCE}..${UNTIL}`]) {
    const q = `repo:PostHog/posthog is:issue ${kind}`
    let cursor = null
    for (;;) {
      const data = await graphql(ISSUE_QUERY, { q, cursor })
      const s = data.search
      for (const n of s.nodes) if (n && n.number) issues.set(n.number, n)
      if (!s.pageInfo.hasNextPage) break
      cursor = s.pageInfo.endCursor
    }
  }
  writeFileSync(join(DATA, 'issues.json'), JSON.stringify([...issues.values()]))
  console.log(`wrote data/issues.json (${issues.size} issues)`)
}

// ---- deployments (continuous deploy: dev / prod-us / prod-eu), back to SINCE ----
async function fetchDeployments() {
  const out = []
  for (let page = 1; page <= 200; page++) {
    const batch = await rest(`/repos/PostHog/posthog/deployments?per_page=100&page=${page}`)
    if (!batch.length) break
    let done = false
    for (const d of batch) {
      if (d.created_at < SINCE) { done = true; break }
      out.push({ env: d.environment, sha: d.sha, created_at: d.created_at, task: d.task })
    }
    if (page % 10 === 0) console.log(`deployments: ${out.length} so far`)
    if (done) break
  }
  writeFileSync(join(DATA, 'deployments.json'), JSON.stringify(out))
  console.log(`wrote data/deployments.json (${out.length} deployments)`)
}

await fetchPRs()
await fetchIssues()
await fetchDeployments()
console.log('DONE')
