import { COUNTRY_NAMES } from '@ncb/core'
import type { Dimension, Profile } from '@ncb/core'
import { dimensionLabel } from '@/lib/labels'

/**
 * A country's nine capabilities against its income peers, as one diverging
 * chart. The peers' median is one line through every row; a bar runs from it
 * to the gap, filled when the country is above and open when it is below, the
 * same marks the waterfall and the card glyph use. The shaded middle is the
 * gap floor: a bar inside it is level with the peers. Rows run from the widest
 * lead to the widest gap, and a capability with no usable evidence sits last
 * and draws nothing, never a zero. The capabilities the post explains are in
 * full ink and the rest recede. Every number comes from the post. See D201.
 */

const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`

/** Label column and gap, so the overlay lines up with the track column. */
const ROW = 'grid grid-cols-[8rem_1fr] gap-x-4 sm:grid-cols-[10rem_1fr]'
const TRACK_LEFT = 'left-[9rem] sm:left-[11rem]'

export function ProfileChart({ profile, cases = [] }: { profile: Profile; cases?: Dimension[] }) {
  const widest = Math.max(profile.gapFloor, ...profile.rows.map((r) => Math.abs(r.gap ?? 0)))
  /* Room past the widest bar for its label, rounded to a clean step. */
  const span = Math.ceil((widest * 1.3) / 10) * 10
  const at = (gap: number): number => 50 + (gap / span) * 50
  const rows = [...profile.rows].sort((a, b) => {
    if (a.gap === null) return b.gap === null ? 0 : 1
    if (b.gap === null) return -1
    return b.gap - a.gap
  })
  return (
    <figure className="max-w-4xl">
      <p className="mb-4 text-xs font-medium">
        Where {COUNTRY_NAMES[profile.iso3] ?? profile.iso3} is ahead of countries with similar income, and where it is behind
      </p>
      <div className={`${ROW} mb-2 text-xs text-[var(--muted)]`}>
        <span />
        <span className="relative h-4">
          <span className="absolute left-0">Behind its peers</span>
          <span className="absolute left-1/2 -translate-x-1/2">Peers&apos; median</span>
          <span className="absolute right-0">Ahead of its peers</span>
        </span>
      </div>
      <div className="relative">
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 ${TRACK_LEFT}`}>
          <span
            className="absolute inset-y-0 bg-[var(--surface-sunken)]"
            style={{ left: `${at(-profile.gapFloor)}%`, width: `${at(profile.gapFloor) - at(-profile.gapFloor)}%` }}
          />
          <span className="absolute inset-y-0 left-1/2 w-px bg-[var(--foreground)] opacity-40" />
        </div>
        <ul className="relative" aria-label="Every capability against the income peers' median">
          {rows.map((r) => {
            const strong = cases.includes(r.dimension)
            const tone = strong ? '' : 'opacity-45'
            if (r.gap === null) {
              return (
                <li key={r.dimension} className={`${ROW} items-center py-2 text-xs`}>
                  <span className="font-medium text-[var(--muted)]">{dimensionLabel(r.dimension)}</span>
                  <span className="relative h-5">
                    <span className="absolute left-1/2 top-1/2 ml-3 -translate-y-1/2 text-[var(--muted)]">
                      no usable evidence
                    </span>
                  </span>
                </li>
              )
            }
            const end = at(r.gap)
            const left = Math.min(50, end)
            const width = Math.max(Math.abs(end - 50), 0.6)
            const above = r.gap >= 0
            return (
              <li key={r.dimension} className={`${ROW} items-center py-2 text-xs`}>
                <span className={strong ? 'font-semibold' : 'font-medium'}>{dimensionLabel(r.dimension)}</span>
                <span className={`relative h-5 ${tone}`}>
                  <span
                    className={`absolute inset-y-0 rounded-sm ${
                      above ? 'bg-[var(--foreground)]' : 'border-2 border-[var(--foreground)] bg-[var(--background)]'
                    }`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap tabular-nums ${strong ? 'font-semibold' : 'font-medium'}`}
                    style={above ? { left: `calc(${end}% + 0.5rem)` } : { right: `calc(${100 - end}% + 0.5rem)` }}
                  >
                    {signed(r.gap)}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
      <figcaption className="mt-3 text-xs text-[var(--muted)]">
        Points above or below the median of the countries nearest in income. Inside the shaded middle, within{' '}
        {profile.gapFloor} points, a capability is level with its peers. The capabilities in full ink are the ones
        below.
      </figcaption>
    </figure>
  )
}
