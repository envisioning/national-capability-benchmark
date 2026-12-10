# Information design

How NCB draws data. Every chart, post block and number on the site follows
these rules. The studio at `/charts` draws every chart the viewer ships beside
them, with live data, so a rule and its result are on one page. Read this
before you add or change a chart, and review against the checklist at the
end before you ship. See D201.

## The rules

1. **One chart, one question.** Write the question the chart answers before
   you draw it: "What is the +33.6 made of?", "Where is Jamaica ahead?". The
   question, or its answer, is the chart's title. If you cannot write it,
   the chart does not ship.
2. **The answer is the biggest thing.** The number the reader came for is set
   largest. Its context, such as the comparison, the confidence and the year,
   is smaller and beside it, never in front of it.
3. **Every number has its comparison.** A score sits beside the median it is
   compared with, a gap beside the two numbers it is the difference of, and a
   row's value beside what it adds. A number alone is a fact nobody can read.
4. **Label on the mark.** Names and values sit at the end of the bar or beside
   the dot. Use a legend only when a label will not fit, and then only once a
   page.
5. **Sort by the story.** Largest first, missing last. Keep registry order only
   where the order itself means something, as on the radar.
6. **One mark means one thing everywhere.**
   - Filled: above the comparison, or adds to it.
   - Open: below, or takes away.
   - A ring: how certain the score is.
   - A position on 0 to 100: a score.
   - Lime: the one thing on the page to look at, once a page.

   A bar chart is built from the kit in
   `apps/web/src/components/chart/Kit.tsx` (`ChartFrame`, `BarRow`, `Track`,
   `Bar`, `Dot`), so these marks look the same everywhere. A new chart reuses
   the kit before it invents a mark.
7. **Units a person says.** "Two procedures", "89 of 100", "4.8% of GDP".
   Never "count", "score 0-100" or a position on the scale where the published
   value exists.
   A count of 1,000 or more is grouped by thousands: "1,184 of 1,215", never
   "1184". A year is never grouped. In prose a count goes through `countWord`,
   which spells one to nine; in a table or beside a unit through
   `formatCount`. Both group from 1,000.
8. **Show what is missing.** No data is a label ("no usable evidence"), never
   a zero, an empty bar or a gap in a sorted list. Confidence prints beside
   every score. Thin evidence is drawn differently, never hidden.
9. **Ink goes on data.** The frame is a hairline, the grid barely there. No
   boxes around a track unless the box is the scale, no gradients, no shadows,
   no 3D, no decoration that could be read as data. A filled bar is drawn at
   `CHART_INK.mass`, never at full ink: a slab at full strength outshouts the
   number at its end. A line stops at the end of its scale, even where the
   domain runs on to leave room for a label.
10. **The scale fits the data.** A 0 to 100 score is drawn on 0 to 100. A gap or
    a contribution is drawn on a scale that ends just past the widest bar and
    its label, so the bars use the space.
11. **One sentence says how to read it.** The caption is one sentence. If a
    chart needs a paragraph to read, change the chart.
12. **Prose says what the chart means, never what it shows.** A sentence that
    walks the bars ("adds 16 of the 33.6 points") is cut. The sentence says
    what the bars add up to.
13. **No chrome text.** No eyebrows or uppercase kickers above titles. No
    dataset version on a card. No internal facts ("one registry"). A dateline
    holds the date; the dataset version sits at the foot of a document.
14. **Compare side by side.** When a reader compares, draw small multiples or
    one shared axis. Do not make them toggle between two views and remember
    the first.
15. **It works at 375 pixels.** Labels wrap or shorten, no chart scrolls
    sideways, nothing needs a hover to be read. A hover adds detail, never the
    answer.

## The five-second test

Show the chart to someone who has not seen it. After five seconds, can they
say the answer in one sentence? If they cannot, the chart is not done. Fix
the chart, not the caption.

## Checklist before shipping a chart

- The title is the question or the answer.
- The biggest number on it is the one the reader came for.
- Every number has its comparison beside it.
- Labels sit on the marks; at most one legend on the page.
- Sorted by the story; missing data last and labelled.
- Filled, open, ring and lime mean what rule 6 says.
- Units are the published ones, as a person says them.
- Bars come from the chart kit; line weights and shades from `chartTokens.ts`.
- A 0 to 100 score is a `Score` chip (D18); every other number is plain.
- The caption is one sentence.
- It reads at 375 pixels with no hover.
- It has a specimen in the studio at `/charts`.
