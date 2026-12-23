# NCB, the National Capability Benchmark — agent notes

Prototype benchmark of a country's capacity to anticipate change, coordinate
action, learn, adapt and build under uncertainty. The current registry has 135
countries (D153, D176), nine dimensions, equal weights and no headline ranking.

## Commands

```
pnpm install
pnpm bench ingest      fetch World Bank series from 1990 into data/observations/worldbank.json
pnpm bench vdem fetch  import the pinned V-Dem civil-society and court-compliance series (every country-year from 1990, D180) and the polarization and turnout checks into data/observations/vdem-cy-core.json
pnpm bench unctad fetch import the pinned UNCTADstat export concentration index, every year from 1995 (D183), into data/observations/unctad-concentration.json (needs bsdtar)
pnpm bench grs fetch   fill tax revenue from the pinned OECD Global Revenue Statistics into data/observations/oecd-grs-tax-fill.json, only where the World Bank has no value inside the D159 window; run it after `bench ingest`, because it reads worldbank.json (D172)
pnpm bench wdd fetch   read the pinned OECD top 10% wealth share, a condition beside Shared purpose (D191), into data/observations/oecd-wdd-top10.json
pnpm bench ilostat fetch derive and gate the ILOSTAT long-term unemployment share into data/observations/ilostat-ltu.json, every year from 2010 the gate keeps (D186), and read the informal employment rate (a condition) into data/observations/ilostat-informality.json; --only ltu|informality runs one
pnpm bench atlas fetch  count new export products from the pinned Growth Lab HS92 4-digit file (about 450 MB, checksum-checked), for every end year from 2010 (D183), into data/observations/atlas-new-export-products.json, with the pin and every count under `atlas`
pnpm bench openalex fetch count the OpenAlex top 10% cited share and pin requests and counts into data/observations/openalex-citation-impact.json (set OPENALEX_MAILTO; OPENALEX_API_KEY optional); a refetch keeps the stored history
pnpm bench openalex history count every publication year from 1990 into the same pin, without refetching the pinned window, and emit the earlier three-year windows (D184)
pnpm bench world fetch every World Bank economy and its latest population into data/world/economies.json, then print how much of the world the frame covers (D204)
pnpm bench score       normalise and score, write data/out/index.json, data/out/countries/*.json and table.csv
pnpm bench delphi      run the LLM panel (add --mock to run offline)
pnpm bench diagnose    correlations, redundancy, GDP-sensitivity test
pnpm bench report      write data/out/report.md
pnpm bench agenda      write the capability agenda: JSON per country plus one markdown per lexicon
pnpm bench brief       write the two-page brief from the release files: data/out/brief/brief.{en,pt-BR}.md
pnpm bench cost        measure the panel prompts and price a run before making it
pnpm bench residual    write the provisional wealth-residual fixture, one number per dimension
pnpm bench history     write the provisional reconstructed history: replay, fill, holdout test, cohorts (D174)
pnpm bench lasting     read every exception again without each of its rows, and 5 and 10 years back, into data/out/lasting.json (D214); part of `bench all`, and rerun it after any rescore: the viewer hides a file from another dataset
pnpm bench movers      read capability change against income change, in aggregate, into data/out/history/movers.json (D175, D177); run `bench history` first for the D174 check
pnpm bench institutions project the institution map into the explorer feed: one JSON per lexicon
pnpm bench probe       test candidate World Bank series before wiring them: --series a,b[@db]
pnpm bench validate    schema-check data/delphi and data/evidence; add --fetch to live-check evidence source URLs
pnpm bench fitness validate  schema-check data/fitness/items, the public AI fitness item set (D168)
pnpm bench fitness cost      price a fitness run: --scope items|pilot|full, --samples 3; measures the real prompts when items exist
pnpm bench fitness run       answer every item with every roster model into data/fitness/runs/<runId>.json: --models, --mode, --samples 3, --batch, --mock
pnpm bench fitness grade     judge a run under the no-own-lab rule into data/fitness/grades/<runId>.json, with judge alpha and the stop rule: --run <runId>, --batch, --mock
pnpm bench fitness report    write data/out/fitness/<lab>/<model>.json profiles and gate.json from a graded run; refuses a mock unless --out <dir>
pnpm bench all         ingest, score, world, diagnose, report, agenda, brief
pnpm build             tsc for packages/core, then next build for apps/web
pnpm typecheck         both packages
pnpm dev               the viewer at https://ncb.localhost (port 3888 behind it)
pnpm design:check      warn where the viewer drifts from the design rules
pnpm icons             rasterise the favicon set from the brand mark
pnpm icons:measure     report the glyph fraction inside an icon file
```

The green gate is `pnpm build` plus `pnpm typecheck`. Both must pass. Run
`pnpm bench validate` after touching anything in `data/delphi` or
`data/evidence`.

`pnpm dev` runs the viewer through portless. The `dev` script in
`apps/web/package.json` is `portless`, and the `portless` key in the same file
names the app `ncb`, pins the child port to 3888, and points portless at the
real command in `dev:app`. Never set that key's `script` to `dev`: portless then
calls itself and the run fails with a duplicate route.

Keep the config in `apps/web/package.json`. A `portless.json` at the repo root
does not apply here. Portless read the package name instead of the root config
and recursed.

Port 3000 is the default for every other Next.js app on this machine, so this
repo fixes 3888 in `dev:app` and in `appPort`. Both must hold the same number.

To run without the proxy, use `PORTLESS=0 pnpm dev` or `pnpm --filter @ncb/web
dev:app`. Both serve http://localhost:3888. Portless needs a global install
(`pnpm add -g portless`); the repo does not depend on it.

The viewer is registered in `~/Dev/.claude/launch.json` as `benchmark-web` on
port 3888. That entry starts Next directly and does not use the proxy.

## Read these before changing the model

- `docs/DECISIONS.md` — every methodological choice, why it was made, what it
  costs, and what evidence would overturn it. **Append, never edit in place.**
  Supersede a decision with a new one so the reasoning stays auditable.
- `docs/KNOWN-ARTEFACTS.md` — where v0 produces a number that is wrong about the
  world rather than informative about it. Read before quoting any score.
  Experimentation (A1) and the GDP inseparability of Coordination and Trust (A3)
  are the ones that will bite you.
- `docs/PANEL.md` — how the Delphi layer works, the provenance rules, model
  selection, cost, and how to hand-author a run.
- `docs/EVIDENCE.md` — the inclusion rule for evidence records and how to
  author one. Read it before adding anything to `data/evidence`. See D33.
- `docs/RESEARCH-ROADMAP.md` — what the research serves, where each dimension
  stands, the queue, the desk triage every candidate passes before values are
  fetched, and the source promotion gates. Read it before extending the
  registry or adding a source adapter. A row is chosen for what it measures,
  and its income correlation is reported, never used to choose it. See D117
  and D118.

## Layout

- `packages/core` — the whole model. Registry, ingestion, normalisation, scoring,
  diagnostics, Delphi, CLI. Compiles to `dist`.
- `apps/web` — Next.js viewer. Reads `data/out/*.json` at request time.
- `data/observations` — raw values with source and year. `worldbank.json` holds
  the World Bank series, `vdem-cy-core.json` holds the pinned V-Dem adapter output,
  `unctad-concentration.json` holds the pinned UNCTADstat adapter output,
  `oecd-grs-tax-fill.json` holds the OECD tax revenue fill (D172), and
  `ilostat-ltu.json` holds the ILOSTAT long-term unemployment share, every
  year from 2010 after the plausibility gate D120 applies to every country;
  the latest year is the headline (D186).
  `openalex-citation-impact.json` holds the OpenAlex research citation
  impact and, under `openalex`, the pin: every request, the retrieval date
  and the counts the values derive from, because the API has no versions
  (D124).
  `oecd-wdd-top10.json` holds the OECD top 10% wealth share, a condition beside
  Shared purpose (D191). `ilostat-informality.json` holds ILOSTAT's informal employment rate, a
  condition beside Adaptability (D150). `atlas-new-export-products.json`
  holds the new export products rate and, under `atlas`, the pin: the
  Dataverse version, file id and checksums, the rule, and every country's
  counts and new product codes (D149).
  `revisions.json` is the append-only log of what each run restated,
  added or dropped, and `snapshots/` holds dated full copies written only on
  `--snapshot`.
- `data/world/economies.json` — every World Bank economy, aggregates removed,
  plus `OUTSIDE_WORLD_BANK`, with its latest population. Never scored. The
  world the frame is a part of: `buildCompleteness` in
  `packages/core/src/pipeline/completeness.ts` joins it with `COUNTRIES` and
  the index at request time for `/countries/completeness` and
  `/api/summary`. Never type a coverage count or share into copy. See D204.
