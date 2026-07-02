import { TooltipProvider } from '@/components/ui/tooltip'
import { FingerprintLegend } from '@/components/Fingerprint'
import { FullTable } from '@/components/FullTable'
import { Methodology } from '@/components/Methodology'
import { TopFive } from '@/components/TopFive'
import raw from '@/data/leaderboard.json'
import type { Leaderboard } from '@/types'

const data = raw as unknown as Leaderboard

export default function App() {
  const top5 = data.engineers.slice(0, 5)

  return (
    <TooltipProvider delayDuration={100}>
      <div className="mx-auto max-w-6xl px-5 pb-24 md:px-10">
        <header className="grid gap-6 border-b-4 border-ink pb-6 pt-10 md:grid-cols-[1fr_18rem] md:items-end md:pt-16">
          <div>
            <h1 className="font-display text-scale-5 font-extrabold leading-[1.05] md:text-[4.5rem]">
              The Impact
              <br />
              Ledger<span className="text-accent">.</span>
            </h1>
            <p className="mt-4 max-w-xl text-scale-1 leading-relaxed text-ink-soft">
              Who actually moved{' '}
              <a
                href="https://github.com/PostHog/posthog"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-interactive underline-offset-4 hover:underline"
              >
                PostHog/posthog
              </a>{' '}
              in the last 90 days, scored against the criteria the industry itself publishes
              for engineering impact.
            </p>
          </div>
          <div className="font-data text-scale-0 leading-loose text-ink-soft md:text-right">
            <p>{data.window.since} → {data.window.until}</p>
            <p>{data.totals.humanMergedPRs.toLocaleString()} human PRs merged</p>
            <p>{data.totals.deployments.toLocaleString()} production deploys</p>
            <p>{data.totals.engineers} engineers ranked</p>
          </div>
        </header>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-scale-2 font-semibold">The five</h2>
          <FingerprintLegend criteria={data.criteria} />
        </div>

        <div className="mt-4">
          <TopFive engineers={top5} criteria={data.criteria} />
        </div>

        <section aria-labelledby="everyone-title" className="mt-20">
          <h2 id="everyone-title" className="font-display text-scale-2 font-semibold">
            Everyone on the board
          </h2>
          <p className="mb-5 mt-1 text-scale-0 text-ink-soft">
            All {data.totals.engineers} ranked contributors. Click a column to re-sort.
          </p>
          <FullTable engineers={data.engineers} criteria={data.criteria} />
        </section>

        <div className="mt-20">
          <Methodology data={data} />
        </div>

        <footer className="mt-16 border-t border-rule pt-4 font-data text-scale-0 text-ink-soft">
          <p>
            Generated {data.generatedAt.slice(0, 10)} from public GitHub data. Not affiliated
            with PostHog. Rankings measure repo activity, which is a proxy, not a verdict on
            anyone's worth.
          </p>
        </footer>
      </div>
    </TooltipProvider>
  )
}
