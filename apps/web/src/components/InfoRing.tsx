import { CHART_INK, CHART_STROKE } from '@/components/chartTokens'

/**
 * How much of what the benchmark can measure one country holds, as a ring
 * that fills clockwise from the top. The track is every scored row in the
 * registry across the nine capabilities; the arc is the rows observed. A
 * full ring means nothing left to fetch. Gaps are a fact about the
 * benchmark, not the country, and are not in the track: the page states
 * them once. An economy the project holds no observations for draws the
 * track alone.
 *
 * It is a total over about thirty rows, which is why a ring may draw it where
 * D114 keeps one capability's seven rows as ticks. The count prints beside
 * it, so the ring is a second encoding and never the only one. See D205, D206.
 */
const SIZE = 18
const RADIUS = 7

export function InfoRing({ observed, of }: { observed: number | null; of: number }) {
  const share = observed === null || of <= 0 ? 0 : Math.min(1, observed / of)
  const circumference = 2 * Math.PI * RADIUS
  const c = SIZE / 2
  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="shrink-0 text-[var(--foreground)]">
      <circle
        cx={c}
        cy={c}
        r={RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={CHART_STROKE.data}
        opacity={CHART_INK.grid}
      />
      {share > 0 ? (
        <circle
          cx={c}
          cy={c}
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={CHART_STROKE.data}
          strokeDasharray={`${share * circumference} ${circumference}`}
          transform={`rotate(-90 ${c} ${c})`}
        />
      ) : null}
    </svg>
  )
}