- `data/delphi` — one file per panel run, plus `latest.json`, which is a pointer
  to the active run rather than an archive. Keep the original alongside it.
- `data/institutions` — one country map per ISO3, plus `global.json`, the
  ledger of bodies no country owns. A country file never holds a global node:
  it reaches one by id in an edge, and `attachGlobalInstitutions` joins the
  two before anything renders. See D107.
- `data/fitness` — the public AI fitness module (D168), a separate instrument
  that tests language models on Brazil's public facts and value restraint.
  `items/{topic}.json` holds the item set, one file per topic,
  `sources/{itemId}/{n}.txt` the pinned text a `grounded` run supplies,
  `runs/{runId}.json` the answers and `grades/{runId}.json` the judge
  grades. Profiles and the gate go to `data/out/fitness`. Design:
  `docs/research/public-ai-fitness/DESIGN.md`. The gate fails closed: D170.
- `data/evidence` — evidence records: documented deliveries filed against
  indicators that have no dataset. Never scored. Inclusion rule and authoring
  guide in `docs/EVIDENCE.md`. See D20.
- `data/out` — `index.json` is the slim list every page that shows more than one
  country reads. `countries/{ISO3}.json` carries one country in full, including
  every indicator row and its yearly series. `indicators/{id}.json` is the same
  data turned inside out, one file per indicator holding every country, which is
  what the click-to-compare panels fetch. See D30. Never load the country files to
  build a list: that is the 7 MB mistake D27 exists to prevent. Plus the flat
  table, diagnostics and report. `agenda/{ISO3}.json` is the computed capability
  agenda, language neutral, with `{ISO3}.{lang}.md` rendered beside it, one per
  lexicon. See D35. `residual.json` is the provisional wealth residual: each
  dimension score against the score its income predicts, one number per
  dimension and never one per country, offline until D65 promotes it. See D68.
  `institutions/{ISO3}.{lang}.json` is the explorer feed, one file per lexicon,
  read by the drawn network at `/network`. See D82 and D104.
  `datapackage.json` and `schema/` make the directory
  self-describing: a Frictionless Data Package descriptor plus one JSON Schema
  per published shape, generated from the Zod schemas on `bench score`. See D37.

## Invariants

- `packages/core/src/model/indicators.ts` is the single source of truth for
  indicators, and `countries.ts` for countries. Never define either anywhere
  else.
- Every term the project invents is defined once, in
  `packages/core/src/model/glossary.ts`, in language that assumes no prior
  knowledge. The glossary page renders it. Never explain a term a second way in
  a page: add or edit the entry instead. A new concept in the model needs a new
  entry in the same change. See D26.
- Confidence thresholds live in `packages/core/src/pipeline/confidence.ts`. The
  viewer colors by them and the report prints their labels, so both read the same
  file. Never hard-code a threshold in a page.
- Delphi estimates never enter `DimensionResult.score`. They live in
  `delphiScore` and `delphiIqr`. `blendedScore` falls back to the panel only
  when no indicator evidence exists, and `blendedFrom` records which was used.
- The radar owns its own readout. `Radar` in `apps/web/src/components/Radar.tsx`
  is a client component: each axis holds a sector as a hit target, pointing at
  one raises it, and the score, the confidence and the dimension question print
  under the chart. It always reads one axis and never none, at a fixed height
  that a hover cannot change, and it opens on the first dimension rather than on
  a summary: the mean of nine axes is the headline score this project withholds.
  The chart's accessible name is an `aria-label`, never an SVG `<title>`, which
  the browser renders as a tooltip. Grid cards inside a link pass
  `interactive={false}` and stay pictures. Language reaches it as one `lex`
  prop, never as loose strings. See D53.
- One field chart draws every country on one 0 to 100 axis, everywhere it is
  drawn: `FlagField` in `apps/web/src/components/FlagField.tsx`, used by the
  front page, the capability pages, both peek panels and the compare embed.
  `FlagBubble` is the only place a flag mark is drawn, and `FlagHistogram` adds
  the nine-capability switch on top of the field. Certainty is the bubble's ring
  and never the flag's opacity, and the ramp both it and the radar read is
  `evidenceOpenness` in `apps/web/src/lib/evidence.ts`. Never draw a second
  distribution: extend the point type instead. The words at each end of an axis
  come from `DIMENSION_ENDPOINTS` in the registry, never from a page. The grid
  of country radars lives at `/countries`. See D67.
- The lane field is `LaneField` in `apps/web/src/components/LaneField.tsx`,
  drawn at `/explore`. A lane is a capability, a dot is an indicator, the mark
  is whether the row has data, and a line is a redundant pair. It reads one
  projection, `buildIndicatorLanes` in `packages/core/src/pipeline/lanes.ts`,
  which is the only place the registry and the diagnostics are joined for a
  drawing. No dot is sized, ringed or flagged: size would read as a score, a
  ring is the flag bubble's certainty and a flag is a country. The arrangement
  is the address, through `exploreHref` and `readLaneArrangement` in
  `links.ts`. The institution network at `/network` is not replaced by it. See
  D108.
- **Every chart draws from one set of weights and shades.** `CHART_STROKE`,
  `CHART_INK` and `CHART_MOTION` in `apps/web/src/components/chartTokens.ts`
  hold five line weights, six opacities and three speeds, and `Radar`,
  `FlagField`, `FlagBubble` and `Sparkline` read them. Never write a stroke
  width or a frame opacity into a chart by hand: a hairline is the frame and a
  heavy line is the data, on every chart, and a sixth weight nobody named is how
  that stops being true. In-chart text is not in that file, because the radar
  labels a 260 unit field and the field labels a 960 unit one, so those sizes
  are named inside each chart's own geometry. `Icon` keeps Lucide's weight,
  `EnvisioningMark` is brand geometry, `Og` draws a 1200 pixel card and
  `DotField` is atmosphere: none of them read the tokens. See D103.
- **A count is drawn as a count and a year as a position in time.**
  `CoverageMark` in `apps/web/src/components/CoverageMark.tsx` draws one tick
  per row a capability's coverage is measured against, with a notch at
  `MIN_INDICATORS_FOR_SCORE`, and `RecencyTick` in the same folder draws the
  observed year on a rail from `INGEST_FROM_YEAR` to now. Both print the number
  beside the mark: the mark is a second encoding and never the only one, so
  neither carries an `aria-label` of its own. Every denominator comes from
  `countedForCoverage` in the registry, which the scorer also reads, so a
  coverage figure and the mark beside it can never count different rows. Never
  draw a coverage ratio as a meter: seven rows do not make a percentage. See
  D114.
- **Information design has one rulebook and one studio.** `docs/INFO-DESIGN.md`
  holds the rules every chart follows and the checklist to review against;
  `/charts` is the studio that renders those rules beside every chart the
  viewer ships, with live data, plus the post blocks through
  `PostBlockSpecimens`. A new chart gets a specimen there in the same change.
  Every bar chart is built from the kit in `apps/web/src/components/chart/Kit.tsx`
  (`ChartFrame`, `BarRow`, `Track`, `Bar`, `Dot`): never draw a bar by hand.
  See D201 and D203.
- `pnpm design:check` reads the rules above that a machine can check: a stroke
  width written by hand, a `text-sm`, a dash in reader copy, a bare `docs/*.md`
  path. It warns and never fails, and it runs before every build and typecheck.
  A warning is a judgment to make, not a build to fix. See D103.
- Confidence is never folded into the capability score. Two numbers, always. The
  radar draws thin evidence as a dashed edge with a hollow point, and the dash
  gap widens as confidence falls (see D32). Use `isThinEvidence` from
  `@ncb/core`, never a literal threshold in a component. The dash gradient's
  solid boundary reads the usable band from `CONFIDENCE_BANDS`.
- `data/observations/worldbank.json` holds every year from 1990, and scoring
  reads only the latest. The history exists for the trend layer. `momentum` is a
  list, one entry per span, shortest first: use `primaryMomentum` when a surface
  shows one number. It is computed against the current frame on the indicators
  observed at both ends, so a trend and a score sit on different baskets, and
  every surface that prints a trend prints its basket size. Each indicator also
  carries its own `series`, which has no basket problem and reaches as far back
  as the data does. Nothing is interpolated or carried forward into it. Every
  point carries its raw value, its normalized value and its own source tier, so
  a mixed international and national series stays readable. See D22, D24 and
  D25.
- Every ingest diffs itself against the file it replaces and appends what moved
  to `data/observations/revisions.json`. Never bypass that by writing
  `worldbank.json` directly: a restated value that is not logged is a number the
  record claims was always this. See D25.
