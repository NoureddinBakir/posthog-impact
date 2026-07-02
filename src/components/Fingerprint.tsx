import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CRITERION_COLOR, CRITERION_CONTENT, ord } from '@/content'
import type { Criterion, Engineer } from '@/types'

interface Props {
  engineer: Engineer
  criteria: Criterion[]
  height?: number
}

// The signature element: one segmented bar per engineer. Segment width is that
// criterion's contribution to the total score, so the bar IS the explanation of
// the ranking. Hover or focus a segment for the definition and this engineer's evidence.
export function Fingerprint({ engineer, criteria, height = 28 }: Props) {
  const contributions = criteria.map(c => ({
    criterion: c,
    value: c.weight * (engineer.breakdown[c.key] ?? 0),
  }))
  const total = contributions.reduce((a, b) => a + b.value, 0)

  return (
    <div
      className="flex w-full overflow-hidden rounded-[3px]"
      style={{ height }}
      role="img"
      aria-label={`Score composition for ${engineer.login}: ${contributions
        .map(c => `${c.criterion.name} ${Math.round((c.value / total) * 100)}%`)
        .join(', ')}`}
    >
      {contributions.map(({ criterion, value }) => (
        <Tooltip key={criterion.key}>
          <TooltipTrigger asChild>
            <button
              className="h-full min-w-[3px] cursor-help border-r border-paper last:border-r-0 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
              style={{
                width: `${Math.max((value / total) * 100, 1.5)}%`,
                background: CRITERION_COLOR[criterion.key],
              }}
              aria-label={criterion.name}
            />
          </TooltipTrigger>
          <TooltipContent className="max-w-72 border border-rule bg-ink font-body text-paper">
            <p className="font-data text-scale-0">
              {criterion.name} · {ord(engineer.breakdown[criterion.key] ?? 0)} pct ·{' '}
              {Math.round((value / total) * 100)}% of score
            </p>
            <p className="mt-1">{CRITERION_CONTENT[criterion.key].evidence(engineer)}</p>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}

export function FingerprintLegend({ criteria }: { criteria: Criterion[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1">
      {criteria.map(c => (
        <span key={c.key} className="flex items-center gap-1.5 font-data text-scale-0 text-ink-soft">
          <span className="inline-block size-2.5 rounded-[1px]" style={{ background: CRITERION_COLOR[c.key] }} />
          {c.name} ×{c.weight}
        </span>
      ))}
    </div>
  )
}
