import { CITATIONS, CRITERION_COLOR, CRITERION_CONTENT } from '@/content'
import type { Criterion, Leaderboard } from '@/types'

export function Methodology({ data }: { data: Leaderboard }) {
  return (
    <section aria-labelledby="methodology-title" className="border-t-2 border-ink pt-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div>
          <h2 id="methodology-title" className="font-display text-scale-4 font-semibold">
            How the score works
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed">
            Each engineer gets a percentile rank, 0 to 100, against every other active
            contributor on six criteria, then the percentiles are combined with the weights
            below. Percentiles stop any single metric from dominating: writing 500,000 lines
            scores the same as writing the 99th-percentile amount. The criteria and weights
            come from published research and engineering-ladder documents, not our taste.
          </p>

          <dl className="mt-8 space-y-6">
            {data.criteria.map((c: Criterion) => (
              <div key={c.key} className="grid grid-cols-[auto_1fr] gap-x-3">
                <span
                  className="mt-2 inline-block size-2.5 rounded-[1px]"
                  style={{ background: CRITERION_COLOR[c.key] }}
                  aria-hidden
                />
                <div>
                  <dt className="font-semibold">
                    {c.name}
                    <span className="ml-2 font-data text-scale-0 font-normal text-ink-soft">
                      weight ×{c.weight}
                    </span>
                  </dt>
                  <dd className="mt-1 max-w-2xl text-scale-0 leading-relaxed text-ink-soft">
                    {CRITERION_CONTENT[c.key].definition}{' '}
                    <span className="text-ink">Measured as: {CRITERION_CONTENT[c.key].computed}</span>
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          <h3 className="mt-10 font-display text-scale-2 font-semibold">
            What we deliberately do not count
          </h3>
          <p className="mt-2 max-w-2xl text-scale-0 leading-relaxed text-ink-soft">
            Raw lines of code and raw commit counts, which the research consistently rejects as
            impact measures; both reward churn and penalize the senior habit of deleting code.
            Line counts appear here only as evidence of substance (a 50-line floor), never as a
            score input. Bot accounts are excluded, and engineers need at least 3 merged PRs or
            10 reviews in the window to be ranked.
          </p>
        </div>

        <aside>
          <h3 className="font-display text-scale-2 font-semibold">Sources</h3>
          <ul className="mt-3 space-y-3">
            {CITATIONS.map(c => (
              <li key={c.url} className="text-scale-0 leading-relaxed">
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-interactive underline-offset-4 hover:underline"
                >
                  {c.title}
                </a>
                <span className="text-ink-soft"> {c.takeaway}</span>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 font-display text-scale-2 font-semibold">The data</h3>
          <p className="mt-2 font-data text-scale-0 leading-relaxed text-ink-soft">
            {data.repo}, {data.window.since} to {data.window.until}.{' '}
            {data.totals.mergedPRs.toLocaleString()} merged PRs (
            {data.totals.humanMergedPRs.toLocaleString()} human),{' '}
            {data.totals.issuesTouched.toLocaleString()} issues,{' '}
            {data.totals.deployments.toLocaleString()} production deployments across{' '}
            {Object.keys(data.totals.deploysByEnv).join(', ')}. Pulled from the GitHub GraphQL
            and REST APIs.
          </p>
        </aside>
      </div>
    </section>
  )
}
