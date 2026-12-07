import type { Dimension, Profile } from '@ncb/core'
import { dimensionLabel } from '@/lib/labels'

/**
 * A country's nine capabilities against its income peers, as one chart: a
 * row per capability, the peers' median at the centre line, a bar out to the
 * gap, filled when above and open when below, the same marks the waterfall
 * and the card glyph use. The shaded middle is the gap floor: a bar inside it
 * is level with the peers. A capability with no usable gap prints that and
 * draws nothing, never a zero. The capabilities the post explains are set in
 * the stronger weight. Every number comes from the post. See D201.
 */

/** The half-width of the axis, in points of gap. Wider gaps clamp and keep their printed value. */
const SPAN = 60

const at = (gap: number): number => 50 + (Math.max(-SPAN, Math.min(SPAN, gap)) / SPAN) * 50
const pct = (v: number): string => `${v}%`
const signed = (n: number): string => `${n > 0 ? '+' : ''}${n.toFixed(1)}`

export function ProfileChart({ profile, cases = [] }: { profile: Profile; cases?: Dimension[] }) {
  const floorLeft = at(-profile.gapFloor)
  const floorWidth = at(profile.gapFloor) - floorLeft
  return (
    <figure className="max-w-4xl">
      <ul className="space-y-2" aria-label="Every capability against the income peers' median">
        {profile.rows.map((r) => {
          const strong = cases.includes(r.dimension)
          return (
            <li
              key={r.dimension}
              className="grid grid-cols-[minmax(0,8rem)_1fr_3.5rem] items-center gap-3 text-xs sm:grid-cols-[minmax(0,11rem)_1fr_3.5rem]"
            >
              <span className={strong ? 'font-semibold' : 'font-medium'}>{dimensionLabel(r.dimension)}</span>
              {r.gap === null ? (
                <span className="text-[var(--muted)]">No usable evidence</span>
              ) : (
                <span className="relative block h-5" aria-hidden>
                  <span
                    className="absolute inset-y-0 bg-[var(--surface-sunken)]"
                    style={{ left: pct(floorLeft), width: pct(floorWidth) }}
                  />
                  <span className="absolute inset-y-0 left-1/2 w-px bg-[var(--muted)]" />
                  <span
                    className={`absolute inset-y-1 rounded-sm ${
                      r.gap >= 0
                        ? 'bg-[var(--foreground)]'
                        : 'border-2 border-[var(--foreground)] bg-[var(--background)]'
                    }`}
                    style={{ left: pct(Math.min(50, at(r.gap))), width: pct(Math.max(Math.abs(at(r.gap) - 50), 0.4)) }}
                  />
                </span>
              )}
              <span className={`text-right tabular-nums ${strong ? 'font-semibold' : 'text-[var(--muted)]'}`}>
                {r.gap === null ? '' : signed(r.gap)}
              </span>
            </li>
          )
        })}
      </ul>
      <figcaption className="mt-3 text-xs text-[var(--muted)]">
        Points above or below the median of the country's income peers. Inside the shaded middle, within{' '}
        {profile.gapFloor} points, a capability is level with its peers.
      </figcaption>
    </figure>
  )
}
