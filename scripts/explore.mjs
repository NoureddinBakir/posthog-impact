// Profiles data/*.json: what we pulled, what's in each record, distributions,
// and data-quality checks. Run after scripts/fetch.mjs completes.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const prs = JSON.parse(readFileSync(join(ROOT, 'data/prs.json')))
const issues = JSON.parse(readFileSync(join(ROOT, 'data/issues.json')))
const deployments = JSON.parse(readFileSync(join(ROOT, 'data/deployments.json')))

const BOT_RE = /\[bot\]$|^dependabot|^renovate|^posthog-bot$|^github-actions/i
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
const pct = (n, d) => ((100 * n) / d).toFixed(1) + '%'
const quantiles = arr => {
  const s = [...arr].sort((a, b) => a - b)
  const q = p => s[Math.floor(p * (s.length - 1))]
  return { p25: q(0.25), p50: q(0.5), p75: q(0.75), p95: q(0.95), max: s[s.length - 1] }
}

console.log('================ PULL REQUESTS ================')
console.log('total merged PRs:', prs.length)
console.log('fields per record:', Object.keys(prs[0]).join(', '))
const human = prs.filter(p => !isBot(p.author))
const bots = prs.length - human.length
console.log(`human: ${human.length} (${pct(human.length, prs.length)}), bot: ${bots}`)
const botNames = {}
for (const p of prs) if (isBot(p.author)) botNames[p.author?.login ?? 'null-author'] = (botNames[p.author?.login ?? 'null-author'] || 0) + 1
console.log('bot/null breakdown:', JSON.stringify(botNames))

const authors = {}
for (const p of human) authors[p.author.login] = (authors[p.author.login] || 0) + 1
const authorCounts = Object.entries(authors).sort((a, b) => b[1] - a[1])
console.log('distinct human authors:', authorCounts.length)
console.log('top 15 by merged PRs:', authorCounts.slice(0, 15).map(([a, n]) => `${a}:${n}`).join(' '))
console.log('authors with >=3 PRs:', authorCounts.filter(([, n]) => n >= 3).length)

console.log('\nPR size (adds+dels):', JSON.stringify(quantiles(human.map(p => p.additions + p.deletions))))
console.log('files changed:', JSON.stringify(quantiles(human.map(p => p.changedFiles))))
console.log('reviews per PR:', JSON.stringify(quantiles(human.map(p => p.reviews.totalCount))))
console.log('PRs with 0 reviews:', pct(human.filter(p => p.reviews.totalCount === 0).length, human.length))
console.log('PRs hitting the 30-review fetch cap:', human.filter(p => p.reviews.totalCount > 30).length)

const bases = {}
for (const p of human) bases[p.baseRefName] = (bases[p.baseRefName] || 0) + 1
console.log('base branches:', JSON.stringify(Object.fromEntries(Object.entries(bases).sort((a, b) => b[1] - a[1]).slice(0, 5))))

const TITLE_RE = /^(\w+)(?:\(([^)]+)\))?\s*[:!]/
const types = {}, scopes = {}
let convWithScope = 0, convTotal = 0
for (const p of human) {
  const m = p.title.match(TITLE_RE)
  if (!m) continue
  convTotal++
  types[m[1].toLowerCase()] = (types[m[1].toLowerCase()] || 0) + 1
  if (m[2]) { convWithScope++; for (const s of m[2].split(/[,/]/)) scopes[s.trim().toLowerCase()] = (scopes[s.trim().toLowerCase()] || 0) + 1 }
}
console.log(`\nconventional-commit titles: ${pct(convTotal, human.length)}; with scope: ${pct(convWithScope, human.length)}`)
console.log('top types:', JSON.stringify(Object.fromEntries(Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 8))))
console.log('distinct scopes:', Object.keys(scopes).length)
console.log('top 15 scopes:', Object.entries(scopes).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([s, n]) => `${s}:${n}`).join(' '))

const withClosing = human.filter(p => p.closingIssuesReferences.nodes.length > 0)
console.log(`\nPRs that auto-close issues: ${withClosing.length} (${pct(withClosing.length, human.length)})`)
const labelFreq = {}
for (const p of human) for (const l of p.labels.nodes) labelFreq[l.name] = (labelFreq[l.name] || 0) + 1
console.log('top 10 PR labels:', Object.entries(labelFreq).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([l, n]) => `${l}:${n}`).join(' '))

const reviewers = {}
for (const p of human)
  for (const r of p.reviews.nodes) {
    if (!r.author || isBot(r.author) || r.author.login === p.author.login) continue
    reviewers[r.author.login] = (reviewers[r.author.login] || 0) + 1
  }
console.log('\ndistinct human reviewers:', Object.keys(reviewers).length)
console.log('top 10 reviewers:', Object.entries(reviewers).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([a, n]) => `${a}:${n}`).join(' '))

console.log('\n================ ISSUES ================')
console.log('total issues touched (created or closed in window):', issues.length)
console.log('fields per record:', Object.keys(issues[0]).join(', '))
console.log('closed:', issues.filter(i => i.closedAt).length, '| open:', issues.filter(i => !i.closedAt).length)
console.log('with assignees:', pct(issues.filter(i => i.assignees.nodes.length > 0).length, issues.length))
const iLabels = {}
for (const i of issues) for (const l of i.labels.nodes) iLabels[l.name] = (iLabels[l.name] || 0) + 1
console.log('top 10 issue labels:', Object.entries(iLabels).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([l, n]) => `${l}:${n}`).join(' '))

console.log('\n================ DEPLOYMENTS ================')
console.log('total deployments in window:', deployments.length)
const envs = {}
for (const d of deployments) envs[d.env] = (envs[d.env] || 0) + 1
console.log('by environment:', JSON.stringify(envs))
const days = (new Date(deployments[0]?.created_at) - new Date(deployments[deployments.length - 1]?.created_at)) / 86400e3
console.log('deploys/day overall:', (deployments.length / days).toFixed(1), `(prod-us: ${(envs['prod-us'] / days).toFixed(1)}/day)`)

console.log('\n================ SAMPLE RECORDS ================')
console.log('PR sample:', JSON.stringify(human[0]).slice(0, 600))
console.log('\nissue sample:', JSON.stringify(issues[0]).slice(0, 400))
console.log('\ndeployment sample:', JSON.stringify(deployments[0]))
