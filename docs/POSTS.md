# Posts

How an agent writes an NCB post. A post is a dated explainer: one question, a
short answer, the cases that make the answer, and why each case happens, read
from the rows of the score. Posts are the way into the data for a reader who
will not read a table. Every number in a post comes from the data. See D195.

## The rules

1. **One question, in the reader's words.** "Does capability just mirror
   wealth?", not "Income residual analysis".
2. **The facts come from a command.** `pnpm bench post <kind>` prints every
   number the post may use, from the committed output. The agent never reads a
   number off a page or from memory.
3. **Every number in the prose is a number the post stores.** `pnpm bench
   validate` fails a post whose prose prints a number its blocks, its
   `figures` or its tags do not hold. Round only as the stored value rounds.
4. **Why is the rows.** A score is the mean of its rows, so a gap splits into
   each row's distance from the comparison, divided by the rows counted. The
   `why` sentence names the rows that carry the gap and their values. It says
   what the rows show. It never guesses a cause the data does not hold
   ("because of oil", "because of policy").
5. **Describe, never prescribe.** No sentence says what a country should do
   (D130). The one place a post interprets is its meaning (rule 11).
6. **A score never travels alone.** The page prints confidence beside every
   score. Cases with thin evidence are not selected (D192).
7. **The selection is a rule.** The command picks the cases. The agent does
   not add, drop or reorder them. A known artefact that names a country on a
   capability removes that case.
8. **A post is a closed edition.** It stores the dataset version and never
   changes when the data does. A correction is a new post that links the old
   one.
