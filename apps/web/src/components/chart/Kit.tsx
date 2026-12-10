import type { CSSProperties, ReactNode } from 'react'
import { CHART_INK, CHART_STROKE } from '@/components/chartTokens'

/**
 * The kit every bar chart in the viewer is built from, so a bar means the same
 * thing on every page. A chart is a `ChartFrame`: the question it answers as
 * its title, the drawing, and one sentence on how to read it. Rows are
 * `BarRow`s: a label, and a `Track` that holds `Bar`s, `Dot`s and `Rule`s on
 * one domain. The marks:
 *
 * - `fill`: above the comparison, or adds to it.
 * - `open`: below, or takes away.
 * - `quiet`: drawn, but not what this chart is about.
 *
 * Weights and shades come from `chartTokens.ts`, never from a class written by
 * hand. The value prints at the end of its bar, never in a column away from
 * it. See docs/INFO-DESIGN.md and D203.
 */

export type Mark = 'fill' | 'open' | 'quiet'
export type Domain = readonly [number, number]

/** A number with its sign, and a true minus. */
export const signed = (n: number, digits = 1): string =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits)}`

/** A position on the domain, as a percentage of the track, clamped. */
export const at = (v: number, [lo, hi]: Domain): number => Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))

/** A domain that fits the data: symmetric if both signs appear, room past the widest bar for its label. */
export function fitDomain(values: readonly number[], room = 1.3): Domain {
  const max = Math.max(...values.map((v) => Math.abs(v)), 1e-9) * room
  const neg = values.some((v) => v < 0)
  const pos = values.some((v) => v > 0)
  if (neg && pos) return [-max, max]
  return neg ? [-max, 0] : [0, max]
}

export function ChartFrame({
  title,
  caption,
  children,
  className = 'max-w-4xl',
}: {
  title?: ReactNode
  caption?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <figure className={className}>
      {title ? <p className="mb-4 text-xs font-medium">{title}</p> : null}
      {children}
      {caption ? <figcaption className="mt-3 text-xs text-[var(--muted)]">{caption}</figcaption> : null}
    </figure>
  )
}

/** The label column every bar chart shares, so tracks line up across charts. */
export const ROW_GRID = 'grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-x-4 sm:grid-cols-[minmax(0,13rem)_1fr]'

export function BarRows({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="space-y-2" aria-label={label}>
      {children}
    </ul>
  )
}

export function BarRow({
  label,
  detail,
  strong = false,
  children,
}: {
  label: ReactNode
  /** The row's value in its own unit, or a short note, under the label. */
  detail?: ReactNode
  strong?: boolean
  children: ReactNode
}) {
  return (
    <li className={`${ROW_GRID} py-1 text-xs`}>
      <span className="min-w-0">
        <span className={`block ${strong ? 'font-semibold' : 'font-medium'}`}>{label}</span>
        {detail ? <span className="block text-[var(--muted)]">{detail}</span> : null}
      </span>
      {children}
    </li>
  )
}

/**
 * One row's drawing area. `zero` draws the line every bar starts from; `band`
 * shades a range, such as the gap floor; `ticks` mark a value, such as a
 * median or a threshold.
 */
export function Track({
  domain,
  zero,
  band,
  ticks = [],
  end,
  size = 'md',
  children,
}: {
  domain: Domain
  /** Where the line stops, when the domain runs past the whole to leave room for a label. */
  end?: number
  zero?: number
  band?: readonly [number, number]
  ticks?: readonly number[]
  size?: 'md' | 'sm'
  children?: ReactNode
}) {
  const tick = (v: number, key: string, strong = false) => (
    <span
      key={key}
      aria-hidden
      className="absolute -inset-y-1 -translate-x-1/2 bg-[var(--foreground)]"
      style={{ left: `${at(v, domain)}%`, width: CHART_STROKE.rule, opacity: strong ? CHART_INK.emphasis : CHART_INK.frame }}
    />
  )
  return (
    <span className={`relative block ${size === 'md' ? 'h-5' : 'h-3'}`}>
      <span
        aria-hidden
        className="absolute left-0 top-1/2 bg-[var(--foreground)]"
        style={{ width: `${end === undefined ? 100 : at(end, domain)}%`, height: CHART_STROKE.hair, opacity: CHART_INK.grid }}
      />
      {band ? (
        <span
          aria-hidden
          className="absolute inset-y-0 bg-[var(--foreground)]"
          style={{ left: `${at(band[0], domain)}%`, width: `${at(band[1], domain) - at(band[0], domain)}%`, opacity: CHART_INK.band * 1.6 }}
        />
      ) : null}
      {zero !== undefined ? tick(zero, 'zero', true) : null}
      {ticks.map((t, i) => tick(t, `t${i}`))}
      {children}
    </span>
  )
}

const markStyle = (mark: Mark): { className: string; style: CSSProperties } =>
  mark === 'open'
    ? { className: 'border-[var(--foreground)] bg-[var(--background)]', style: { borderWidth: CHART_STROKE.data } }
    : { className: 'bg-[var(--foreground)]', style: mark === 'quiet' ? { opacity: CHART_INK.emphasis } : {} }

/** A bar from one value to another, with its value printed at the end it reaches. */
export function Bar({
  domain,
  from,
  to,
  mark,
  value,
  strong = false,
}: {
  domain: Domain
  from: number
  to: number
  mark: Mark
  value?: string
  strong?: boolean
}) {
  const a = at(from, domain)
  const b = at(to, domain)
  const left = Math.min(a, b)
  const width = Math.max(Math.abs(b - a), 0.6)
  const marked = markStyle(mark)
  const className = marked.className
  const style = mark === 'fill' ? { ...marked.style, opacity: CHART_INK.mass } : marked.style
  const forward = to >= from
  return (
    <>
      <span aria-hidden className={`absolute inset-y-0.5 rounded-sm ${className}`} style={{ left: `${left}%`, width: `${width}%`, ...style }} />
      {value ? (
        <span
          className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap tabular-nums ${strong ? 'font-semibold' : 'font-medium'} ${mark === 'quiet' ? 'text-[var(--muted)]' : ''}`}
          style={forward ? { left: `calc(${b}% + 0.4rem)` } : { right: `calc(${100 - b}% + 0.4rem)` }}
        >
          {value}
        </span>
      ) : null}
    </>
  )
}

/** One country or value as a dot on the track: filled or open. */
export function Dot({ domain, value, mark }: { domain: Domain; value: number; mark: Mark }) {
  const { className, style } = markStyle(mark === 'quiet' ? 'fill' : mark)
  return (
    <span
      aria-hidden
      className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[var(--foreground)] ${className}`}
      style={{ left: `${at(value, domain)}%`, borderWidth: CHART_STROKE.data, ...style }}
    />
  )
}

/** The key for filled and open, drawn with the marks themselves. */
export function MarkKey({ fill, open }: { fill: string; open: string }) {
  const swatch = (mark: Mark) => {
    const { className, style } = markStyle(mark)
    return <span aria-hidden className={`inline-block h-2.5 w-4 rounded-sm ${className}`} style={style} />
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="inline-flex items-center gap-1.5">
        {swatch('fill')} {fill}
      </span>
      <span className="inline-flex items-center gap-1.5">
        {swatch('open')} {open}
      </span>
    </span>
  )
}
