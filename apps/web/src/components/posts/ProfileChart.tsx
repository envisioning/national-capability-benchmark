import { COUNTRY_NAMES } from '@ncb/core'
import type { Dimension, Profile } from '@ncb/core'
import { Bar, BarRow, BarRows, ChartFrame, ROW_GRID, Track, fitDomain, signed } from '@/components/chart/Kit'
import { dimensionLabel } from '@/lib/labels'

/**
 * A country's nine capabilities against its income peers. The peers' median is
 * the zero line; each bar runs to the gap, filled above and open below. The
 * shaded middle is the gap floor, where a capability is level with its peers.
 * Widest lead first, no usable evidence last and drawn as words, never a
 * zero. The capabilities the post explains are in full ink. Built from the
 * chart kit (D203). Every number comes from the post (D201).
 */
export function ProfileChart({ profile, cases = [] }: { profile: Profile; cases?: Dimension[] }) {
  const gaps = profile.rows.flatMap((r) => (r.gap === null ? [] : [r.gap]))
  const domain = fitDomain([...gaps, profile.gapFloor, -profile.gapFloor])
  const rows = [...profile.rows].sort((a, b) =>
    a.gap === null ? (b.gap === null ? 0 : 1) : b.gap === null ? -1 : b.gap - a.gap,
  )
  const name = COUNTRY_NAMES[profile.iso3] ?? profile.iso3
  return (
    <ChartFrame
      title={`Where ${name} is ahead of countries with similar income, and where it is behind`}
      caption={`Points above or below the median of its income peers. Inside the shaded middle, within ${profile.gapFloor} points, it is level with them.`}
    >
      <div className={`${ROW_GRID} mb-1 text-xs text-[var(--muted)]`}>
        <span />
        <span className="flex justify-between">
          <span>Behind</span>
          <span>Ahead</span>
        </span>
      </div>
      <BarRows label={`${name}'s capabilities against its income peers`}>
        {rows.map((r) => {
          const strong = cases.includes(r.dimension)
          return (
            <BarRow key={r.dimension} label={dimensionLabel(r.dimension)} strong={strong}>
              {r.gap === null ? (
                <span className="text-[var(--muted)]">No usable evidence</span>
              ) : (
                <Track domain={domain} zero={0} band={[-profile.gapFloor, profile.gapFloor]}>
                  <Bar
                    domain={domain}
                    from={0}
                    to={r.gap}
                    mark={strong ? (r.gap >= 0 ? 'fill' : 'open') : 'quiet'}
                    value={signed(r.gap)}
                    strong={strong}
                  />
                </Track>
              )}
            </BarRow>
          )
        })}
      </BarRows>
    </ChartFrame>
  )
}
