import { useState } from 'react'
import { Fingerprint } from '@/components/Fingerprint'
import { CRITERION_COLOR, CRITERION_CONTENT, ord } from '@/content'
import type { Criterion, Engineer } from '@/types'

interface Props {
  engineers: Engineer[]
  criteria: Criterion[]
}

export function TopFive({ engineers, criteria }: Props) {
  return (
    <section aria-label="Top five engineers">
      {engineers.map(e => (
        <DossierRow key={e.login} engineer={e} criteria={criteria} />
      ))}
    </section>
  )
}

function DossierRow({ engineer: e, criteria }: { engineer: Engineer; criteria: Criterion[] }) {
  const [open, setOpen] = useState(e.rank === 1)
  const ranked = [...criteria].sort(
    (a, b) => b.weight * (e.breakdown[b.key] ?? 0) - a.weight * (e.breakdown[a.key] ?? 0),
  )

  return (
    <article className="border-t border-rule py-6 first:border-t-2 first:border-ink md:py-8">
      <div className="grid grid-cols-[auto_1fr] gap-x-5 md:grid-cols-[7rem_1fr_16rem] md:gap-x-8">
        <div className="row-span-2 select-none font-display text-scale-6 font-extrabold leading-none md:text-[5rem]">
          <span className={e.rank === 1 ? 'bg-highlight px-2' : ''}>{e.rank}</span>
        </div>

        <div>
          <h3 className="font-display text-scale-4 font-semibold leading-tight">
            <a
              href={`https://github.com/${e.login}`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-interactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
            >
              {e.login}
            </a>
          </h3>
          <p className="mt-1 max-w-xl text-scale-1 text-ink-soft">
            {headline(e)} Most active in {e.topScopes.slice(0, 3).map(([s]) => s).join(', ')}.
          </p>
        </div>

        <div className="col-start-2 mt-4 md:col-start-auto md:mt-1 md:text-right">
          <p className="font-data text-scale-3 font-medium">
            {e.score.toFixed(1)}
            <span className="text-scale-0 text-ink-soft"> /100</span>
          </p>
          <p className="font-data text-scale-0 text-ink-soft">
            {e.prsToMaster} shipped · {e.reviewsGiven} reviews · {e.issuesClosedViaPR} issues closed
          </p>
        </div>
      </div>

      <div className="mt-5 md:ml-[9rem] lg:ml-[9rem]">
        <Fingerprint engineer={e} criteria={criteria} />
        <button
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          className="mt-3 font-data text-scale-0 text-interactive underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
        >
          {open ? 'Hide the evidence' : 'Why this ranking'}
        </button>

        {open && (
          <dl className="mt-4 grid gap-x-10 gap-y-4 md:grid-cols-2">
            {ranked.map(c => (
              <div key={c.key} className="grid grid-cols-[auto_1fr] gap-x-3">
                <span
                  className="mt-1.5 inline-block size-2.5 rounded-[1px]"
                  style={{ background: CRITERION_COLOR[c.key] }}
                  aria-hidden
                />
                <div>
                  <dt className="font-body font-semibold">
                    {c.name}
                    <span className="ml-2 font-data text-scale-0 font-normal text-ink-soft">
                      {ord(e.breakdown[c.key] ?? 0)} percentile, weight ×{c.weight}
                    </span>
                  </dt>
                  <dd className="mt-0.5 text-scale-0 leading-relaxed text-ink-soft">
                    {CRITERION_CONTENT[c.key].evidence(e)}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </div>
    </article>
  )
}

// One plain sentence naming the engineer's strongest dimension.
function headline(e: Engineer): string {
  const entries = Object.entries(e.breakdown) as [keyof typeof CRITERION_CONTENT, number][]
  const strongest = entries.sort((a, b) => b[1] - a[1])[0][0]
  const map: Record<string, string> = {
    delivery: `Shipped ${e.prsToMaster} changes to production in 90 days, ${e.substantialPRs} of them substantial.`,
    review: `Reviewed ${e.reviewsGiven} PRs from ${e.authorsReviewed} different engineers, more than almost anyone else.`,
    velocity: `Turns reviews around in a median of ${e.medianReviewLatencyH} hours, keeping others unblocked.`,
    breadth: `Landed work across ${e.scopeCount} distinct areas of the codebase.`,
    user_impact: `Closed ${e.issuesClosedViaPR} tracked issues and shipped ${e.featPRs + e.fixPRs} features and fixes.`,
    collaboration: `Work drew ${e.reviewsReceived} reviews and ${e.discussionOnOwnPRs} comments of discussion.`,
  }
  return map[strongest]
}
