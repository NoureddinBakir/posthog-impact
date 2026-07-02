export type CriterionKey =
  | 'delivery'
  | 'review'
  | 'velocity'
  | 'breadth'
  | 'user_impact'
  | 'collaboration'

export interface Criterion {
  key: CriterionKey
  name: string
  weight: number
}

export interface Engineer {
  login: string
  rank: number
  score: number
  breakdown: Record<CriterionKey, number>
  prsMerged: number
  prsToMaster: number
  additions: number
  deletions: number
  medianPRSize: number
  substantialPRs: number
  featPRs: number
  fixPRs: number
  scopeCount: number
  topScopes: [string, number][]
  issuesClosedViaPR: number
  issuesAssignedClosed: number
  reviewsGiven: number
  approvalsGiven: number
  changesRequestedGiven: number
  authorsReviewed: number
  medianReviewLatencyH: number
  reviewsReceived: number
  discussionOnOwnPRs: number
}

export interface Leaderboard {
  generatedAt: string
  window: { since: string; until: string; days: number }
  repo: string
  totals: {
    mergedPRs: number
    humanMergedPRs: number
    engineers: number
    issuesTouched: number
    deployments: number
    deploysByEnv: Record<string, number>
  }
  criteria: Criterion[]
  engineers: Engineer[]
}
