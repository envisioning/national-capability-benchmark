import { EN, indicatorName, unitName } from '@ncb/core'
import type { GapExplanation } from '@ncb/core'
import { conditionValue } from '@/components/views/ConditionList'

/**
 * What the gap is made of: one bar per row of the score, from a shared zero
 * line, as long as the points that row adds to the gap or takes from it.
 * Filled adds, open takes away, the marks the profile and the card glyph use.
 * Each row prints its value in its own unit, because "two procedures" is what
 * a reader remembers and a position on the 0 to 100 scale is not. The part
 * the rows do not account for (the peers' median score is not the mean of
 * their row medians) is named under the chart, never hidden. Supersedes the
 * walk D197 drew; see D201.
 */

const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`

/** A row's value as a reader says it: "89 of 100", "2", "7.7 % of GDP". */
export function rowValue(value: number, unit: string): string {
  const v = conditionValue(value)
  if (/0-100$/.test(unit)) return `${v} of 100`
  if (unit === 'count') return v
  return `${v} ${unitName(EN, unit)}`
}

export function gapRest(gap: GapExplanation): number {
  const rows = gap.drivers.reduce((s, d) => s + d.contribution, 0)
  return Math.round((gap.gap - rows) * 10) / 10
}

export function GapWaterfall({ gap }: { gap: GapExplanation; countryName?: string }) {
  const drivers = [...gap.drivers].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
  const widest = Math.max(...drivers.map((d) => Math.abs(d.contribution)), 0.1)
  const anyBelow = drivers.some((d) => d.contribution < 0)
  const anyAbove = drivers.some((d) => d.contribution > 0)
  /* One-sided gaps use the whole width; mixed ones split it at the zero line. */
  const zero = anyAbove && anyBelow ? 50 : anyBelow ? 100 : 0
  const room = anyAbove && anyBelow ? 50 : 100
  const rest = gapRest(gap)
  return (
    <figure className="max-w-4xl">
      <p className="mb-3 text-xs font-medium">What the {signed(gap.gap)} points are made of</p>
      <ul className="space-y-3">
        {drivers.map((d) => {
          const w = (Math.abs(d.contribution) / widest) * room * 0.85
          const up = d.contribution >= 0
          return (
            <li key={d.indicatorId} className="grid grid-cols-[1fr_3.5rem] items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,16rem)_1fr_3.5rem]">
              <span className="col-span-2 text-xs sm:col-span-1">
                <span className="block font-medium">{indicatorName(EN, d.indicatorId)}</span>
                {d.value === null ? null : (
                  <span className="block text-[var(--muted)]">
                    {rowValue(d.value, d.unit)}
                    {d.year ? `, ${d.year}` : ''}
                  </span>
                )}
              </span>
              <span className="relative block h-5" aria-hidden>
                <span className="absolute inset-y-0 w-px bg-[var(--foreground)] opacity-40" style={{ left: `${zero}%` }} />
                <span
                  className={`absolute inset-y-0 rounded-sm ${up ? 'bg-[var(--foreground)]' : 'border-2 border-[var(--foreground)] bg-[var(--background)]'}`}
                  style={up ? { left: `${zero}%`, width: `${Math.max(w, 0.6)}%` } : { right: `${100 - zero}%`, width: `${Math.max(w, 0.6)}%` }}
                />
              </span>
              <span className="text-right text-xs font-medium tabular-nums">{signed(d.contribution)}</span>
            </li>
          )
        })}
      </ul>
      <figcaption className="mt-3 text-xs text-[var(--muted)]">
        Points each row adds to the gap (filled) or takes from it (open).
        {Math.abs(rest) >= 0.1 ? ` The other ${signed(rest)} points come from how the peers' median is taken.` : ''}
      </figcaption>
    </figure>
  )
}
