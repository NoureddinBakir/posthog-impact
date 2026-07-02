import { useMemo, useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Fingerprint } from '@/components/Fingerprint'
import type { Criterion, Engineer } from '@/types'

type SortKey = 'rank' | 'prsToMaster' | 'reviewsGiven' | 'scopeCount' | 'issuesClosedViaPR' | 'medianPRSize'

const COLUMNS: { key: SortKey; label: string; value: (e: Engineer) => number }[] = [
  { key: 'rank', label: 'Score', value: e => -e.rank },
  { key: 'prsToMaster', label: 'Shipped PRs', value: e => e.prsToMaster },
  { key: 'reviewsGiven', label: 'Reviews given', value: e => e.reviewsGiven },
  { key: 'scopeCount', label: 'Areas', value: e => e.scopeCount },
  { key: 'issuesClosedViaPR', label: 'Issues closed', value: e => e.issuesClosedViaPR },
  { key: 'medianPRSize', label: 'Median PR size', value: e => e.medianPRSize },
]

export function FullTable({ engineers, criteria }: { engineers: Engineer[]; criteria: Criterion[] }) {
  const [sort, setSort] = useState<SortKey>('rank')
  const [limit, setLimit] = useState(25)

  const sorted = useMemo(() => {
    const col = COLUMNS.find(c => c.key === sort)!
    return [...engineers].sort((a, b) => col.value(b) - col.value(a))
  }, [engineers, sort])

  return (
    <div>
      <Table className="font-data text-scale-0">
        <TableHeader>
          <TableRow className="border-ink hover:bg-transparent">
            <TableHead className="w-10 text-ink-soft">#</TableHead>
            <TableHead className="text-ink-soft">Engineer</TableHead>
            <TableHead className="w-56 max-lg:hidden text-ink-soft">Fingerprint</TableHead>
            {COLUMNS.map(c => (
              <TableHead key={c.key} className="text-right">
                <button
                  onClick={() => setSort(c.key)}
                  aria-pressed={sort === c.key}
                  className={`underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive ${
                    sort === c.key ? 'font-medium text-accent' : 'text-ink-soft'
                  }`}
                >
                  {c.label}
                </button>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.slice(0, limit).map(e => (
            <TableRow key={e.login} className="border-rule hover:bg-paper-dim">
              <TableCell className="text-ink-soft">{e.rank}</TableCell>
              <TableCell className="font-body font-medium">
                <a
                  href={`https://github.com/${e.login}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-interactive"
                >
                  {e.login}
                </a>
              </TableCell>
              <TableCell className="max-lg:hidden">
                <Fingerprint engineer={e} criteria={criteria} height={10} />
              </TableCell>
              <TableCell className="text-right font-medium">{e.score.toFixed(1)}</TableCell>
              <TableCell className="text-right">{e.prsToMaster}</TableCell>
              <TableCell className="text-right">{e.reviewsGiven}</TableCell>
              <TableCell className="text-right">{e.scopeCount}</TableCell>
              <TableCell className="text-right">{e.issuesClosedViaPR}</TableCell>
              <TableCell className="text-right">{e.medianPRSize}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {limit < engineers.length && (
        <button
          onClick={() => setLimit(l => l + 50)}
          className="mt-4 font-data text-scale-0 text-interactive underline-offset-4 hover:underline"
        >
          Show more of {engineers.length} ranked engineers
        </button>
      )}
    </div>
  )
}