- **The fitness module never touches the benchmark.** Nothing in
  `packages/core/src/fitness` is read by scoring, confidence, the frame, the
  panel or the viewer. The tested models and the judges are declared once, in
  `FITNESS_MODELS` and `FITNESS_JUDGES` in `fitness/roster.ts`, and
  `judgesFor` is the only place a judge is assigned: no judge grades an
  answer from its own lab. Results are a profile per model and a pass or fail
  per topic, never an overall score or an ordering of models. See D168.
- An evidence record's `pattern` field is analysis, not data. Everything else in
  the record is sourced from a named publisher; the mechanism and preconditions
  are ours. Keep them in that field so the two are never confused. See D31.
- A behavioural check is fetched, published and never scored. Checks live in
  `packages/core/src/model/checks.ts`, are observed under the `__check__` prefix
  and reach the output as `checks` on each `DimensionResult`. Nothing that
  builds the frame, the mean, the coverage floor or the confidence reads them.
  A check carries the reason it is not scored in its `notes`, which renders to
  the reader, and adding one needs a decision entry naming the test it failed.
  A series that passes the tests is an indicator, not a check. See D60. A
  check from a source other than the World Bank is `ingest: 'adapter'`: its
  adapter emits it under the prefix, the World Bank ingest skips it, and its
  `pinned` field names the file, column and year that `/sources` prints in
  place of an API request. See D121.
- **A condition is fetched, published beside its dimension and never scored.**
  A condition records what a country has to work with, a stock of
  infrastructure, access, money, people or enrolment, or income itself. It is
  an ordinary row in `indicators.ts` with `role: 'condition'`, so the registry
  stays the one place a row is declared, and it keeps its ingest route so the
  World Bank ingest still fetches it. `isScored` is false for it,
  `countedForCoverage` drops it, and `indicatorsFor` leaves it out: walk a
  dimension's conditions with `conditionsFor`, never by filtering
  `indicatorsFor`. It reaches the output as `conditions` on each
  `DimensionResult`, with the publisher's value, its year and its rank among
  the `n` countries that have it, and never a 0 to 100 value, so never render
  it with `Score`. `diagnostics.conditions` correlates each one with income and
  with its dimension's score. It renders in `ConditionList`, a separate panel
  from `CheckList`: a check is a reading of the capability the model declined
  to score, a condition is not a reading of the capability. Moving a row in or
  out of the role is a decision entry and a major dataset version. See D122.
