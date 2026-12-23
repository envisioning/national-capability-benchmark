Write today's finding for the National Capability Benchmark: one new JSON file,
`data/posts/<today>-<slug>.json`. Write nothing else. You have no shell: a
script runs the checks after you and publishes the file.

Read first: `docs/POSTS.md` (the contract: "The rules", "Writing one",
"Blocks"), `packages/core/src/model/posts.ts` (`PostFile`), the facts, the
model finding and the humanizer rules. The paths are at the end.

- `kind`, `subject`, `date`, `datasetVersion` and `dataGeneratedAt` come from
  the facts. Never pick another subject.
- Blocks, in this order: the facts' `profile` (country) or `spread`
  (capability), copied unchanged; each case as a `gap` block, copied unchanged
  with one `why`; for a country the facts' `pair`, copied unchanged with one
  `why`; then at most one closing `text`. Nothing comes before the first chart.
- Limits: title 12 words, dek 30, each `why` 40, closing text 45, 200 words
  in all.
- Find the insight: a contrast, a surprise, what the numbers mean together. A
  `why` says what the rows mean in their own units ("two procedures", "4.8% of
  GDP"). It never walks the points each row adds; the bars draw that.
- Name what the rows measure, never what the capability's name suggests:
  Anticipation rows count statistics and research, not forecasts.
- Never guess a cause the data does not hold. Describe, never prescribe. Say
  nothing about how long a gap has stood: the page prints that itself.
- Any other number the prose quotes goes into `figures`.
- `lead` is the figure the dek turns on, as printed, with a caption that says
  what it counts. Write `meaning` last.
- Tags: the subject (or every case country), every capability shown, and the
  two leading driver rows of each case.
- Copy: sentence case, no em or en dashes, numbers one to nine spelled out and
  numerals from 10, no time-relative words, at most one "X, not Y". Apply the
  humanizer rules to every line of prose before you write the file.

When the file is written, answer with its path and nothing else.