9. **Short, and a chart first (D201).** A country post opens on its
   `profile`, a capability post on its `spread`. Title 12 words, dek 30,
   each why 40, one closing text 45, 200 words in all. No prose before the
   first chart. A why says what the rows mean in their own units ("two
   procedures", "4.8% of GDP"); it never walks the points each row adds,
   because the waterfall draws them. `bench validate` holds all of this
   (`shapeProblems`).
10. **Copy rules.** The viewer's copy rules in `AGENTS.md` apply: sentence case,
   no dashes, numbers one to nine spelled out, no reassurance. Run the prose
   through the humanizer.
11. **Say what it means.** Every post sets `meaning`: one or two sentences,
   at most 60 words, on what the exception shows the rest of the world. Read
   it from the charts, above all the twin: what the case shows is possible,
   or separate, at a given income. It interprets for every reader and never
   tells the subject what to do; `bench validate` fails "should", "must",
   "needs to" and the like there (D212).

## Writing one

1. `pnpm bench post income-gaps > /tmp/facts.json` (or another kind).
2. Write `data/posts/<date>-<slug>.json` against `PostFile` in
   `packages/core/src/model/posts.ts`: open on the facts' `profile` (country)
   or `spread` (capability) block, copied unchanged. Copy each case into a
   `gap` block unchanged with one `why`, then the pair, then at most one
   closing `text` that says what the charts add up to. Put any other quoted
   number in `figures` with a name. Set
   `lead`: the one figure the dek turns on, as printed (`+53.8`, `0.87`,
   `54.5%`), and a caption that says what it counts. The number rule checks
   both (D198). Write `meaning` last, after the charts are in (rule 11).
   A country post's facts carry a `pair`: the subject and its twin, the
   income peer furthest from it on the widest case. Copy it unchanged into a
   `pair` block after the cases and write one `why`: the two incomes, the two
   scores and the two or three rows they sit furthest apart on, with both
   values. Say what separates them; never say what the subject should do
   (D200).
3. Tags: every country, capability and the two leading driver rows of each
   case. The tags make `/findings?country=VNM` and the other filters work.
4. `pnpm bench validate`, then `pnpm typecheck`.
5. Commit with the post's title in the message. The post goes live on the next
   deploy of `main`.

## Blocks

A post is drawn from a fixed set of blocks, each answering one question a
reader asks. `/findings/blocks` draws every one from a published post and is the
reference: a block that is not on that page is not part of the set (D197).

| Block | Answers | Drawn by |
| --- | --- | --- |
| Lead number | What is the answer, in one figure? | `PostTop` and `LeadFigure`, in the page's one dark band |
| Heading | Which side of the story am I reading? | `PostArticle` |
| Profile | Where is this country ahead, level or behind, across all nine? | `ProfileChart`, first in a country post |
| Spread | How closely does this capability follow income? | `SpreadChart`, first in a capability post |
| Closing line | So what? | `PostArticle`, once, last |
| What it means | What does this exception show the rest of the world? | `PostArticle`, from `meaning`, after the reading (D212) |
| Field strip | Where does this country sit among countries as rich as it? | `PeerField` (the shared `FlagField`) |
| Waterfall | Why is the gap there? | `GapWaterfall` |
| Twin | If not income, then what? | `PairBlock` and `PairRows`, once in a country post; each dot and each end of the line prints its value (D212) |
| Same rows elsewhere | Is this one country's story, or a pattern? | `RowEchoes`, at the foot of every post, drawn from published posts |
| Post card | Which post do I want to read? | `PostCard` and `GapGlyph`, in the `/findings` list and on the front page (D209) |
| Case | What is the gap, and what does it come from? | `GapBlock`: why, field strip, waterfall, table behind a toggle |

The writer adds no block by hand: a `gap` block draws its field strip and
waterfall from the stored `peerScores` and `drivers`. A new block is a new
block type in `PostBlock`, a specimen on `/findings/blocks` and a decision entry.

## Kinds

| Kind | Question | Command |
| --- | --- | --- |
| `income-gaps` | Where does capability not follow income? | `bench post income-gaps --count 5` |
| `country` | Is this country more or less capable than its income suggests? | `bench post country <ISO3>` |
| `capability` | What does this capability follow, and who breaks the pattern? | `bench post capability <dimension>` |

A `country` post holds one country's widest gaps against its income peers,
up to two on each side, each at least `GAP_FLOOR` (10) points wide. A
`capability` post holds the widest two on each side for one capability,
one country each, with the capability's correlation with income. Both store
the country or capability in `subject`. The facts also print counts the
prose may want (`scored`, `level`): copy any you quote into `figures`.

A new kind needs a generator in `packages/core/src/pipeline`, an entry in
`POST_KINDS` and a decision entry.

## The daily run

One post a day. The subject is a rule, `nextPost` in
`packages/core/src/pipeline/post-plan.ts`, so the run never chooses:

- Monday is a `capability` post, in registry order.
- Every other day is a `country` post. Countries queue by their widest usable
  gap, widest first, and countries with an exception that lasts come before
  the rest (`data/out/lasting.json`, D214).
- Each queue takes the first subject no post of its kind has had, and starts
  again from the oldest when it is spent.
- A country post skips a country whose widest gap is on the capability one of
  the last three posts led on, unless every fresh country would (D201).

The run is `scripts/daily-finding/run.sh`, on the Mac mini at 06:30
(LaunchAgent `work.mz.ncb-daily-finding`, its own clone
`~/Dev/Envisioning/_ncb-daily`). The script does every step but the writing:

1. It resets the clone to `main`, and stops if today has a finding.
2. `pnpm bench post next --date <today>` prints the kind, the subject and the
   facts. With no case (no gap of at least 10 points) it skips the day.
3. Claude writes the JSON file from `scripts/daily-finding/prompt.md`. It has
   file tools only: no shell, no GitHub.
4. `pnpm bench validate` checks it, with the errors handed back twice at most.
   Then `pnpm typecheck`.
5. It opens a pull request titled with the finding's title, waits for CI,
   squash-merges, and waits until `/findings/<slug>` answers 200.

A failure at any step emails mz. The log and `last-run.json` are in
`~/Library/Logs/ncb-daily-finding`. `DRY_RUN=1` writes and checks a finding
and publishes nothing.

To install it: clone the repository to `~/Dev/Envisioning/_ncb-daily`, copy the
plist from `scripts/daily-finding` to `~/Library/LaunchAgents`, and
`launchctl bootstrap gui/$(id -u)` it.