- **The reconstructed history is provisional and never feeds a score.**
  `buildReconstructedHistory` in `packages/core/src/pipeline/history.ts`
  writes `data/out/history/{ISO3}.json` and `index.json`. Each point carries
  `replay` (values that existed, the basket changes) and `estimate` with
  `lo`/`hi` (today's basket, filled). Never print one without the other, and
  never print an estimate without its band and its `modelled` count. A fill
  rule changes only when it beats the current one on the holdout in
  `index.json`, and the flat comparison stays published. The viewer reads
  these files on the country page, the cohort page (D178) and Brazil's
  `/brasil/historia` (D181), and nowhere else. The chart's words come from
  `HistoryChartWords` in `words.ts`. Every surface labels the history
  provisional and links D174. See D174.
- **The movers analysis is offline and reads only what was observed.**
  `buildMovers` in `packages/core/src/pipeline/movers.ts` writes
  `data/out/history/movers.json`. Change is the D22 matched basket from
  `momentumFor`, never the D174 estimate, which runs beside it only as a
  check on the fill. The reading rules are D175's and the synthetic check
  is a rate over generated datasets (D177): if it misses a bound the command
  throws and writes nothing. `countries` rows are per-country changes after
  income and stay offline under D65: nothing in the viewer reads the file.
  (m2) never pairs two rows that share primary data: the same
  `source.origin` or both `% of GDP` (D179). Every scored row in the
  registry carries an origin from `ORIGIN` in `indicators.ts`; a new scored
  row needs one, or `bench movers` stops. A rule change is a new decision
  made before its result is read.
- **A post prints only numbers it stores.** Posts live in `data/posts`,
  one file each, schema `PostFile` in `packages/core/src/model/posts.ts`.
  `bench post <kind>` prints the facts, `explainGap` in
  `pipeline/income-gaps.ts` splits a gap into the rows that carry it, and
  `bench validate` fails a post whose prose prints a number it does not store
  (`unbackedNumbers` in `pipeline/post-check.ts`) or breaks the short-post
  contract (`shapeProblems`: a chart first, 200 words, no prose that walks a
  chart, D201). A post is a closed edition: its numbers never change after it
  ships, publish a correction; D201 lets old prose be rewritten to the short
  contract and nothing else. The daily subject is
  `nextPost` in `pipeline/post-plan.ts` (`bench post next`), never the
  agent's pick. A post is drawn from the blocks on `/findings/blocks` and nowhere else: a new
  block needs a specimen there and a decision. Every post sets `lead`, the
  one figure it turns on, drawn in the page's one dark band. A country post
  holds a `pair` (the twin, picked by `pickTwin`, never the writer), and every
  post page draws `rowEchoes` from published posts. Every post sets
  `meaning`, what the exception shows the rest of the world, which may
  interpret and never prescribes (D212). The playbook is
  `docs/POSTS.md`. See D195 to D201.
- **An exception is a finding when it lasts.** `buildLasting` in
  `packages/core/src/pipeline/lasting.ts` is the only place a gap is read as
  lasting, recent, one row or unread. Its rules were committed before the
  first run, so a change is a new decision made before its result is read.
  "Unread" means missing older data and never "did not last". See D214.
- The wealth residual is never summed across dimensions. `ResidualFile` has no
  country-level field, `buildResidual` in
  `packages/core/src/pipeline/residual.ts` computes one fit per dimension, and
  nine residuals averaged into one number is the headline score D1 withholds
  with a regression in front of it. A residual is published with the strength of
  the fit that produced it, because a weak fit makes the residual repeat the
  score. Nothing in the viewer reads the file until D65 promotes the layer. See
  D68.
- Evidence records in `data/evidence` never enter a score or a confidence. A
  gap is promoted to a scored indicator only when a comparable series covers at
  least two countries, which is the minimum `buildFrame` accepts. See D20.
- A dimension with fewer than `MIN_INDICATORS_FOR_SCORE` observed indicators
  publishes no score. `score` is null, `belowCoverageFloor` is true and
  `observedIndicators` carries the count. Render it with `DimensionScore`, never
  with a bare `Score`, and never plot a null at zero: the radar leaves that axis
  empty. Confidence, the indicator rows and the trend still publish. See D45.
- Missing values are dropped from the mean and lower coverage. Nothing is imputed.
- Every country sets the normalization frame and every country is scored
  against it. All of them together set each indicator's Tukey fences and its 0
  and 100 endpoints. There is no reference set and no extended set: a country
  is never measured against a ruler it is absent from. See D47, which supersedes
  D16.
- **Adding a country rebases the whole dataset.** It moves the endpoints, it
  restates every published score, and it is a versioned, announced act. Do not
  do it as a side effect of adding data. Rescore, bump the major version, and
  say plainly that the old numbers are not comparable.
- The dataset version is semantic and lives in
  `packages/core/src/model/version.ts`, nowhere else. Major = frame rebase,
  which includes any country added, or a published field removed. Minor =
  indicators or fields added with no country added. Patch = re-ingest under the
  same registry and country set. Bump it in the same change that earns the bump.
  See D37 and D47.
- The app release version is also defined in
  `packages/core/src/model/version.ts` as `APP_VERSION`. It covers the
  user-facing viewer, routes, research surfaces and documentation, and is
  recorded in an `App X.Y.Z` changelog entry. It moves independently from the
  dataset version, which is recorded in a `Dataset X.Y.Z` entry.
- A value outside the frame clamps to 0 or 100 and sets `outOfFrame` on the
  cell. A current value cannot do this, because its own country helped build the
  frame. A historical value can, which is what the trend clamp counts report.
- `ingest: 'gap'` indicators stay in the registry. They lower confidence and
  they are the data-collection agenda. Do not delete them to make numbers look
  better.
- `ingest: 'retired'` means a dataset exists and the project rejected it. Those
  rows stay, are not fetched and are not scored, but they leave the coverage
  denominator: only a gap lowers confidence, because a rejected dataset is a
  measurement this project declined to make rather than one nobody can make.
  Branch on `isScored(def)` from `@ncb/core`, never on `ingest === 'gap'`.
  Counting or listing the gaps is legitimate, and goes through
  `isDeclaredGap(def)` beside it.
  Retiring an indicator needs a decision entry naming the evidence. See D23 and
  D100.
- **A panel estimate carries across a release only where the evidence it read
  is unchanged.** `applyDelphiRun` in `packages/core/src/delphi/apply.ts` is
  the only place that decides: same dataset version applies everything; same
  major and prompt version applies a cell only if its stored `briefHash`
  equals `cellBriefHash` of the brief the current dataset builds; a different
  major never carries, and neither does a run without hashes. `bench score`
  writes the result to `data/out/delphi-applied.json` with an `application`
  record listing every dropped cell, and the viewer reads that file, never
  `data/delphi/latest.json`. Never gate a run on `datasetVersion` alone. See
  D160.
- Delphi provenance is stored on the run file, never inferred from a model
  string. Branch on `isEvidential(run.provenance)` and `isPanel(run)`, both
  exported from `@ncb/core`. A `mock` run must never be presented as evidence,
  and a run with fewer than three panelists has no distribution to read.
- `splitAgenda` in `packages/core/src/pipeline/agenda.ts` is the only place that
  sorts an agenda into raise, measure and hold. The country lede and the agenda
  document both call it, so both name the same leading dimension. Never re-sort
  an agenda inside a component. See D39.
- **A capability map describes and never prescribes.** `buildCapabilityMap`
  in `packages/core/src/pipeline/capability-map.ts` is the only place one
  country's capability rows, conditions and income peers are joined, and
  `readCapabilityMap` the only place they are sorted into above, below and
  level. Peers are the `MAP_PEER_COUNT` countries nearest in log GDP per
  capita from `diagnostics.income`, never a list. Every sentence in
  `Lexicon.capabilityMap` compares a value with a median or states a
  correlation: no string says what a country should do, and none ranks it
  among its peers. `MAP_DIMENSIONS` is all nine, and every dimension goes
  through the same call: one without conditions has an empty `conditions` and
  its page says so. Every country has the map in the ground layer, in
  English, at `/country/<ISO3>/map` (the Map tab of its English pages) and
  `/country/<ISO3>/map/<dimension id>`; a layer reaches its own reading
  through one `map` section, an index at `/<layer>/mapa` and one page per
  capability under it, because nine tabs do not fit the band and the tree
  stops at four levels. Both render `CapabilityMapIndex` and
  `CapabilityMapDimension` through a `MapReading` from
  `apps/web/src/lib/map-reading.ts`, never through a layer directly, and
  `mapCounterparts` is the only place the two readings' addresses are paired.
  A layer segment is `mapSlug` of the layer lexicon's dimension name, pinned
  by a test, so a rename there moves an address and needs a redirect
  (`/brasil/adaptacao` already has one). Which known artefact bears on which
  dimension is `ARTEFACT_SCOPES` in `packages/core/src/model/artefacts.ts`,
  kept in step with the headings of `docs/KNOWN-ARTEFACTS.md` by a test; a
  page names them by id and never lists them in copy. A fact about one
  country's row that the output does not carry is an entry in
  `COUNTRY_ROW_FACTS` in `packages/core/src/model/row-facts.ts`, for every
  country it is true of, and a lexicon holds one template per kind in
  `capabilityMap.rowFacts`, never a sentence about a country; a test holds the
  table to the pinned ILOSTAT file. The Spanish confidence word is "solidez",
  because "confianza" is Trust, and the Spanish segments are pinned in
  `es.test.ts`. In Portuguese a score is "pontuação", never "nota", and the
  confidence word is "solidez", pinned in `pt-br.test.ts`. A condition is
  compared in published units, so `readCapabilityMap` also names the
  compared conditions where lower is better and the lexicon says so. See
  D130, D133, D134, D136 and D158.
- The institution map publishes no node-link diagram. `INSTITUTION_RELATION_FAMILY`
  in `packages/core/src/model/institutions.ts` is the only place a relation verb
  is sorted into a family, and `InstitutionsView` renders every family in the
  declared order, including the empty ones. Language reaches the view as one
  `lex` prop and the vocabulary lives in `Lexicon.institutions`, never as
  `*_PT_BR` imports in a component. Never lay an institution out by hand: every
  surface derives from counts, because a country file grows. See D56, which
  supersedes the interface D54 described.
- **The drawn institution network is `/network`, and it needs a token to
  install.** `@envisioning/app` draws it. The package is closed source on GitHub
  Packages, so `.npmrc` names the scope and `pnpm install` fails with a 401
  without a `read:packages` token in `~/.npmrc`; Vercel needs the same through
  an `NPM_RC` variable. That cost is recorded in D104, which supersedes D82's
  separate deployment. The route is a leaf with its own layout and stylesheet
  import, never a node in the nav tree, because the library brings its own
  chrome. `bench institutions` projects
  `data/institutions/{ISO3}.json` into
  `data/out/institutions/{ISO3}.{lang}.json`, and
  `/network` reads that feed and `/api/institutions/{ISO3}?lang=` publishes it
  for readers outside this deployment.
  `buildInstitutionExplorer` in
  `packages/core/src/pipeline/institution-explorer.ts` is the only projection,
  and `localizeInstitutionNetwork` is the only place a country file's own prose
  becomes a language, so the ledger and the feed cannot use different words.
  Only a jurisdiction the map marks `baseline` or `pilot` is drawable, read
  from the file through `DRAWABLE_COVERAGE` and never from a list. A line
  carries a relation family and nothing else: direction and the 13 verbs stay
  in the ledger, which is still authoritative. Rerun the command after touching
  any `data/institutions/*.json`. See D82.
- **A global body lives once, in `data/institutions/global.json`.** Its id
  starts with `global.`, its level is `global`, and the validator rejects one
  in a country file. A relation between a global body and a country's
  institution is a fact about that country, so it lives in the country file;
  a relation between two global bodies lives in the ledger. `members` is the
  registry codes of the benchmarked countries that belong to the body, sourced
  once there and never as one edge per member; a programme with no membership omits the
  field. `attachGlobalInstitutions` in
  `packages/core/src/pipeline/institutions.ts` is the only place a global node
  enters a country's network: it attaches every body the country's edges name
  or that lists the country as a member, and the viewer loader, the explorer
  feed and the tests all call it. The agenda reads the country file alone,
  because its links point at institutions the country can act through. See
  D107.
- The one whole-country picture is the system matrix, computed by
  `buildInstitutionMatrix` in `packages/core/src/pipeline/institutions.ts` and
  nowhere else. Its ramp is the three fixed breaks in `MATRIX_BANDS`, on the
  count and never fitted to the data: a count is absolute, so the ramp holds
  still across family filters and across countries. It stops below lime, because
  the page spends its one accent elsewhere. See D58.
- A generation date is metadata, never prose. It renders as a dateline under
  the title, from `agenda.generated` in the lexicon, and the intro that follows
  states what a score means. Never put a date back inside a sentence. See D40.
- A repository file named in a rendered document or a page is a link, built by
  `docHref` in `packages/core/src/model/project.ts`, which also holds `REPO_URL`
  and the document constants. Never write a bare `docs/*.md` path or a GitHub
  URL by hand: a published document reaches readers with no checkout. See D40.
- The quoting contract for an automated reader is `docs/FOR-AGENTS.md`: a score
  never travels alone, and the document names the fields that must accompany it.
  `/llms.txt` is the map that points at it, generated in
  `apps/web/src/app/llms.txt/route.ts` from the registry and the current index
  and never hand-written, so a re-ingest cannot leave it stating a stale count.
  Rules go in the document, not in the route. See D59.
- Language is an interpretation layer. The ground layer stays English end to
  end: ids, registry definitions, JSON output. Translations live only in
  lexicons under `packages/core/src/i18n/`, one data file per language, and
  every lookup falls back to the registry English, so a partial lexicon renders
  complete pages. Never translate in place, and never let a rendered document
  compute a number the JSON does not carry. See D35.
- **The viewer publishes no translated edition.** It publishes one English
  benchmark and country layers beside it. A country layer is a second reading
  of one country in that country's language: its shape, its agenda, its
  institutions and its subnational spread. `COUNTRY_LAYERS` in
  `apps/web/src/lib/layers.ts` is the only place a layer is declared, and the
  href helpers, the layer nav and the language gate in
  `apps/web/src/lib/links.ts` all read it. Brazil's layer is the static
  folder `/brasil`, named for its registry slug. The 17 Latin American
  countries scored on all nine dimensions read in Spanish (es-419), and Spain
  reads through `es-ES`, a thin override of that base (`withOverride` in
  `packages/core/src/i18n/override.ts`). Portugal, Angola, Mozambique and
  Guinea-Bissau read through `pt-PT`, an override of the Brazilian base, and
  ship together: Portugal never ships without the other three (D165). All of
  them go through one dynamic `[layer]` route that serves
  every registry entry without a folder: an overview computed from the
  published files, the agenda and the map, and nothing hand-written about the
  country. Add a layer as a registry entry, never as a copied folder. A
  lexicon written for some layers names them in `layerCountries`; the agenda
  command renders only those, and `layers.ts` checks the two lists agree at
  load. The map pages of every layer, and the ground layer's English map,
  render the shared components in `apps/web/src/components/layer/` through
  `mapWords` in `words.ts`. See D134, D136, D162 and D165. Never add a
  language switch, never branch on `Accept-Language`, never honour a `?lang=`
  on a ground-layer page, and never put a layer in the primary nav: a layer
  serves one country's audience and is reached from that country's pages. A
  lexicon that renders a country with no page behind it is not published, so
  it does not reach the feed or the sitemap either. See D69. The words
  around a layer page, the document's `lang`, the header, the footer, the
  search palette and the objection dialog, read the layer's language from
  the path through `pathLang` and `chromeWords` in
  `apps/web/src/lib/chrome.ts`; a language with no chrome words keeps the
  English chrome whole, and the contact form stays English (D71). See D158.
- The viewer has one inbox. `/contact` is the only page that carries a form for
  writing to the project, `/api/contact` is the only route that sends one, and
  every invitation to get in touch links there with a topic in the query string.
  The route stores nothing: it validates `ContactSubmission` from
  `packages/core/src/model/contact.ts` and forwards the lead to
  core.envisioning.com through `apps/web/src/lib/core-api.ts`, which signs every
  request with `INTERNAL_REQUEST_SECRET`. Never call Core with a bare fetch.
  Never send `sourcePage`, because Core answers 500 when it is present, and
  never send an empty `title`, because Core rejects a blank one. Support is a
  page per layer: `/support` on the ground layer, `/brasil/apoie` inside
  Brazil's, both declared through `LayerSectionId`. See D71.
- **Navigation is one tree.** `apps/web/src/lib/nav.ts` holds it and `navRows`
  resolves it against the path. Nothing else in the viewer draws navigation,
  and no page or layout renders a nav of its own. The tree is four deep and
  never more: the sections, the country you are in, which reading of it, then
  the pages of that reading. `HeaderNav` draws the sections and `SectionTabs`
  draws one contextual band beneath them: any country/reading context and the
  deepest page set share that band. Never stack subnav rows instead. A country
  layer is a reading beside the English one, never a level under its pages, and
  both readings share one crumb joined by a middot, because they are alternatives
  rather than steps. **There are five sections and adding a sixth is a decision,
  not a page.** The sections are Countries, Capabilities, Findings, Method and
  About, in the order the story reads (D208). A new page joins the
  section that already answers its reader's question: `COUNTRY_INDEX_PAGES`,
  `FINDINGS_PAGES`, `METHOD_PAGES`, `PARTICIPATE_PAGES` (tabs under About) or
  `ABOUT_PAGES`, all in the same file, and goes in the section's menu only if a
  reader starts there.
  Countries resolves its row from the path because 135 countries will not fit in
  a control, and before the path names one it offers the cross-country readings
  instead; Capabilities, Findings, Method and About list theirs. See D80 and D208.
  Both bands render above every layout that could
  read a file, so which surfaces a country has comes from a registry and never
  from the filesystem: `hasLocalDestination` and `INSTITUTION_MAPS`, both in
  `apps/web/src/lib/layers.ts`. Keep `INSTITUTION_MAPS` in step with
  `data/institutions/*.json`. A new top-level page needs a node in the tree or
  it lights nothing. See D73.
- **One registry declares the ways to take part.**
  `packages/core/src/model/contribute.ts` holds every way in, each with what it
  needs, who brings it, how much work it is and what it changes in the published
  benchmark. `ContributionList` renders it, `contributionHref` in `links.ts`
  addresses it, and no entry asks for money, because Envisioning funds the
  project itself (D164). Never write a list of ways to help into a page. Taking part is
  `PARTICIPATE_PAGES` in the nav tree, holding `/support`, `/gaps`,
  `/objections` and `/contact` as tabs under About (D208): a page that asks for help and sits in no
  navigation is not published. `/gaps` is a second reading of the indicator
  registry and never a second list of gaps. See D78.
- **The thesis argues, the about page describes, and neither restates the
  other.** `/thesis` owns the claim and draws how far the data supports it.
  `/about` owns the object: size, date, refusals, known failures and how to
  argue with it. The front page tells the story in four parts (D208) and carries one module per section of the site, each
  a sentence, a live number and one link out, and no module reprints a list that
  has a page of its own. Every number in those three pages is computed:
  `readWealthTracking` in `apps/web/src/lib/wealth.ts` is the only place the GDP
  correlation column is summarised, and all three read it. Never type a
  correlation, a count or a dimension name into that copy by hand. See D75.
  The one-factor test is read the same way: `readFactorTest` in
  `apps/web/src/lib/factor.ts` turns `diagnostics.factorStructure` into the
  sentences the thesis, the diagnostics and the front page print, and the
  reading of the factor's correlation with income moves with
  `FACTOR_INCOME_BANDS`, never with fixed prose. `bench diagnose` also writes
  `data/out/factor-history.json` from git, one row per committed dataset
  release; past rows come from the committed output and are never rescored.
  See D137. What is left after income is read the same way:
  `readResidualStructure` in `apps/web/src/lib/residual.ts` turns
  `diagnostics.residualStructure` into the sentences on the thesis, the
  diagnostics and the front page, and each verdict is the reading
  `residual-structure.ts` computed under rules D138 fixed before the first
  run. The structure carries statistics over countries and never a country's
  residual or name, because per-country residuals stay offline under D65.
  Changing a reading rule is a new decision.
- The World Bank fetch is described once, in
  `packages/core/src/model/sources.ts`: the API base, the database ids, the
  first year, the route labels and the request builder. `pipeline/ingest.ts`
  builds its calls from it and the `/sources` page prints the same call back.
  Never write the API shape a second time, and keep `WB_DATABASES` and the trap
  table below in step. See D49.
- Every URL shape the viewer writes lives in `apps/web/src/lib/links.ts`, one
  helper per kind of thing. Never build `/country/...`, `/agenda/...`,
  `/indicators#...`, `/patterns/...`, `/limits` or `/decisions` inline in a
  component. The patterns filters are part of that contract:
  `readPatternFilters` parses the query string and `patternsHref` builds it, and
  the server page and the client view both use them, so the address is read
  where it is written. See D46.
- The comparison at `/compare` holds one reference country plus at most three
  others, and the selection is the address. `compareHref` and
  `readCompareCodes` in `apps/web/src/lib/links.ts` are the only place that
  shape is written or parsed, `COMPARE_MAX` is the cap, and the page redirects
  to the canonical hyphen form before it draws anything. The first code is the
  reference: it keeps the filled shape and every other column is a distance
  from it. Never stack four shapes on one radar, and never put a combination in
  the sitemap. See D70.
- A decision id or an artefact id written in a document is a link. The markdown
  renderer turns a bare `D47` or `A10` into a link to `/decisions#D47` or
  `/limits#A10`, so write the bare id and never hand a URL to it.
- `docs/KNOWN-ARTEFACTS.md` states what is wrong now, not what we used to think.
  Never write edit history into it: no "was high, now medium", no "rewritten on
  this date", no account of a realization. Refresh the numbers against the
  current dataset and name the run a figure comes from where it is not the
  current one. The history belongs in `docs/DECISIONS.md` and in git.
- Every Delphi surface in the viewer gates on `isEvidential` before rendering
  anything from a run, and on `isPanel` before calling anything a panel. A
  non-panel run renders as "session estimate". The shared caveat is
  `PanelProvenanceNote` in `apps/web/src/components/ui.tsx`.
- `docs/KNOWN-ARTEFACTS.md` renders at `/limits` and `docs/DECISIONS.md` at
  `/decisions`, both through the markdown-subset renderer in
  `apps/web/src/lib/markdown.tsx`, and both files are listed in
  `apps/web/runtime-files.mjs`. A new doc rendered by a page needs the same
  entry there, or the deployed page silently shows its empty state.
- A decision's falsification clause is labelled `**Overturned by.**`. The
  `/objections` page lifts that clause out of every entry, so a differently
  named label drops the decision off the page and nothing errors. See D50.
- Two sessions appending to `docs/DECISIONS.md` collide. Read the highest number
  in the file immediately before you write, and re-check it after: a concurrent
  session can take your number, or rewrite the file from a stale copy and drop
  your entry entirely. D39 is an unused number for that reason. The same hazard
  applies to any append-only file in `docs/`.
- A decision in `docs/DECISIONS.md` is the contract. If you are about to break
  one, supersede it there in the same change, with the evidence that overturned
  it. Silent divergence is how this falls apart.

## World Bank API traps

The v2 API needs `&source=<id>` for anything outside World Development
Indicators, and silently answers "indicator not found" without it. The ids the
registry uses are declared in `WB_DATABASES` in
`packages/core/src/model/sources.ts`, which the `/sources` page renders. This
table adds the traps that are not in the code.

| Family | Source id | Note |
| --- | --- | --- |
| World Development Indicators | 2 | default, no `source` param needed |
| Doing Business | 1 | discontinued, frozen at 2019, codes differ from the old WDI names |
| Worldwide Governance Indicators | 3 | codes are prefixed: `GOV_WGI_GE.EST`, not `GE.EST` |
| Human Capital Index | 63 | last full round 2020 |
| Economic Fitness 2 | 70 | `EF.EFM.UNIV.XD` |

Find a series by name instead of guessing a code: `pnpm bench probe --search
"long.term unemploy"` reads the World Bank's own catalogue of about 30,000
series and prints the database each one needs. A name that is absent there is
absent from the API at every id, which is how a gap gets closed as unfillable
rather than untried.

The API answers an unknown or archived code with HTTP 200 and a message block,
not an error status. `pnpm bench probe` reads that block and says the code is
unknown, so a stalled request and a dead code never read the same.

`IC.BRE.*`, B-READY, is the Doing Business successor and it is in World
Development Indicators, database 2. Its 2025 round covers 82 of the 135.
D167 and D171 score the third pillar of four topics (`IC.BRE.BE.P3`,
`IT.P3`, `DR.P3`, `US.P3`) in place of four Doing Business rows, and D173
adds `BI.P3` to Experimentation as a new row. Every B-READY series is a
0 to 100 score: there is no day, hour or procedure count, so
`business_start_procedures` has no successor. `BI.P3` keeps its zeros: a 0
there is the handbook's "no practice" mark, a value, not a placeholder.

Other traps found the hard way:

- Doing Business publishes "starting a business: time" only split by sex
  (`IC.REG.DURS.MA.DY`), and "getting electricity: time" only as a rescaled
  score (`IC.ELC.TIME.DFRN`), never as raw days.
- Trademarks are `IP.TMK.RSCT`, not `IP.TMK.RESD`.
- Long-term unemployment (`SL.UEM.LTRM.ZS`) is listed in the catalogue under
  "WDI Database Archives", source 57, and the API refuses the code from that
  source. It is not fetchable. The ILOSTAT adapter fills the row instead
  (D120).
- Verify a new series against every country before adding it to the
  registry. A code that resolves for Brazil can be empty for Singapore.

## MCP server

`apps/web/src/app/mcp/route.ts` is a public read-only MCP server at
`https://ncb.envisioning.com/mcp`, over the same files the viewer reads. Its
tools carry the quoting contract (`docs/FOR-AGENTS.md`): every score leaves with
its confidence, band, indicator count, coverage flag and the limits that apply,
and no tool ranks countries or averages the dimensions. Keep it that way when
you add a tool.

- `apps/web/src/lib/mcp-server.ts` is the transport, copied from envisioning/www
  `lib/mcp-server.ts`. Keep the copies in step. It takes `z` from `@ncb/core`,
  which re-exports it, because the web app cannot add packages while the
  GitHub Packages install returns 401.
- POST is limited to 60 requests a minute per IP, per server instance
  (`apps/web/src/lib/rate-limit.ts`).
- `apps/web/src/lib/mcp-card.ts` holds the name, version and description once.
  It is served at `/.well-known/mcp.json` and
  `/.well-known/mcp/server-card.json`, and it is the server.json in the official
  MCP registry as `com.envisioning/ncb`. Ownership is proved by the DNS TXT
  record on envisioning.com; the private key is in the login keychain as
  `mcp-registry-envisioning`. After a change to the tools, raise the version,
  deploy, then publish: save the live `/.well-known/mcp.json` as `server.json`,
  run `mcp-publisher login dns --domain envisioning.com --private-key <key>` and
  `mcp-publisher publish`.

## Deployment

### Cloudflare Worker (moving here, core#331)

The viewer also deploys to the Cloudflare Worker `ncb` on the Envisioning
account through the OpenNext Cloudflare adapter (`@opennextjs/cloudflare`):
https://ncb.envisioning.workers.dev. ncb.envisioning.com moves to the Worker
when its custom domain is added to `apps/web/wrangler.jsonc` and the Vercel
DNS record is deleted (core#331 holds the rollback record). Until then Vercel,
below, serves production.

- Deploy: `pnpm --filter @ncb/web run deploy` from a clean clone. It builds
  `@ncb/core`, runs the OpenNext build, copies the runtime files and runs
  `wrangler deploy`. `pnpm --filter @ncb/web run preview` runs the same build
  locally. `.github/workflows/deploy-worker.yml` deploys every push to `main`, one
  deploy at a time, with the org secret `CLOUDFLARE_API_TOKEN` and the org
  variable `CLOUDFLARE_ACCOUNT_ID`. `workflow_dispatch` on `main` redeploys.
- The build stops when a `.env`, `.env.local`, `.env.production` or
  `.env.production.local` exists in `apps/web` or the repo root
  (`apps/web/scripts/check-no-env.mjs`): the OpenNext build copies them into
  the Worker. Secrets go in `wrangler secret`:
  `apps/web/scripts/cf-secrets.sh <env-file>` copies the names it lists
  without printing them. Non-secret vars are in `vars` in `wrangler.jsonc`;
  the `NEXT_PUBLIC_*` values are also set at build time in the `cf:build`
  script, because client code reads them then.
- A Worker has no disk. `apps/web/runtime-files.mjs` lists every repository
  file the viewer reads at request time. `next.config.ts` turns it into
  `outputFileTracingIncludes` for Vercel, and
  `apps/web/scripts/copy-runtime-files.mjs` copies the same files into the
  Worker's static assets under `/_files/`, with a `manifest.json` of each
  directory. Read every repository file through `apps/web/src/lib/files.ts`
  (`readRepoText`, `readRepoBytes`, `listRepoDir`), never `node:fs`: it reads
  the disk on Node and the ASSETS binding on the Worker. A new file a page
  reads goes in `runtime-files.mjs`, or the page shows its empty state on
  both hosts.
- The objection ledger (`POST /api/challenge/...`) appends to
  `data/disputes`. The Worker cannot write files, so there it answers 503.
- `apps/web/worker.js` is the Worker entry. It wraps the OpenNext handler and
  lets Cloudflare keep every 200 page for a day (`cache` in `wrangler.jsonc`),
  keyed by path, query and Worker version, so a deploy empties the cache.
  `Cf-Cache-Status: HIT` means the Worker did not run. A page must not depend
  on a cookie, a header or the reader's country: everybody gets the same copy.
  A route that must run every time goes in `cacheable()`.
- `worker.js` logs every 5xx and 1% of the other requests that reach it.
  Request logs per invocation are off, because logs are billed by volume.
- The adapter needs Next >= 16.4.5. Bump Next and the adapter together.

### Vercel

The viewer deploys to Vercel under the `ev-io` scope, project
`national-capability-benchmark`, with **Root Directory set to `apps/web`**. The
build command is `pnpm --filter @ncb/core build && next build`, because the app
imports the core package from `dist`.

Two traps, both of which cost a failed deploy once:

- With Root Directory at the repository root, Vercel reports "No Next.js version
  detected". The Next builder needs the directory holding the app's
  `package.json`, and `apps/web/vercel.json` is the config it reads.
- The viewer loads its data from `data/out` at request time, through paths no
  bundler can see. `outputFileTracingIncludes` in `apps/web/next.config.ts`
  ships the files `apps/web/runtime-files.mjs` lists, and
  `apps/web/src/lib/files.ts` resolves the repository root by trying
  candidates and taking the first with an index. A tracing miss is silent:
  every page renders its empty state and nothing errors.

After every push to `main`, check that the production deploy went through:
`gh api repos/envisioning/national-capability-benchmark/commits/<sha>/status`
reports the Vercel context, and `vercel ls national-capability-benchmark
--scope ev-io` lists the runs. A failed deploy is silent: the site keeps
serving the last good build, and in September 2026 it served one 22 days old
because `NPM_RC` was never set after D104 made the install need a token. The
Quality workflow fails at the same step for the same reason until the package
grants this repository read access.

Until `NPM_RC` is set, publish from a machine whose `~/.npmrc` can read the
package: `vercel build --prod && vercel deploy --prebuilt --prod --scope ev-io`
from the repository root, after a one-time `vercel link` and `vercel pull`.
The build runs the same changelog check and command as Vercel's. Check the
live `/changelog` for the new version afterwards.

When the token in `~/.npmrc` returns 401, use the `gh` token instead. It needs
the `read:packages` scope once: `gh auth refresh -h github.com -s
read:packages`, which MZ runs because it opens a browser. Then export a user
config that exists only in memory, in the same shell as the install and the
build:

```
export NPM_CONFIG_USERCONFIG=<(printf '@envisioning:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=%s\n' "$(gh auth token)")
pnpm install --frozen-lockfile
vercel build --prod --scope ev-io
```

The token is never written to disk. Run `vercel deploy --prebuilt --prod
--scope ev-io` from the repository root. Run from any other directory, the
CLI asks which project to use; cancel it. Run `pnpm build` before `pnpm
typecheck`: the typecheck reads `@ncb/core` from `dist`, and a stale `dist`
reports exports as missing although the source has them.

Data is committed, so a deploy ships whatever `data/out` held at the last commit.
Refreshing the site means running `pnpm bench all`, committing the output and
deploying again.

## Build order

Do not run `pnpm build` while `next dev` is running: both write `apps/web/.next`
and the production build leaves the dev server serving pages with no CSS. Stop
the dev server, or `rm -rf apps/web/.next` and restart it.

When somebody else is using the dev server, build into your own directory
instead: `NEXT_DIST_DIR=.next-$$ pnpm build`. The `$$` is the shell PID, so two
agents never pick the same name. That build rewrites two files to point at
whichever directory it used, so check both afterwards and revert the churn
before committing: `apps/web/tsconfig.json` gains a types path, and
`apps/web/next-env.d.ts` repoints its route-types reference. Both must name
`.next` on `main`, because that is where a normal build writes. `next dev`
repoints `next-env.d.ts` too, to `.next/dev/types`; the committed form is the
build's, `./.next/types/routes.d.ts` and `./.next/types/root-params.d.ts`.

Two `next build` runs at once destroy each other, which is why that directory
name carries a PID. A fixed name collides: the second agent writes into the
first agent's directory, or deletes it, while the first build still runs. The
errors that follow name real files and mean nothing. The webpack cache reports
`ENOENT` on a pack file, and `next build` dies with `require is not defined in
ES module scope` inside a generated `pages/_document.js`. The code is correct.
Do not debug those errors.

Check for a running build before you start one:

```
ps aux | grep "[n]ext build"
```

`.gitignore` covers `.next-*`. Delete your directory when the build finishes.
Never `rm -rf` a directory that another build writes.


`apps/web` imports `@ncb/core` from `dist`, not from source. Run
`pnpm --filter @ncb/core build` before building the web app on its own.
`pnpm build` already does this in the right order.

`@ncb/core` has two entries. `@ncb/core` is browser-safe and is what client
components import. `@ncb/core/node` adds the filesystem, network and model
provider code and may only be imported from server components and the CLI. A
single `node:` import reaching the browser graph fails the production build at
bundle time, not at typecheck, so the compiler will not warn you.

Table columns carry render functions, so any component defining them has to be a
client component. Pages load data on the server and pass plain JSON to a client
view in `apps/web/src/components/views/`. Defining columns inside a server
component builds in dev and fails on `next build`.

## Delphi

Full contract in `docs/PANEL.md`. In short: panelists are model plus stance. Stances are fixed analytical priors so
disagreement has a reason behind it. Models come from `NCB_PANEL` and route
through the Vercel AI Gateway, so one `AI_GATEWAY_API_KEY` covers every vendor.

Without a key the CLI falls back to `MockProvider`, a deterministic offline
panelist. Mock runs are written with `provenance: "mock"` and model `"mock"`;
the report and the viewer both refuse to present them as evidence.

Do not add a cheap model to widen the panel. `pnpm bench cost` puts a full run in
single-digit dollars, so cost is not the constraint — see D13.

`data/delphi/latest.json` points at a one-vendor in-session panel on dataset
10.1.1 (D154, D155), three Claude panelists over all 1,215 cells: the
2026-11-02 run with Anticipation and Experimentation rerun on 2026-11-03
(D182) and Agency, Trust and Shared purpose on 2026-11-04 (D188). A multi-vendor or gateway run on the same dataset supersedes it. When
a release changes the briefs of some dimensions only, rerun those with
`bench delphi --in-session <dir> --dimensions a,b` and merge the cells into
the active run for those dimensions alone. The older files
in `data/delphi` are anchored to older frames and stay research notes. When
you run a panel in session, check each batch for missingEvidence lists copied
across countries before you merge it: see `docs/PANELIST-BRIEF.md`.

## Brand

The viewer follows the Envisioning brand system, published at
https://envisioning.com/about/brand and https://envisioning.com/about/brand/octa.

Inside Envisioning, the working guide is `DESIGN.md` and `VOICE.md` in the
`envisioning.com` repository, and that repository's `app/global.css` is the
source of truth for color values. Do not sample colors from the SwiftUI package
(different radius scale), from the Signals site (a deliberately different warm
palette), or from the visualization library (an OKLCH system with a blue
accent). Outside contributors should treat `apps/web/src/app/globals.css` here
as the reference, and see NOTICE.md before reusing the brand.

- Tokens live in `apps/web/src/app/globals.css` as a Tailwind v4 `@theme` block
  plus light and dark `:root` blocks. Mirror the upstream values, do not invent.
- Typefaces are self-hosted in `apps/web/src/app/fonts`: `InterVariable.woff2`,
  `InterVariable-Italic.woff2`, `EnvisioningOcta-VF.woff2`. Copied from
  `envisioning.com/app/fonts`. Re-copy if upstream updates them.
- Octa is display only and rare: the wordmark, and one hero title on the front
  page. Every other page title is Inter, through `PageTitle`. `HeroTitle` in
  `apps/web/src/components/ui.tsx` is the only Octa title on the site, and it
  is larger than a page title because a display face needs the size to earn its
  place. Never body, labels, tables or anything under 18px. Set it with
  `font-variation-settings` so the width axis travels, never with `font-weight`
  alone, and hold `wdth` at 100 across the whole layout. See D79.
- **There is one button, one field and one filter control.** `Button`,
  `ButtonLink`, `buttonClass`, `fieldClass` and `controlClass`, all in
  `apps/web/src/components/ui.tsx`, hold every geometry: a button is 40px tall
  (32px at `size="sm"`) with a 12px medium label, a form field is 40px with body
  type because a reader writes prose into it, and a filter control is 32px with
  label type so it lines up with a small button beside it. Never hand-roll a
  `px-3 py-2 rounded-md` control in a page or a view. `accent` is the one loud
  variant, so a page carries at most one. See D81.
- Panels are `Card` in the same file, at `rounded-lg` over a 1px rule. **The
  viewer publishes no shadows.** envisioning.com's four-tier shadow scale is a
  deliberate omission here: under a dense table of scores an elevation reads as
  chrome, and the rule already separates the panel from the page. Two panels in
  `EvidenceList` and `CheckList` keep their hand-written classes because the
  `:has()` rules in `globals.css` select on them. See D81.
- Navigation carries label type, `text-xs`, at all three levels. There is no
  `text-sm` on the site. envisioning.com's own nav uses 14px; NCB does not,
  because its header draws sections, a crumb trail and a tab strip in one stack,
  and the lime underline says where the reader is. See D81.
- The front page opens on `hero-band`, the site's one dark surface above the
  footer, and it is flat. A band spans the window through `full-bleed` and
  supplies its own `max-w-6xl` container, the way envisioning.com draws a
  section: `main` is a centred container, so a band that only sits inside it
  reads as a card. `html, body { overflow-x: clip }` absorbs the scrollbar
  overshoot `100vw` causes, and `clip` is required over `hidden` because
  `hidden` would make the element a scroll container and break any future
  sticky chrome. Never put a second dark band on a page. See D81.
- The dot motif is `DotField` in `apps/web/src/components/DotField.tsx`. The
  geometry is envisioning.com's `lib/design/dot-motif.ts` and the wave grid
  that reads it: 36px spacing, a 1.5px centre, a 2.5px to 10px bubble, a
  3200ms breath along a diagonal phase. It breathes on a canvas only when the
  reader allows motion and the band is on screen; the server and a
  reduced-motion reader get one still SVG frame, and the canvas's first frame
  is that frame, because both read `phaseAt`. Change the geometry in one place
  and both drawings follow. The alphas are not the parent's: ambient 0.03 and
  centre 0.12, because on the hero band the parent's opaque centre is a white
  pinprick every 36px. Atmosphere is felt, not seen: if you can count the dots
  before you have read the sentence over them, they are too loud. It is
  atmosphere and never data. Every distribution on this site is a `FlagField`,
  where a bubble means confidence and a position means a score, so never put a
  `DotField` where a reader could take it for one. See D81 and D112.
- A section opens its own pages from the header, and it is one control and not
  two: `SectionMenu` in `apps/web/src/components/SiteNav.tsx` is the section
  link, opens its panel on hover, and navigates on click. It reads
  `sectionMenuEntries` in `apps/web/src/lib/nav.ts`, which is the same level of
  the same tree the tab strip reads. Never give a menu its own list: a node
  that owes a menu something different than it owes the walk declares
  `menuChildren`. Countries, Method and About do: their menus, and so the
  footer, list the pages a reader starts from, and the rest stay tabs (D208).
  The panel's top
  offset is padding on the panel and never a margin, or the pointer falls
  through the gap; it closes on pointer-out after a beat, on Escape with focus
  back on the link, and on a route change, and ArrowDown opens it for a
  keyboard. The header is sticky and the tab strip sits inside the `header`
  element so both bands stick as one, which is also what keeps the embed rule
  in `globals.css` pointing at one element. See D85.
- The footer is the tree too. `FOOTER_NAV_GROUPS` in
  `apps/web/src/lib/nav.ts` is derived from `NAV_TREE`, one column per section,
  and the column count is derived from the groups. Never hand-write a footer
  column, a group label or a grid width: all three are facts about the tree,
  and a footer that states them itself goes stale silently, which is how
  Capabilities came to open nine pages in the header and offer one at the foot
  of the page. See D88.
- The homepage's FlagHistogram carries each country's nine scores into the
  shared `FlagFieldPoint`, and `CountryCard` renders that shape as a compact
  radar when a flag is hovered. The radar is passive, because the flag remains
  the link, and loads through `next/dynamic` only when a hover card needs it.
  The Countries menu stays a navigation menu: it has no data preview. See
  D95, which supersedes D87.
- Navigation hangs from one edge. The sections sit right from `md` up, so the
  crumb trail and the tab strip are `md:justify-end` as well and the reader
  tracks one column down. Below `md` the sections fold into the sheet, there is
  no right edge to agree with, and all three read from the left. See D81.
- Every 0 to 100 score renders through `Score` in `apps/web/src/components/ui.tsx`,
  banded by `packages/core/src/pipeline/bands.ts`. Never render a score as a bare
  number or invent a per-table treatment. See D18.
- Components that go inside a table render inline content only. `DataTable` owns
  the `<td>`, so a component that emits one as well produces `<td><td>`. React
  reports it as a nesting error, hydration fails, and the table silently stops
  sorting while still looking correct. Check the browser console after touching
  any cell component.
- Tables are `DataTable` from `apps/web/src/components/DataTable.tsx`, a client
  component with sortable headers. Numeric columns open descending, text columns
  ascending, and cells with no data always sort last in both directions. Give a
  column a `sort` accessor to make it sortable and omit it for prose columns.
- Type scale: page title `text-3xl sm:text-4xl font-light`, section header
  `text-2xl sm:text-3xl font-light`, prose heading `text-xl font-medium
  tracking-tight`, body `text-lg leading-relaxed` (18px), labels and table text
  `text-xs font-medium`. There is no eyebrow: no uppercase kicker above a title
  and no `Eyebrow` component, and `pnpm design:check` warns on `uppercase`
  (D201). There is
  no `text-sm` in the scale.
- Titles are `font-light` (300). The quietness is deliberate: the lime carries
  the visual weight.
- Lime is used confidently but rarely. It appears on the radar fill and on the
  `Highlight` marker, at most one per page. Score cells use a neutral ink ramp
  on purpose, because a full table of lime would break that rule.
- No emoji, with one exception: the country flag. It renders through `Flag` and
  `CountryLabel` in `apps/web/src/components/ui.tsx`, which derive it from the
  `iso2` code in the country registry. Never write a flag character into a page
  or a data file. Every other emoji stays out.
- No gradients, no colored shadows, no backdrop-blur.
- **The glyph is the same size in every Envisioning icon.** `GLYPH_SCALE` in
  `scripts/generate-favicons.mjs` is 0.4667, which is what envisioning.com
  draws: 84px of mark in a 180px tile, matched to the pixel by
  envisioning-core. Colours and corner radius are each site's own; the glyph
  fraction is not, because a row of Envisioning tabs at different scales stops
  reading as one family. `PADDING` derives from it and is never set by hand.
  **The source SVG must be cropped tight to the mark**, which
  `apps/web/public/brand/envisioning-mark.svg` is. The generator scales the
  viewBox to fill the inner box, so padding inside the viewBox shrinks the mark
  on the tile and the constant stops describing what comes out. Signals shipped
  a 44x44 viewBox with the mark at 65% of it, and raising its padding made the
  mark smaller.
  Check a change with `pnpm icons:measure <file>`, which reports what a file
  actually contains and works on any site's icons. Read the 180px and 512px
  rows: below about 64px the mark is a few pixels of antialiasing and measures
  low whatever was drawn.
- The favicon set is generated, never hand-drawn. `scripts/generate-favicons.mjs`
  reads `apps/web/public/brand/envisioning-mark.svg`, composes it on a rounded
  near-black tile in lime, and writes `icon.png`, `apple-icon.png` and
  `favicon.ico` into `apps/web/src/app`, plus the PNG sizes and
  `manifest.webmanifest` into `apps/web/public`. It is the same generator the
  other Envisioning sites use, so keep the padding, radius and colours in step
  with them. The outputs are committed and `sharp` is a devDependency of the
  repository root, so no deploy rasterises anything. The mark SVG carries the
  same geometry as `EnvisioningMark` in `apps/web/src/components`: change one and
  change the other, then run `pnpm icons`.
- Icons come from `apps/web/src/components/Icon.tsx`, which holds Lucide path
  data copied in rather than installed. Add a new one by copying its path from
  lucide.dev into that file. One icon per concept, reused everywhere that
  concept appears, and always beside the words it marks. An icon is a second
  encoding and never the only one, so it is `aria-hidden` and the text carries
  the meaning.

### Copy rules that bite

`VOICE.md` is authoritative for text and beats `DESIGN.md` where they disagree.

- Sentence case everywhere, including headings and feature names.
- Headings must be statements that could be true or false, never stacked noun
  phrases. "Two dimensions do not survive without wealth-correlated data", not
  "Wealth sensitivity".
- A heading is short, plain and obvious. Aim for six words. Say what the section
  holds, not what the project believes about it. "How much of this is income?",
  never "The claim is that capability is not simply wealth". Cut every
  aphorism: a heading that reads as a maxim is the loudest AI tell on the page.
  A question is allowed when it is the question the section answers. See D79.
- A sentence that only names two pages and joins them with "and" is filler.
  "About says what it is made of and what it refuses to do, and contact reaches
  a person" tells a reader nothing they could act on. Say what the page holds
  and link the words a reader would look for. See D79.
- **Never put an internal fact in reader copy.** "One inbox for the whole
  project", "one registry", "a single source of truth" are contracts between
  agents, and a reader did not ask how many inboxes exist. They belong in this
  file and in the decision log. See D79.
- **Never reassure.** "A person reads it and replies" invites the suspicion it
  denies, and promises something the page cannot keep. State what happens, once:
  "Nothing you write here is published." See D79.
- Three short sentences in a row is the rhythm of generated text, whatever the
  words are. Vary the length or cut to one. See D79.
- **The project describes itself by what it measures, never by what it refuses
  to be.** The footer line, the metadata description and the social card all
  say the same positive thing, and none of them leads with a count or the word
  ranking. The refusals have a home on `/about`, which is the page whose job is
  to hold them. See D79.
- **No em dashes or en dashes in rendered copy.** This repo's internal docs still
  use them; the viewer must not.
- The "X, not Y" inversion is capped at one per page. VOICE.md calls it the most
  recognizable AI-copy signature. Grep for `, not ` and `rather than` before
  shipping copy changes.
- American spelling in the viewer: normalize, judgment, labeled. The `docs/` and
  `packages/core` comments use British spelling and are internal, so the two
  conventions coexist by design.
- Numbers one to nine spelled out in prose, numerals from 10 and for every
  measurement.
- Run human-facing copy through the `humanizer` skill before shipping.
