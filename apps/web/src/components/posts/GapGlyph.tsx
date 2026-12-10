import type { GapExplanation, PostFile } from '@ncb/core'
import { Flag } from '@/components/ui'
import { dimensionLabel } from '@/lib/labels'
import { Bar, BarRow, BarRows, Track, signed } from '@/components/chart/Kit'

/**
 * A post's widest gaps, drawn small for its card in the list. Every row shares
 * one centre line, a gap of zero, where the country equals its income peers'
 * median, and the bar runs right when the country is above them and left when
 * below: filled above, open below, the same marks the waterfall uses. The
 * scale is the same on every card, so a bar's length compares across posts.
 * Drawing each gap from the peers' median on the 0 to 100 scale put every
 * row's start somewhere else, and the reader had no line to read from. The
 * two scores the gap comes from print under each label, for reference. It
 * shows a gap, not a distribution, so it is no second field chart (D67).
 * Every number comes from the post. See D199 and D210.
 */

/**
 * Half the width of every card's scale, in points of gap. The widest published
 * gap is about 54 points, and the rest of the half leaves room for the label
 * past the bar's end. A wider gap reaches the edge and its label still prints.
 */
export const GLYPH_GAP_HALF = 70

/** How many gaps a card draws. */
export const GLYPH_ROWS = 3

/** The post's widest gaps, widest first. */
export function widestGaps(post: PostFile, count = GLYPH_ROWS): GapExplanation[] {
  return post.blocks
    .flatMap((b) => (b.type === 'gap' ? [b.gap] : []))
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
    .slice(0, count)
}

export function GapGlyph({ post }: { post: PostFile }) {
  const gaps = widestGaps(post)
  if (gaps.length === 0) return null
  const domain = [-GLYPH_GAP_HALF, GLYPH_GAP_HALF] as const
  return (
    <BarRows label="The post's widest gaps against income peers">
      {gaps.map((g) => (
        <BarRow
          key={`${g.iso3}-${g.dimension}`}
          label={
            <span className="flex min-w-0 items-baseline gap-1">
              <Flag iso3={g.iso3} />
              <span className="truncate">{dimensionLabel(g.dimension)}</span>
            </span>
          }
          detail={`${g.score.toFixed(1)}, peers ${g.peerMedian.toFixed(1)}`}
        >
          <Track domain={domain} zero={0} size="sm">
            <Bar domain={domain} from={0} to={g.gap} mark={g.gap > 0 ? 'fill' : 'open'} value={signed(g.gap)} />
          </Track>
        </BarRow>
      ))}
    </BarRows>
  )
}
