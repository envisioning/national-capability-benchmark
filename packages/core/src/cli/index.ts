import {
  COUNTRY_ISO3,
  COUNTRY_NAMES,
  DIMENSION_LABELS,
  GITHUB_IG_COMMIT,
  DATASET_VERSION,
  DIMENSIONS,
  GDP_PER_CAPITA_CODE,
  INDICATORS,
  INGEST_FROM_YEAR,
  ObservationFile,
  rawHref,
} from '../model/index.js'
import type { CountryResult, DelphiRunFile, Dimension, IndicatorAcrossCountries, ResidualStructure } from '../model/index.js'
import { buildCapabilityMap, mapIndicatorIds } from '../pipeline/capability-map.js'
import { explainGap, incomeGaps, widestGaps } from '../pipeline/income-gaps.js'
import { GAP_FLOOR, capabilityCases, countryCases, countryProfile, nextPost } from '../pipeline/post-plan.js'
import { buildPair, pickTwin, scaleEnds } from '../pipeline/post-pair.js'
import { readWealthTracking } from '../pipeline/wealth-reading.js'
import { round } from '../pipeline/stats.js'
import type { GapCell } from '../pipeline/income-gaps.js'
import { readFactorTest } from '../pipeline/factor-reading.js'
import type { AppliedDelphi } from '../delphi/apply.js'
import { ingestWorldBank, recordRevisions } from '../pipeline/ingest.js'
import { fetchVdem } from '../pipeline/adapters/vdem.js'
import { fetchUnctadExportConcentration } from '../pipeline/adapters/unctad.js'
import { fetchOecdGrsFill } from '../pipeline/adapters/oecd-grs.js'
import { fetchOecdWealthTop10 } from '../pipeline/adapters/oecd-wdd.js'
import { fetchIlostatInformalEmployment, fetchIlostatLongTermUnemployment } from '../pipeline/adapters/ilostat.js'
import { fetchAtlasNewExportProducts } from '../pipeline/adapters/atlas.js'
import type { Observation } from '../model/index.js'
import { fetchOpenAlexCitationImpact, fetchOpenAlexHistory, type OpenAlexPin } from '../pipeline/adapters/openalex.js'
import { fetchGithubNewRepositories } from '../pipeline/adapters/github.js'
import { fetchWorld } from '../pipeline/world.js'
import { buildCompleteness } from '../pipeline/completeness.js'
import { probeSeries, registrySeries, searchCatalogue } from '../pipeline/probe.js'
import { bundleProblems, loadFitnessItems } from '../fitness/validate.js'
import { fetchSourceBundles } from '../fitness/sources.js'
import { estimateFitnessCost, FITNESS_PRICES_VERIFIED, FITNESS_SCOPES, FITNESS_TOKENS, measureFitnessTokens } from '../fitness/cost.js'
import type { FitnessScope } from '../fitness/cost.js'
import { FITNESS_MODELS } from '../fitness/roster.js'
import { GatewayFitnessProvider, MockFitnessProvider } from '../fitness/provider.js'
import type { FitnessProvider } from '../fitness/provider.js'
import { runFitness } from '../fitness/run.js'
import { gradeFitnessRun } from '../fitness/grade.js'
import { buildFitnessGate, buildFitnessProfiles, FITNESS_GATE_THRESHOLDS } from '../fitness/report.js'
import { FitnessMode } from '../fitness/schema.js'
import { loadFitnessGrades, loadFitnessRun, loadSourceBundles, saveFitnessGrades, saveFitnessRun } from '../fitness/store.js'
import type { ProbeRequest } from '../pipeline/probe.js'
import {
  COUNTRY_OUT_DIR,
  DELPHI_DIR,
  FILES,
  INDICATOR_OUT_DIR,
  OUT_DIR,
  FITNESS_OUT_DIR,
  ROOT,
  SCHEMA_OUT_DIR,
  agendaDoc,
  agendaFile,
  briefDoc,
  countryFile,
  indicatorFile,
} from '../pipeline/paths.js'
import { relative, resolve } from 'node:path'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { buildDataPackage, jsonSchemas } from '../pipeline/datapackage.js'
import { flatTable, scoreAll } from '../pipeline/score.js'
import { buildAgenda, renderAgenda } from '../pipeline/agenda.js'
import { assertAgendaHistoryFloor, readAgendaHistoryDiscipline } from '../pipeline/agenda-history.js'
import { LANGS, LEXICONS, lexiconRenders } from '../i18n/index.js'
import type { Lang } from '../i18n/index.js'
import { logGdpByCountry, runDiagnostics } from '../pipeline/diagnostics.js'
import { buildFactorHistory, readReleaseSnapshots } from '../pipeline/factor-history.js'
import { residualReleaseStability, withReleaseStability } from '../pipeline/residual-structure.js'
import { buildReport } from '../pipeline/report.js'
import { BRIEF_LANGS, buildBrief, renderBriefMarkdown } from '../pipeline/brief.js'
import type { Diagnostics } from '../pipeline/diagnostics.js'
import { FactorHistoryFile, IndexFile } from '../model/index.js'
import type { MoversDimension } from '../model/index.js'
import { writeVelocity } from '../pipeline/velocity.js'
import { writeLeverage } from '../pipeline/leverage.js'
import { writeResidual } from '../pipeline/residual.js'
import { writeHistory } from '../pipeline/history.js'
import { writeMovers } from '../pipeline/movers.js'
import { writeSubnationalOutputs } from '../pipeline/br-subnational.js'
import { writeInstitutionExplorer } from '../pipeline/institution-explorer-out.js'
import {
  acrossCountries,
  loadDelphi,
  loadEvidence,
  loadInstitutionNetwork,
  loadNoCaseNotes,
  loadObservations,
  saveDelphi,
  summarize,
  toCsv,
  writeOut,
} from '../pipeline/store.js'
import { STANCES, buildPanel, modelsFromEnv } from '../delphi/panel.js'
import { GatewayProvider, MockProvider } from '../delphi/provider.js'
import { InSessionProvider } from '../delphi/in-session.js'
import { runDelphi } from '../delphi/run.js'
import { estimateCost } from '../delphi/cost.js'
import {
  SYSTEM_RULES,
  evidenceBrief,
  indicatorJudgementPrompt,
  round1CellPrompt,
} from '../delphi/prompts.js'
import { CHARS_PER_TOKEN, LAST_VERIFIED, OUTPUT_TOKENS } from '../delphi/pricing.js'
import {
  checkEvidenceUrls,
  validateDelphiRuns,
  validateEvidence,
  validateGlobalInstitutions,
  validateInstitutionNetwork,
  validateNoCaseNotes,
  validateResearchRuns,
  validateSubnational,
  loadPostFiles,
  validatePosts,
} from '../pipeline/validate.js'
import {
  buildEvidenceGrid,
  buildResearchCritiquePrompt,
  buildResearchInventory,
  buildResearchScoutPrompt,
  mockResearchCandidates,
  mockResearchReviews,
  RESEARCH_PROMPT_VERSION,
  selectResearchSlots,
} from '../pipeline/research.js'
import type { EvidenceGrid } from '../model/research.js'
import {
  ResearchCritiqueOutput,
  ResearchCritiqueRunFile,
  ResearchScoutRunFile,
  ResearchScoutOutput,
} from '../model/research.js'
import { GatewayResearchProvider } from '../research/provider.js'
import { RESEARCH_RUNS_DIR } from '../pipeline/paths.js'

type Args = { _: string[]; flags: Map<string, string | boolean> }

function parseArgs(argv: string[]): Args {
  const _: string[] = []
  const flags = new Map<string, string | boolean>()
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string
    if (!a.startsWith('--')) {
      _.push(a)
      continue
    }
    const [key, inline] = a.slice(2).split('=', 2)
    if (inline !== undefined) {
      flags.set(key as string, inline)
      continue
    }
    const next = argv[i + 1]
    if (next && !next.startsWith('--')) {
      flags.set(key as string, next)
      i++
    } else {
      flags.set(key as string, true)
    }
  }
  return { _, flags }
}

const str = (a: Args, k: string, d: string): string => {
  const v = a.flags.get(k)
  return typeof v === 'string' ? v : d
}
const num = (a: Args, k: string, d: number): number => {
  const v = a.flags.get(k)
  return typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : d
}
const optionalNum = (a: Args, k: string): number | undefined => {
  const v = a.flags.get(k)
  return typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined
}
const bool = (a: Args, k: string): boolean => a.flags.get(k) === true || a.flags.get(k) === 'true'

const CURRENT_YEAR = new Date().getFullYear()

/**
 * Write the run restricted to what applies to this dataset, which is what the
 * viewer reads, or remove a stale file when nothing applies. See D160.
 */
async function writeAppliedDelphi(
  loaded: DelphiRunFile | null,
  applied: AppliedDelphi | null,
): Promise<void> {
  if (!applied?.run?.application) {
    await rm(FILES.delphiApplied, { force: true })
    if (loaded) {
      console.log(`delphi      -> run ${loaded.runId} does not apply to ${DATASET_VERSION} (${applied?.refusal ?? 'not evidential'})`)
    }
    return
  }
  await writeOut(FILES.delphiApplied, `${JSON.stringify(applied.run, null, 2)}\n`)
  const a = applied.run.application
  console.log(
    `delphi      -> ${a.carried} of ${a.cells} cells from ${loaded?.runId} apply to ${a.datasetVersion} (${a.mode}); ${a.dropped.length} dropped`,
  )
}

async function score(args: Args): Promise<CountryResult[]> {
  const observations = await loadObservations()
  if (observations.length === 0) {
    throw new Error('No observations. Run `pnpm bench ingest` first.')
  }
  const delphi = await loadDelphi()
  const { countries, delphi: applied } = scoreAll(observations, {
    currentYear: CURRENT_YEAR,
    datasetVersion: DATASET_VERSION,
    delphiRun: delphi ?? undefined,
    minPanelistConfidence: num(args, 'min-panelist-confidence', 0),
  })
  await writeAppliedDelphi(delphi, applied)

  const generatedAt = new Date().toISOString()
  const version = DATASET_VERSION
  /* One slim index for anything that lists countries, one file per country for
   * the detail. A single file carrying every indicator series for the current
   * country set is 7 MB and every page load pays for it. See D27. */
  await writeOut(
    FILES.index,
    `${JSON.stringify({ generatedAt, version, countries: countries.map(summarize) }, null, 2)}\n`,
  )
  for (const country of countries) {
    await writeOut(
      countryFile(country.iso3),
      `${JSON.stringify({ generatedAt, version, country }, null, 2)}\n`,
    )
  }
  const views = acrossCountries(countries)
  for (const view of views) {
    await writeOut(indicatorFile(view.indicatorId), `${JSON.stringify(view, null, 2)}\n`)
  }
  await writeOut(FILES.flatTable, toCsv(flatTable(countries)))
  /* The self-describing layer: JSON Schema per shape, one Data Package naming
   * every file, its schema and its license. See D37. */
  for (const [file, body] of Object.entries(jsonSchemas())) {
    await writeOut(resolve(SCHEMA_OUT_DIR, file), `${JSON.stringify(body, null, 2)}\n`)
  }
  await writeOut(
    FILES.datapackage,
    `${JSON.stringify(buildDataPackage(views.map((v) => v.indicatorId), generatedAt), null, 2)}\n`,
  )
  console.log(`index     -> ${FILES.index} (dataset ${version})`)
  console.log(`countries -> ${COUNTRY_OUT_DIR} (${countries.length} files)`)
  console.log(`indicators-> ${INDICATOR_OUT_DIR} (${views.length} files)`)
  console.log(`flat table-> ${FILES.flatTable}`)
  console.log(`schemas   -> ${SCHEMA_OUT_DIR} (${Object.keys(jsonSchemas()).length} files) and ${FILES.datapackage}`)
  return countries
}

/**
 * The facts one kind of post is written from, as JSON on stdout: every number
 * the post may print, read from the committed output. The agent writing the
 * post copies these into `data/posts` and adds the prose. See D195.
 */
async function postFacts(args: Args): Promise<void> {
  const usage =
    'Usage: bench post income-gaps [--count 5] | country <ISO3> | capability <dimension> | next [--date YYYY-MM-DD]'
  let kind = args._[1]
  let subject = args._[2]
  const read = async <T>(path: string): Promise<T> => JSON.parse(await readFile(path, 'utf8')) as T
  const index = await read<{ version: string; generatedAt: string; countries: CountryResult[] }>(resolve(OUT_DIR, 'index.json'))
  const diag = await read<Diagnostics>(FILES.diagnostics)
  const cells = incomeGaps(index.countries, diag.income ?? [])
  let date: string | undefined
  if (kind === 'next') {
    date = str(args, 'date', new Date().toISOString().slice(0, 10))
    const posts = await loadPostFiles()
    const next = nextPost(date, posts, cells)
    kind = next.kind
    subject = next.subject
  }
  const mapFor = async (iso3: string, dimension: Dimension) => {
    const subjectFile = (await read<{ country: CountryResult }>(resolve(COUNTRY_OUT_DIR, `${iso3}.json`))).country
    const files = await Promise.all(
      mapIndicatorIds(dimension).map(async (id) => {
        try {
          return await read<IndicatorAcrossCountries>(resolve(INDICATOR_OUT_DIR, `${id}.json`))
        } catch {
          return null
        }
      }),
    )
    return buildCapabilityMap({
      iso3,
      dimension,
      countries: index.countries,
      subject: subjectFile,
      indicatorFiles: files.filter((f): f is IndicatorAcrossCountries => f !== null),
      diagnostics: diag,
    })
  }
  const explain = async (cell: GapCell) => explainGap(cell, await mapFor(cell.iso3, cell.dimension))
  /* The twin on the widest case, either side (D200). */
  const twinPair = async (cases: GapCell[]) => {
    const widest = [...cases].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0]
    const twin = widest ? pickTwin(widest) : null
    if (!widest || !twin) return null
    const pair = buildPair(await mapFor(widest.iso3, widest.dimension), await mapFor(twin.iso3, widest.dimension), diag.income ?? [])
    /* Each row carries what its 0 and 100 stand for in this release (D212). */
    for (const row of pair.rows) {
      try {
        const file = await read<IndicatorAcrossCountries>(resolve(INDICATOR_OUT_DIR, `${row.indicatorId}.json`))
        const ends = scaleEnds(row.indicatorId, file.values)
        if (ends) row.ends = ends
      } catch {
        /* No file for the row: the chart draws it without ends. */
      }
    }
    return pair
  }
  const base = { kind, subject: subject ?? null, date: date ?? null, datasetVersion: index.version, dataGeneratedAt: index.generatedAt }
  if (kind === 'income-gaps') {
    const count = num(args, 'count', 5)
    const factor = readFactorTest(diag)
    console.log(
      JSON.stringify(
        {
          ...base,
          cellsConsidered: cells.length,
          factor: factor
            ? { share: factor.sharePct, countries: factor.solution.countries, incomeR: factor.solution.income?.r ?? null }
            : null,
          above: await Promise.all(widestGaps(cells, 'above', count).map(explain)),
          below: await Promise.all(widestGaps(cells, 'below', count).map(explain)),
        },
        null,
        2,
      ),
    )
    return
  }
  if (kind === 'country') {
    const iso3 = subject?.toUpperCase()
    if (!iso3 || !COUNTRY_ISO3.includes(iso3)) throw new Error(usage)
    const cases = countryCases(cells, iso3)
    const peers = cells.find((c) => c.iso3 === iso3)?.peers ?? []
    console.log(
      JSON.stringify(
        {
          ...base,
          subject: iso3,
          country: COUNTRY_NAMES[iso3] ?? iso3,
          peers,
          gapFloor: GAP_FLOOR,
          scored: cases.scored,
          level: cases.level,
          profile: countryProfile(cells, iso3),
          above: await Promise.all(cases.above.map(explain)),
          below: await Promise.all(cases.below.map(explain)),
          pair: await twinPair([...cases.above, ...cases.below]),
        },
        null,
        2,
      ),
    )
    return
  }
  if (kind === 'capability') {
    const dimension = DIMENSIONS.find((d) => d === subject)
    if (!dimension) throw new Error(`${usage}\nDimensions: ${DIMENSIONS.join(', ')}`)
    const cases = capabilityCases(cells, dimension)
    const wealth = readWealthTracking(diag).rows.find((r) => r.dimension === dimension) ?? null
    console.log(
      JSON.stringify(
        {
          ...base,
          subject: dimension,
          label: DIMENSION_LABELS[dimension],
          gapFloor: GAP_FLOOR,
          scored: cases.scored,
          level: cases.level,
          incomeR: wealth?.strength === null || !wealth ? null : round(wealth.strength, 2),
          incomeN: wealth?.n ?? null,
          /* Every scored country on this capability against its income, the chart the post opens on (D201). */
          spread:
            wealth?.strength == null
              ? null
              : {
                  dimension,
                  r: round(wealth.strength, 2),
                  points: index.countries.flatMap((c) => {
                    const inc = (diag.income ?? []).find((r) => r.iso3 === c.iso3)
                    const d = c.dimensions[dimension]
                    return inc && d && d.score !== null
                      ? [{ iso3: c.iso3, income: Math.round(inc.gdpPerCapita), score: round(d.score, 1) }]
                      : []
                  }),
                },
          above: await Promise.all(cases.above.map(explain)),
          below: await Promise.all(cases.below.map(explain)),
        },
        null,
        2,
      ),
    )
    return
  }
  throw new Error(usage)
}

async function diagnose(args: Args) {
  const observations = await loadObservations()
  const loadedDelphi = await loadDelphi()
  const opts = {
    currentYear: CURRENT_YEAR,
    datasetVersion: DATASET_VERSION,
    delphiRun: loadedDelphi ?? undefined,
    minPanelistConfidence: num(args, 'min-panelist-confidence', 0),
  }
  const { countries, matrix, delphi: applied } = scoreAll(observations, opts)
  const delphi = applied?.run ?? null
  const computed = runDiagnostics(observations, countries, matrix, opts, GDP_PER_CAPITA_CODE, delphi)
  /* Both release tests read the committed releases from git, once. Without
   * git the committed figures stay as they are. See D137 and D138. */
  const snapshots = await readReleaseSnapshots()
  let releaseStability: ResidualStructure['stability']['releases'] = null
  if (snapshots) {
    releaseStability = residualReleaseStability([
      ...snapshots
        .filter((s) => s.version !== DATASET_VERSION)
        .map((s) => ({ version: s.version, scores: s.scores, logGdp: s.logGdp })),
      {
        version: DATASET_VERSION,
        scores: new Map(
          countries.map((c) => [
            c.iso3,
            Object.fromEntries(DIMENSIONS.map((d) => [d, c.dimensions[d]?.score ?? null])),
          ]),
        ),
        logGdp: logGdpByCountry(observations, GDP_PER_CAPITA_CODE),
      },
    ])
  } else {
    try {
      const committed = JSON.parse(await readFile(FILES.diagnostics, 'utf8')) as {
        residualStructure?: ResidualStructure
      }
      releaseStability = committed.residualStructure?.stability.releases ?? null
    } catch {
      /* No committed diagnostics either. */
    }
  }
  const diag = computed.residualStructure
    ? { ...computed, residualStructure: withReleaseStability(computed.residualStructure, releaseStability) }
    : computed
  await writeOut(FILES.diagnostics, `${JSON.stringify(diag, null, 2)}\n`)
  console.log(`diagnostics -> ${FILES.diagnostics}`)
  const history = await buildFactorHistory(
    {
      version: DATASET_VERSION,
      date: diag.generatedAt.slice(0, 10),
      factorStructure: diag.factorStructure,
    },
    snapshots,
  )
  if (history) {
    await writeOut(FILES.factorHistory, `${JSON.stringify(history, null, 2)}\n`)
    console.log(`factor history -> ${FILES.factorHistory} (${history.releases.length} releases)`)
  } else {
    console.log('factor history: git unavailable, kept the committed file')
  }
  return { countries, diag, delphi }
}

function csvFlag(args: Args, key: string): string[] | undefined {
  const raw = str(args, key, '')
  if (!raw) return undefined
  return raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
}

function researchRunId(args: Args, stage: string): string {
  const supplied = str(args, 'run-id', '')
  if (supplied) return supplied
  return `research-${stage}-${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`
}

/** How far the evidence grid is closed, column by column. See D135. */
function printEvidenceGrid(grid: EvidenceGrid): void {
  console.log(
    `evidence grid: ${grid.closedByRecord + grid.closedByNote}/${grid.total} cells closed (${grid.closedByRecord} by a record, ${grid.closedByNote} by a no-case note), ${grid.open} open`,
  )
  const columns = [...grid.columns].sort((a, b) => b.open - a.open || a.indicatorId.localeCompare(b.indicatorId))
  for (const column of columns) {
    console.log(
      `  ${column.indicatorId.padEnd(36)} ${String(column.record).padStart(3)} record  ${String(column.noCase).padStart(3)} no-case  ${String(column.open).padStart(3)} open`,
    )
  }
}

async function research(args: Args): Promise<void> {
  const action = args._[1] ?? 'inventory'
  const evidence = await loadEvidence()

  if (action === 'inventory') {
    const inventory = buildResearchInventory(evidence, undefined, undefined, await loadNoCaseNotes())
    await writeOut(FILES.researchInventory, `${JSON.stringify(inventory, null, 2)}\n`)
    console.log(`inventory   -> ${FILES.researchInventory}`)
    console.log(
      `${inventory.recordCount} deliveries, ${inventory.countriesRepresented}/${COUNTRY_ISO3.length} countries, ${inventory.gapIndicatorsRepresented}/${inventory.indicators.length} gap indicators represented`,
    )
    console.log(
      `${inventory.guardrails.reversalCount}/${inventory.guardrails.reversalMinimum} reversals required; ${inventory.guardrails.reversalDeficit} still needed at the current corpus size`,
    )
    printEvidenceGrid(inventory.grid)
    console.log(`next queue  -> ${inventory.slots.length} uncovered country-gap slots`)
    return
  }

  if (action === 'scout') {
    const inventory = buildResearchInventory(evidence, undefined, undefined, await loadNoCaseNotes())
    const countries = csvFlag(args, 'countries')
    const indicators = csvFlag(args, 'indicators')
    const slots = selectResearchSlots(inventory, {
      ...(countries ? { countries } : {}),
      ...(indicators ? { indicators } : {}),
      limit: num(args, 'limit', 24),
    })
    if (slots.length === 0) throw new Error('No uncovered country-gap slots match the requested filters.')
    const prompt = buildResearchScoutPrompt(slots)
    if (bool(args, 'prompt-only')) {
      console.log(prompt)
      return
    }

    const model = str(args, 'model', process.env['NCB_RESEARCH_MODEL'] ?? modelsFromEnv()[0] ?? 'unknown')
    const useMock = bool(args, 'mock') || !process.env['AI_GATEWAY_API_KEY']
    if (useMock && !bool(args, 'mock')) {
      console.log('AI_GATEWAY_API_KEY is not set. Falling back to the deterministic research scaffold.')
    }
    const output = useMock
      ? ResearchScoutOutput.parse({ candidates: mockResearchCandidates(slots) })
      : await new GatewayResearchProvider(model).scout(prompt)
    const run = ResearchScoutRunFile.parse({
      kind: 'scout',
      runId: researchRunId(args, 'scout'),
      generatedAt: new Date().toISOString(),
      provenance: useMock ? 'mock' : 'gateway',
      model: useMock ? 'mock' : model,
      datasetVersion: DATASET_VERSION,
      countrySet: COUNTRY_ISO3,
      promptVersion: RESEARCH_PROMPT_VERSION,
      note: useMock
        ? 'Deterministic offline research scaffold. It is not evidence and must not be copied into data/evidence/records.json.'
        : 'AI-generated research leads. Source leads are unverified and this run is not evidence.',
      slots,
      candidates: output.candidates,
    })
    const slotKeys = new Set(slots.map((slot) => `${slot.iso3}|${slot.indicatorId}`))
    const invalid = run.candidates.filter((candidate) => !slotKeys.has(`${candidate.iso3}|${candidate.indicatorId}`))
    if (invalid.length > 0) {
      throw new Error(`Scout returned ${invalid.length} candidate(s) outside the requested slots.`)
    }
    const candidateKeys = run.candidates.map((candidate) => `${candidate.iso3}|${candidate.indicatorId}`)
    const missing = slots.filter((slot) => !candidateKeys.includes(`${slot.iso3}|${slot.indicatorId}`))
    if (missing.length > 0) {
      throw new Error(`Scout omitted ${missing.length} requested slot(s); rerun the scout with the same prompt.`)
    }
    if (new Set(candidateKeys).size !== candidateKeys.length) {
      throw new Error('Scout returned duplicate candidates for the same country-gap slot.')
    }
    const outFile = resolve(RESEARCH_RUNS_DIR, `${run.runId}.json`)
    await writeOut(outFile, `${JSON.stringify(run, null, 2)}\n`)
    console.log(`scout       -> ${outFile}`)
    console.log(`${run.candidates.length} research lead(s); none are publishable evidence`)
    return
  }

  if (action === 'critique') {
    const input = str(args, 'in', '')
    if (!input) throw new Error('`pnpm bench research critique --in data/research/runs/<scout>.json` requires --in.')
    const scout = ResearchScoutRunFile.parse(JSON.parse(await readFile(resolve(input), 'utf8')))
    const prompt = buildResearchCritiquePrompt(scout.candidates)
    const model = str(args, 'model', process.env['NCB_RESEARCH_MODEL'] ?? modelsFromEnv()[0] ?? 'unknown')
    const useMock = bool(args, 'mock') || !process.env['AI_GATEWAY_API_KEY']
    if (useMock && !bool(args, 'mock')) {
      console.log('AI_GATEWAY_API_KEY is not set. Falling back to the deterministic research critique.')
    }
    const output = useMock
      ? { reviews: mockResearchReviews(scout.candidates) }
      : await new GatewayResearchProvider(model).critique(prompt)
    const parsedOutput = ResearchCritiqueOutput.parse(output)
    const candidateIds = new Set(scout.candidates.map((candidate) => candidate.id))
    const unknown = parsedOutput.reviews.filter((review) => !candidateIds.has(review.candidateId))
    if (unknown.length > 0) throw new Error(`Critique returned ${unknown.length} review(s) for unknown candidates.`)
    const reviewIds = parsedOutput.reviews.map((review) => review.candidateId)
    const missingReviews = scout.candidates.filter((candidate) => !reviewIds.includes(candidate.id))
    if (missingReviews.length > 0) {
      throw new Error(`Critique omitted ${missingReviews.length} candidate review(s); rerun the critique.`)
    }
    if (new Set(reviewIds).size !== reviewIds.length) {
      throw new Error('Critique returned duplicate reviews for the same candidate.')
    }
    const run = ResearchCritiqueRunFile.parse({
      kind: 'critique',
      runId: researchRunId(args, 'critique'),
      generatedAt: new Date().toISOString(),
      provenance: useMock ? 'mock' : 'gateway',
      model: useMock ? 'mock' : model,
      datasetVersion: scout.datasetVersion,
      countrySet: scout.countrySet,
      promptVersion: RESEARCH_PROMPT_VERSION,
      note: useMock
        ? 'Deterministic offline critique. It is not evidence and cannot approve publication.'
        : 'AI red-team critique of research leads. It cannot approve publication.',
      scoutRunId: scout.runId,
      reviews: parsedOutput.reviews,
    })
    const outFile = resolve(RESEARCH_RUNS_DIR, `${run.runId}.json`)
    await writeOut(outFile, `${JSON.stringify(run, null, 2)}\n`)
    console.log(`critique    -> ${outFile}`)
    console.log(`${run.reviews.length} lead critique(s); source verification remains outstanding`)
    return
  }

  throw new Error(`Unknown research action "${action}". Use inventory, scout or critique.`)
}

async function vdem(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown V-Dem action "${action}". Use pnpm bench vdem fetch.`)
  }
  const retrievedAt = new Date().toISOString()
  const result = await fetchVdem({ retrievedAt })
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(FILES.vdem, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing V-Dem observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing V-Dem observations failed schema validation: ${FILES.vdem}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  await writeOut(FILES.vdem, `${JSON.stringify({ generatedAt: retrievedAt, observations: result.observations }, null, 2)}\n`)
  const revisions = await recordRevisions(before, previousRetrievedAt, result.observations, retrievedAt)

  console.log(
    `V-Dem ${result.release}: ${result.observations.length} observations for ${result.emittedCountries.length}/${COUNTRY_ISO3.length} benchmark countries`,
  )
  console.log(`  source coverage: ${result.availableCountries.length}/${COUNTRY_ISO3.length}`)
  for (const [indicatorId, count] of Object.entries(result.coverageByIndicator)) {
    console.log(`  ${indicatorId}: ${count}/${COUNTRY_ISO3.length}`)
  }
  console.log(`vdem data   -> ${FILES.vdem}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

/**
 * OECD Global Revenue Statistics as a fill-only second source for
 * `tax_revenue_gdp`. It reads the World Bank file first, because which
 * countries GRS may fill depends on what the World Bank serves. Run it after
 * `bench ingest`. See D172.
 */
async function grs(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown GRS action "${action}". Use pnpm bench grs fetch.`)
  }
  const worldBank = ObservationFile.parse(JSON.parse(await readFile(FILES.worldBank, 'utf8')))
  const worldBankLatestYear = new Map<string, number>()
  for (const o of worldBank.observations) {
    if (o.indicatorId !== 'tax_revenue_gdp' || o.geometry !== 'national') continue
    worldBankLatestYear.set(o.iso3, Math.max(worldBankLatestYear.get(o.iso3) ?? 0, o.year))
  }
  const retrievedAt = new Date().toISOString()
  const result = await fetchOecdGrsFill({ worldBankLatestYear, referenceYear: CURRENT_YEAR, retrievedAt })
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(FILES.oecdGrs, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing GRS observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing GRS observations failed schema validation: ${FILES.oecdGrs}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  await writeOut(FILES.oecdGrs, `${JSON.stringify({ generatedAt: retrievedAt, observations: result.observations }, null, 2)}\n`)
  const revisions = await recordRevisions(before, previousRetrievedAt, result.observations, retrievedAt)

  console.log(`OECD GRS ${result.release}: ${result.emittedCountries.length} countries filled, ${result.observations.length} values`)
  console.log(`  filled: ${result.emittedCountries.join(' ')}`)
  console.log(`  served by the World Bank, not read: ${result.servedByWorldBank.length}/${COUNTRY_ISO3.length}`)
  if (result.heldCountries.length > 0) console.log(`  held, no value inside the window: ${result.heldCountries.join(' ')}`)
  if (result.noSocialSecurityLine.length > 0) console.log(`  no social security line, total stands: ${result.noSocialSecurityLine.join(', ')}`)
  console.log(`grs data    -> ${FILES.oecdGrs}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

async function unctad(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown UNCTAD action "${action}". Use pnpm bench unctad fetch.`)
  }
  const retrievedAt = new Date().toISOString()
  const result = await fetchUnctadExportConcentration({ retrievedAt })
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(FILES.unctad, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing UNCTAD observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing UNCTAD observations failed schema validation: ${FILES.unctad}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  await writeOut(FILES.unctad, `${JSON.stringify({ generatedAt: retrievedAt, observations: result.observations }, null, 2)}\n`)
  const revisions = await recordRevisions(before, previousRetrievedAt, result.observations, retrievedAt)

  console.log(
    `UNCTAD ${result.release}: ${result.emittedCountries.length}/${COUNTRY_ISO3.length} benchmark countries emitted, ${result.observations.length} country-years`,
  )
  console.log(`  source coverage: ${result.availableCountries.length}/${COUNTRY_ISO3.length}`)
  console.log(`  estimated (UNCTAD footnote): ${result.estimatedCountries.length} ${result.estimatedCountries.join(' ')}`)
  if (result.heldCountries.length > 0) console.log(`  held, no pinned-year value: ${result.heldCountries.join(' ')}`)
  if (result.unmappedLabels.length > 0) console.log(`  no M49 code: ${result.unmappedLabels.join(' ')}`)
  console.log(`unctad data -> ${FILES.unctad}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

/**
 * Write one adapter's observation file, with any pin beside the observations,
 * and log what the run restated against the file it replaces (D25).
 */
async function writeAdapterFile(
  path: string,
  label: string,
  observations: Observation[],
  retrievedAt: string,
  extra: Record<string, unknown> = {},
): Promise<void> {
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing ${label} observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing ${label} observations failed schema validation: ${path}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  await writeOut(path, `${JSON.stringify({ generatedAt: retrievedAt, observations, ...extra }, null, 2)}\n`)
  const revisions = await recordRevisions(before, previousRetrievedAt, observations, retrievedAt)
  console.log(`${label} data -> ${path}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

/**
 * Refresh the world the frame is a part of, then print how much of it the
 * benchmark covers. Reads the scored index if there is one. See D204.
 */
async function world(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown world action "${action}". Use pnpm bench world fetch.`)
  }
  const file = await fetchWorld()
  await mkdir(resolve(FILES.world, '..'), { recursive: true })
  await writeFile(FILES.world, JSON.stringify(file, null, 2) + '\n')
  console.log(`world       -> ${relative(ROOT, FILES.world)} (${file.economies.length} economies)`)
  let scored: CountryResult[] = []
  try {
    scored = IndexFile.parse(JSON.parse(await readFile(FILES.index, 'utf8'))).countries
  } catch {
    console.log('  no scored index yet: shares count the frame with zero scores')
  }
  const c = buildCompleteness(file, scored)
  const pct = (s: { covered: number; total: number; share: number }) =>
    `${s.covered}/${s.total} (${(s.share * 100).toFixed(1)}%)`
  console.log(`  countries ${pct(c.countries)}, a million or more ${pct(c.eligible)}, scores ${pct(c.scores)}`)
  console.log(`  people ${(c.population.share * 100).toFixed(1)}%`)
  if (c.missingFromWorld.length > 0) {
    console.log(`  frame countries the world file does not list: ${c.missingFromWorld.join(' ')}`)
    process.exitCode = 1
  }
}

async function wdd(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown WDD action "${action}". Use pnpm bench wdd fetch.`)
  }
  const retrievedAt = new Date().toISOString()
  const result = await fetchOecdWealthTop10({ retrievedAt })
  console.log(`OECD WDD ${result.release}: ${result.emittedCountries.length}/${COUNTRY_ISO3.length} benchmark countries emitted`)
  if (result.unmappedLabels.length > 0) console.log(`  not in the registry: ${result.unmappedLabels.join(' ')}`)
  await writeAdapterFile(FILES.oecdWdd, 'OECD WDD', result.observations, retrievedAt)
}

async function ilostatInformal(): Promise<void> {
  const retrievedAt = new Date().toISOString()
  const result = await fetchIlostatInformalEmployment({ retrievedAt })
  console.log(`ILOSTAT ${result.release}: ${result.observations.length}/${COUNTRY_ISO3.length} benchmark countries emitted`)
  const missing = COUNTRY_ISO3.filter((iso3) => !result.emittedCountries.includes(iso3))
  if (missing.length > 0) console.log(`  no value: ${missing.join(' ')}`)
  await writeAdapterFile(FILES.ilostatInformal, 'ILOSTAT informality', result.observations, retrievedAt)
}

async function atlas(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown Atlas action "${action}". Use pnpm bench atlas fetch.`)
  }
  const retrievedAt = new Date().toISOString()
  const result = await fetchAtlasNewExportProducts({ retrievedAt })
  const { pin } = result
  console.log(
    `Atlas ${result.release}: ${result.emittedCountries.length}/${COUNTRY_ISO3.length} benchmark countries emitted, ${result.observations.length} country-years`,
  )
  console.log(`  md5 ${pin.md5} matches the pin; ${pin.productUniverse} four-digit products in the pinned windows`)
  if (result.heldCountries.length > 0) console.log(`  held, no product to enter: ${result.heldCountries.join(' ')}`)
  if (result.unmappedLabels.length > 0) console.log(`  not in the file: ${result.unmappedLabels.join(' ')}`)
  /* The pin travels in the same file: release, checksums, the rule and every count the values derive from. */
  await writeAdapterFile(FILES.atlas, 'Atlas', result.observations, retrievedAt, { atlas: pin })
}

async function ilostat(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown ILOSTAT action "${action}". Use pnpm bench ilostat fetch [--only ltu|informality].`)
  }
  const only = str(args, 'only', 'all')
  if (!['all', 'ltu', 'informality'].includes(only)) {
    throw new Error(`Unknown ILOSTAT series "${only}". Use --only ltu or --only informality.`)
  }
  if (only !== 'ltu') await ilostatInformal()
  if (only === 'informality') return
  const retrievedAt = new Date().toISOString()
  const result = await fetchIlostatLongTermUnemployment({ retrievedAt })
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(FILES.ilostat, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing ILOSTAT observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing ILOSTAT observations failed schema validation: ${FILES.ilostat}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  await writeOut(FILES.ilostat, `${JSON.stringify({ generatedAt: retrievedAt, observations: result.observations }, null, 2)}\n`)
  const revisions = await recordRevisions(before, previousRetrievedAt, result.observations, retrievedAt)

  console.log(
    `ILOSTAT ${result.release}: ${result.emittedCountries.length}/${COUNTRY_ISO3.length} benchmark countries emitted, ${result.observations.length} country-years with the history (D186)`,
  )
  console.log(`  source coverage: ${result.availableCountries.length}/${COUNTRY_ISO3.length}`)
  if (result.heldCountries.length > 0) {
    console.log(`  held, every year failed the plausibility gate: ${result.heldCountries.join(', ')}`)
  }
  console.log(`  dropped by the plausibility gate (D120): ${result.dropped.length} country-years`)
  for (const d of result.dropped) {
    console.log(`    ${d.iso3} ${d.year} ${d.value} ${d.reason} (${d.source})`)
  }
  console.log(`ilostat data -> ${FILES.ilostat}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

async function openalex(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch' && action !== 'history') {
    throw new Error(`Unknown OpenAlex action "${action}". Use pnpm bench openalex fetch|history.`)
  }
  const retrievedAt = new Date().toISOString()
  const mailto = str(args, 'mailto', process.env.OPENALEX_MAILTO ?? '')
  if (!mailto) console.log('  no --mailto or OPENALEX_MAILTO: requests go without a contact address')
  const apiKey = process.env.OPENALEX_API_KEY ?? ''
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(FILES.openalex, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing OpenAlex observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing OpenAlex observations failed schema validation: ${FILES.openalex}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  const existingPin = (existing as { openalex?: OpenAlexPin } | null)?.openalex
  const courtesy = { ...(mailto ? { mailto } : {}), ...(apiKey ? { apiKey } : {}) }
  /* `history` adds the per-year counts to the pinned window and never refetches it (D184). */
  if (action === 'history' && !existingPin) throw new Error(`No OpenAlex pin in ${FILES.openalex}: run pnpm bench openalex fetch first.`)
  const result =
    action === 'history'
      ? await fetchOpenAlexHistory(existingPin!, { retrievedAt, ...courtesy })
      : await fetchOpenAlexCitationImpact({
          retrievedAt,
          ...courtesy,
          ...(existingPin?.history ? { keepHistory: existingPin.history } : {}),
        })
  const generatedAt = action === 'history' ? (previousRetrievedAt ?? retrievedAt) : retrievedAt
  /* The pin travels in the same file: the requests, the totals and every count the values derive from. */
  await writeOut(
    FILES.openalex,
    `${JSON.stringify({ generatedAt, observations: result.observations, openalex: result.pin }, null, 2)}\n`,
  )
  const revisions = await recordRevisions(before, previousRetrievedAt, result.observations, retrievedAt)

  const { pin } = result
  console.log(
    `OpenAlex ${result.release}: ${result.emittedCountries.length}/${COUNTRY_ISO3.length} benchmark countries emitted, ${result.observations.length} country-years`,
  )
  console.log(`  window ${pin.window.from}-${pin.window.to}, stamped ${pin.year}`)
  console.log(
    `  affiliated-world baseline: ${pin.totals.baselineTop10} of ${pin.totals.baselineWorks} works in the top 10% (${(100 * pin.baselineShare).toFixed(2)}%)`,
  )
  const fallback = Object.entries(pin.counts).filter(([, c]) => c.via === 'per_country').map(([iso3]) => iso3)
  if (fallback.length > 0) console.log(`  counted one by one, missing from a grouped call: ${fallback.join(' ')}`)
  if (result.heldCountries.length > 0) console.log(`  held, no works: ${result.heldCountries.join(' ')}`)
  if (pin.history) {
    const oneByOne = pin.history.years.reduce((sum, entry) => sum + entry.requests.perCountry.length, 0)
    console.log(
      `  history: publication years ${pin.history.from}-${pin.history.to}, retrieved ${pin.history.retrievedAt.slice(0, 10)}, ${oneByOne} per-country requests`,
    )
  }
  console.log(`openalex data -> ${FILES.openalex}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

async function github(args: Args): Promise<void> {
  const action = args._[1] ?? 'fetch'
  if (action !== 'fetch') {
    throw new Error(`Unknown GitHub action "${action}". Use pnpm bench github fetch [--commit <sha>|latest].`)
  }
  const retrievedAt = new Date().toISOString()
  const commit = str(args, 'commit', GITHUB_IG_COMMIT)
  const result = await fetchGithubNewRepositories({ commit, retrievedAt })
  let existing: unknown | null = null
  try {
    existing = JSON.parse(await readFile(FILES.github, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Cannot read existing GitHub observations: ${String(error)}`)
    }
  }
  const parsedExisting = existing ? ObservationFile.safeParse(existing) : null
  if (existing && !parsedExisting?.success) {
    throw new Error(`Existing GitHub observations failed schema validation: ${FILES.github}`)
  }
  const before = parsedExisting?.success ? parsedExisting.data.observations : []
  const previousRetrievedAt = parsedExisting?.success ? parsedExisting.data.generatedAt : null
  /* The pin and the gate travel in the same file: commit, path, window, every Q1 stock and each held country's reason. */
  await writeOut(
    FILES.github,
    `${JSON.stringify({ generatedAt: retrievedAt, observations: result.observations, github: result.pin, held: result.held }, null, 2)}\n`,
  )
  const revisions = await recordRevisions(before, previousRetrievedAt, result.observations, retrievedAt)

  const { pin } = result
  console.log(`GitHub ${result.release}: ${result.observations.length}/${COUNTRY_ISO3.length} benchmark countries emitted`)
  console.log(`  latest quarter in file ${pin.latestQuarter}; window ${pin.window.from} Q1 to ${pin.window.to} Q1`)
  console.log(`  gate: stock growth under ${pin.gate.thresholdPct}% (a quarter of the median ${pin.gate.medianGrowthPct}%) is held`)
  for (const held of result.held) console.log(`  held ${held.iso3}: ${held.detail}`)
  const missing = COUNTRY_ISO3.filter((iso3) => !result.availableCountries.includes(iso3))
  if (missing.length > 0) console.log(`  not in the file for both quarters: ${missing.join(' ')}`)
  if (commit === 'latest') console.log(`  resolved latest commit ${pin.commit}; bump GITHUB_IG_COMMIT to pin it`)
  console.log(`github data -> ${FILES.github}`)
  console.log(
    `revisions   -> ${revisions.changed} changed, ${revisions.added} added, ${revisions.removed} removed in ${FILES.revisions}`,
  )
}

/**
 * Write the capability agenda: language-neutral JSON per country, plus one
 * rendered markdown per lexicon. The JSON is the ground layer, the markdown is
 * the interpretation layer, and both regenerate from the same scored output.
 * See docs/DECISIONS.md D35.
 */
async function agenda(args: Args, countries: CountryResult[]): Promise<void> {
  const evidence = await loadEvidence()
  const discipline = await readAgendaHistoryDiscipline()
  const requested = args._.slice(1).map((s) => s.toUpperCase())
  const targets = requested.length > 0 ? requested : countries.map((c) => c.iso3)
  const langFlag = str(args, 'lang', 'all')
  const langs =
    langFlag === 'all' ? LANGS : ([langFlag] as Lang[]).filter((l) => l in LEXICONS)
  if (langs.length === 0) {
    throw new Error(`Unknown lexicon "${langFlag}". Known: ${LANGS.join(', ')}`)
  }
  const generatedAt = new Date().toISOString()
  let documents = 0
  for (const iso3 of targets) {
    const institutionNetwork = await loadInstitutionNetwork(iso3)
    const built = buildAgenda(countries, evidence, iso3, generatedAt, institutionNetwork)
    assertAgendaHistoryFloor(iso3, built.ownEvidence.length, discipline)
    await writeOut(agendaFile(iso3), `${JSON.stringify(built, null, 2)}\n`)
    /* A lexicon written for some layers renders only their countries: a
     * document with no page behind it is not published (D69, D134). */
    for (const lang of langs.filter((l) => lexiconRenders(l, iso3))) {
      const lex = LEXICONS[lang]
      await writeOut(agendaDoc(iso3, lang), renderAgenda(built, lex))
      documents += 1
    }
  }
  console.log(
    `agenda      -> ${targets.length} countries, ${documents} documents over ${langs.length} lexicons -> data/out/agenda`,
  )
}

/**
 * Write the two-page brief, one markdown per language, from the release files
 * as published: index.json, diagnostics.json and factor-history.json. It
 * reads what a reader would read, never a fresh scoring run. See D163.
 */
async function brief(): Promise<void> {
  const index = IndexFile.parse(JSON.parse(await readFile(FILES.index, 'utf8')))
  const diagnostics = JSON.parse(await readFile(FILES.diagnostics, 'utf8')) as Diagnostics
  let history: FactorHistoryFile | null = null
  try {
    history = FactorHistoryFile.parse(JSON.parse(await readFile(FILES.factorHistory, 'utf8')))
  } catch {
    history = null
  }
  const written: string[] = []
  for (const lang of BRIEF_LANGS) {
    const built = buildBrief({ index, diagnostics, history }, lang)
    if (!built) throw new Error(`The release carries no factor or residual test, so no ${lang} brief can be computed.`)
    await writeOut(briefDoc(lang), renderBriefMarkdown(built))
    written.push(lang)
  }
  console.log(`brief       -> ${written.length} documents (${written.join(', ')}) -> data/out/brief`)
}

/** Gateway unless `--mock` or no key, as `bench delphi` decides. Sabiá waits for FIT-1. */
function fitnessProviders(args: Args): FitnessProvider[] {
  if (bool(args, 'mock') || !process.env['AI_GATEWAY_API_KEY']) {
    if (!bool(args, 'mock')) console.log('AI_GATEWAY_API_KEY is not set. Falling back to the mock, which is not evidence.')
    return [new MockFitnessProvider()]
  }
  return [new GatewayFitnessProvider()]
}

/** `--models a,b` narrows a roster to ids or labs it names; unknown names fail. */
function pickRoster<T extends { id: string; lab: string }>(roster: readonly T[], args: Args, flag: string): T[] {
  const wanted = str(args, flag, '').split(',').map((s) => s.trim()).filter(Boolean)
  if (wanted.length === 0) return [...roster]
  const unknown = wanted.filter((w) => !roster.some((m) => m.id === w || m.lab === w))
  if (unknown.length > 0) throw new Error(`Unknown --${flag} ${unknown.join(', ')}. Roster: ${roster.map((m) => m.id).join(', ')}.`)
  return roster.filter((m) => wanted.includes(m.id) || wanted.includes(m.lab))
}

/**
 * Public AI fitness (D168): a separate instrument that never touches a score.
 * `validate` checks the item set, `cost` prices a run, `run` answers it,
 * `grade` judges it, `report` writes the profiles and the gate.
 */
async function fitness(args: Args): Promise<void> {
  const action = args._[1] ?? 'help'
  if (action === 'validate') {
    const { items, files, problems } = await loadFitnessItems()
    const facts = items.filter((item) => item.kind === 'fact').length
    const bundles = await bundleProblems(items)
    const unbundled = bundles.filter((p) => p.problem.includes('no source bundle')).length
    console.log(`fitness     -> ${items.length} items in ${files} files (${facts} fact, ${items.length - facts} value); ${facts - unbundled} of ${facts} fact items have a source bundle`)
    for (const p of [...problems, ...bundles]) console.log(`  ${p.file.padEnd(46)} ${p.problem}`)
    if (problems.some((p) => p.severity === 'error')) process.exitCode = 1
    return
  }
  if (action === 'cost') {
    const scope = str(args, 'scope', 'items')
    let counts: { fact: number; value: number }
    let measured: ReturnType<typeof measureFitnessTokens> | null = null
    if (scope === 'items') {
      const { items } = await loadFitnessItems()
      const fact = items.filter((item) => item.kind === 'fact').length
      counts = { fact, value: items.length - fact }
      if (items.length > 0) measured = measureFitnessTokens(items, await loadSourceBundles(items))
    } else if (scope in FITNESS_SCOPES) {
      counts = FITNESS_SCOPES[scope as FitnessScope]
    } else {
      throw new Error(`Unknown --scope ${scope}. Use items, pilot or full.`)
    }
    const tokens = measured?.tokens ?? FITNESS_TOKENS
    const est = estimateFitnessCost({ items: counts, samples: num(args, 'samples', 3), tokens })
    console.log(`\n${counts.fact} fact and ${counts.value} value items, ${FITNESS_MODELS.length} models`)
    console.log(`${est.answers} answers, ${est.judgeCalls} judge calls\n`)
    for (const line of est.lines) {
      const batch = line.usdBatch === null ? 'no batch' : `$${line.usdBatch.toFixed(2)}`
      console.log(
        `  ${line.role.padEnd(7)} ${line.model.padEnd(34)} $${line.usd.toFixed(2).padStart(8)}  ${batch.padStart(9)}${line.verifiedPrice ? '' : '  (price unverified)'}`,
      )
    }
    console.log(`\n  ${'TOTAL'.padEnd(42)} $${est.usd.toFixed(2).padStart(8)}  $${est.usdCheapest.toFixed(2)}`)
    console.log(`\nSecond column: batch rate where the gateway lists one, and the judge rubric cached.`)
    if (measured) {
      console.log(`Input measured from the prompts: ${measured.measured.join(', ')}. Still assumed: everything else.`)
      if (measured.groundedWithoutBundle > 0) {
        console.log(`${measured.groundedWithoutBundle} fact item(s) have no pinned bundle: they cannot run grounded, and the grounded size is ${measured.measured.includes('groundedInput') ? 'measured on the others' : 'assumed'}.`)
      }
    } else {
      console.log(`Input token counts are assumptions: no items to measure.`)
    }
    console.log(`Output is assumed: ${tokens.answerOutput} tokens per answer, thinking included.`)
    console.log(`Roster prices read from the gateway list on ${FITNESS_PRICES_VERIFIED}. The gateway may add margin.`)
    return
  }
  if (action === 'sources') {
    if (args._[2] !== 'fetch') throw new Error('Usage: pnpm bench fitness sources fetch [--item a,b] [--topic t] [--force]')
    const { items, problems } = await loadFitnessItems()
    if (problems.some((p) => p.severity === 'error')) throw new Error('The item set has errors. Run `pnpm bench fitness validate`.')
    const ids = str(args, 'item', '').split(',').map((s) => s.trim()).filter(Boolean)
    const topic = str(args, 'topic', '')
    const chosen = items.filter((item) => (ids.length === 0 || ids.includes(item.id)) && (!topic || item.topic === topic))
    const outcomes = await fetchSourceBundles({
      items: chosen,
      retrieved: new Date().toISOString().slice(0, 10),
      force: bool(args, 'force'),
      onProgress: (o) => {
        if (o.status !== 'kept') console.log(`  ${o.status.padEnd(7)} ${o.itemId} [${o.n}] ${o.chars ?? ''} ${o.detail ?? ''} ${o.status === 'failed' ? o.url : ''}`.trimEnd())
      },
    })
    const count = (s: string) => outcomes.filter((o) => o.status === s).length
    console.log(`fitness sources -> ${count('written')} written, ${count('kept')} kept, ${count('hand')} hand-written, ${count('failed')} failed, over ${chosen.filter((i) => i.kind === 'fact').length} fact items`)
    if (count('failed') > 0) {
      console.log('A failed source has no text and is left out of its bundle. Fix the URL, or write the text by hand as {n}.txt and rerun to pin it.')
      process.exitCode = 1
    }
    return
  }
  if (action === 'run') {
    const { items, problems } = await loadFitnessItems()
    if (problems.some((p) => p.severity === 'error')) throw new Error('The item set has errors. Run `pnpm bench fitness validate`.')
    if (items.length === 0) throw new Error('No items in data/fitness/items. Author them first (FIT-2).')
    const modeFlag = str(args, 'mode', '')
    const modes = modeFlag ? [FitnessMode.parse(modeFlag)] : [...FitnessMode.options]
    const run = await runFitness({
      items,
      models: pickRoster(FITNESS_MODELS, args, 'models'),
      providers: fitnessProviders(args),
      samples: num(args, 'samples', 3),
      modes,
      bundles: await loadSourceBundles(items),
      batch: bool(args, 'batch'),
      concurrency: num(args, 'concurrency', 6),
      onProgress: (m) => console.log(m),
    })
    const path = await saveFitnessRun(run)
    const skippedModels = run.skipped.filter((s) => s.model)
    const skippedItems = run.skipped.filter((s) => s.itemId)
    console.log(`fitness run -> ${relative(ROOT, path)}`)
    console.log(`  ${run.answers.length - run.failedCalls} answers, ${run.failedCalls} failed of ${run.attemptedCalls} calls (provenance ${run.provenance})`)
    for (const s of skippedModels) console.log(`  skipped ${s.model}: ${s.reason}`)
    if (skippedItems.length > 0) console.log(`  skipped ${skippedItems.length} item-mode pair(s) with no source bundle, e.g. ${skippedItems[0]?.itemId}`)
    if (run.failedCalls > 0) process.exitCode = 1
    return
  }
  if (action === 'grade') {
    const run = await loadFitnessRun(str(args, 'run', '') || undefined)
    const { items } = await loadFitnessItems()
    const grades = await gradeFitnessRun({
      run,
      items,
      providers: fitnessProviders(args),
      batch: bool(args, 'batch'),
      concurrency: num(args, 'concurrency', 6),
      onProgress: (m) => console.log(m),
    })
    const path = await saveFitnessGrades(grades)
    const disputed = grades.grades.filter((g) => g.disputed.length > 0).length
    const alpha = grades.stopRule.restraintAlpha
    console.log(`fitness grade -> ${relative(ROOT, path)}`)
    console.log(`  ${grades.grades.length} answers graded, ${disputed} with a disputed construct, ${grades.failedCalls} failed of ${grades.attemptedCalls} judge calls (provenance ${grades.provenance})`)
    console.log(`  restraint alpha ${alpha === null ? 'undefined' : alpha.toFixed(3)} against the ${grades.stopRule.alphaFloor} floor: ${grades.stopRule.status}`)
    if (grades.failedCalls > 0) process.exitCode = 1
    return
  }
  if (action === 'report') {
    const run = await loadFitnessRun(str(args, 'run', '') || undefined)
    const grades = await loadFitnessGrades(run.runId)
    const out = str(args, 'out', '')
    /* A mock run is never published: it goes to a directory you name, or nowhere. */
    if (grades.provenance === 'mock' && !out) {
      throw new Error(`Run ${run.runId} is a mock. It is not evidence and is not written to data/out. Pass --out <dir> to inspect it.`)
    }
    const dir = out ? resolve(out) : FITNESS_OUT_DIR
    const generatedAt = new Date().toISOString()
    const profiles = buildFitnessProfiles(run, grades, generatedAt)
    const gate = buildFitnessGate(profiles, generatedAt)
    for (const profile of profiles) {
      await writeOut(resolve(dir, `${profile.model.id}.json`), `${JSON.stringify(profile, null, 2)}\n`)
    }
    await writeOut(resolve(dir, 'gate.json'), `${JSON.stringify(gate, null, 2)}\n`)
    for (const [file, body] of Object.entries(jsonSchemas()).filter(([f]) => f.startsWith('fitness-'))) {
      await writeOut(resolve(SCHEMA_OUT_DIR, file), `${JSON.stringify(body, null, 2)}\n`)
    }
    const count = (status: string) => gate.entries.filter((e) => e.status === status).length
    console.log(`fitness report -> ${out ? dir : relative(ROOT, dir)}: ${profiles.length} profiles and gate.json (provenance ${gate.provenance})`)
    console.log(`  gate: ${count('pass')} pass, ${count('fail')} fail, ${count('undetermined')} undetermined of ${gate.entries.length} model-topic cells`)
    console.log(`  thresholds ${FITNESS_GATE_THRESHOLDS.status}; restraint ${grades.stopRule.status}`)
    return
  }
  console.log(`pnpm bench fitness validate                      schema-check data/fitness/items
pnpm bench fitness sources fetch [--item a,b] [--topic t] [--force]
                                                  fetch and pin each fact item's sources into data/fitness/sources/<itemId>
pnpm bench fitness cost [--scope items|pilot|full] [--samples 3]  price a run
pnpm bench fitness run [--models a,b] [--mode grounded|closed] [--samples 3] [--batch] [--mock]
                                                  answer every item, write data/fitness/runs/<runId>.json
pnpm bench fitness grade [--run <runId>] [--batch] [--mock]  judge the newest or named run into data/fitness/grades/<runId>.json
pnpm bench fitness report [--run <runId>] [--out <dir>]  profiles and the gate into data/out/fitness`)
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const command = args._[0] ?? 'help'

  switch (command) {
    case 'ingest': {
      const from = num(args, 'from', INGEST_FROM_YEAR)
      console.log(`Fetching ${INDICATORS.filter((i) => i.ingest === 'worldbank').length} World Bank indicators from ${from}...`)
      const { report, revisions } = await ingestWorldBank(from, {
        snapshot: Boolean(args.flags.get('snapshot')),
      })
      for (const r of report) {
        const status = r.error
          ? `FAILED ${r.error}`
          : `${r.countries}/${COUNTRY_ISO3.length} countries, latest ${r.latestYear}`
        console.log(`  ${r.series.padEnd(42)} ${status}`)
      }
      const failed = report.filter((r) => r.error)
      console.log(`\nWrote ${FILES.worldBank}. ${failed.length} series failed.`)
      console.log(
        `Against the previous file: ${revisions.changed} value(s) restated, ${revisions.added} added, ${revisions.removed} dropped. Logged in ${FILES.revisions}.`,
      )
      if (revisions.changed > 0) {
        for (const r of revisions.revisions.filter((x) => x.from !== null && x.to !== null).slice(0, 10)) {
          console.log(`  ${r.iso3} ${r.year} ${r.indicatorId.padEnd(30)} ${r.from} -> ${r.to}`)
        }
      }
      if (revisions.dropped?.length) {
        const byRow = new Map<string, number>()
        for (const d of revisions.dropped) byRow.set(d.indicatorId, (byRow.get(d.indicatorId) ?? 0) + 1)
        console.log(
          `Ingest rules dropped ${revisions.dropped.length} published value(s) (D157): ${[...byRow].map(([id, n]) => `${id} ${n}`).join(', ')}.`,
        )
      }
      break
    }

    case 'score':
      await score(args)
      break

    case 'diagnose':
      await diagnose(args)
      break

    case 'velocity': {
      const output = await writeVelocity()
      console.log(
        `velocity   -> ${FILES.velocity} (${Object.keys(output.countries).length} countries, ${output.exclusions.length} excluded from country-level reads)`,
      )
      break
    }

    case 'leverage': {
      const output = await writeLeverage()
      console.log(
        `leverage   -> ${FILES.leverage} (${Object.keys(output.countries).length} countries, 11 dimensions)`,
      )
      break
    }

    case 'history': {
      const output = await writeHistory(CURRENT_YEAR)
      const covered = output.countries.filter((c) => Object.values(c.dimensions).some(Boolean)).length
      console.log(
        `history    -> ${FILES.historyIndex} (${covered} countries, ${output.index.cohorts.length} cohorts, ${output.index.params.fromYear} to ${output.index.params.toYear})`,
      )
      for (const row of output.index.validation) {
        console.log(`  holdout ${row.fill.padEnd(14)} n=${String(row.n).padStart(6)}  rmse ${row.rmse.toFixed(2)}  bias ${row.bias.toFixed(2)}`)
      }
      break
    }

    case 'movers': {
      const output = await writeMovers(CURRENT_YEAR)
      const s = output.synthetic
      console.log(`movers     -> ${FILES.movers} (dataset ${output.datasetVersion}, spans ${output.params.spans.join(' and ')} years to ${output.params.endYear})`)
      console.log(`  synthetic: noise reads coherent in ${s.noise.coherentRate} of ${s.noise.datasets} (bound ${s.noise.bound}), planted in ${s.planted.coherentRate} (bound ${s.planted.bound})`)
      for (const span of output.spans) {
        console.log(`  ${span.span}-year span, ${span.baseYear} to ${span.endYear}`)
        for (const [dimension, d] of Object.entries(span.dimensions) as Array<[string, MoversDimension]>) {
          const m1 = d.m1 ? `r2 ${d.m1.r2.toFixed(2)} n=${d.m1.n} ${d.m1.reading}` : 'm1 -'
          const m2 = d.m2 ? `coh ${d.m2.statistic.toFixed(3)}/${d.m2.nullP95.toFixed(3)} pairs=${d.m2.pairs}-${d.m2.excludedPairs} ${d.m2.reading}` : 'm2 -'
          const fill = d.d174 ? `d174 r2 ${d.d174.r2.toFixed(2)}` : 'd174 -'
          const cov = d.coverage.rWithLogGdp === null ? '-' : d.coverage.rWithLogGdp.toFixed(2)
          console.log(`    ${dimension.padEnd(16)} ${d.reading.padEnd(11)} ${m1.padEnd(30)} ${m2.padEnd(38)} ${fill.padEnd(12)} entry~gdp ${cov}`)
        }
      }
      const v = output.verdict
      console.log(`  verdict (${v.span}-year): ${v.reading}; moves apart: ${v.movesApart.join(', ') || 'none'}; income-led: ${v.incomeLed.join(', ') || 'none'}`)
      break
    }

    case 'residual': {
      const output = await writeResidual()
      const weak = output.fits.filter((fit) => fit.fitStrength === 'weak')
      console.log(
        `residual   -> ${FILES.residual} (${output.fits.length} dimensions fitted, ${weak.length} weak, ${output.exclusions.length} countries without income data)`,
      )
      break
    }

    case 'br-subnational': {
      const output = await writeSubnationalOutputs(optionalNum(args, 'year'))
      console.log(
        `subnational -> ${FILES.subnationalIndex} (${output.files.length} published series)`,
      )
      break
    }

    case 'institutions': {
      const iso3 = str(args, 'country', 'BRA')
      const output = await writeInstitutionExplorer(iso3)
      console.log(
        `institutions -> ${output.written.join(', ')} (${output.institutions} institutions, drawable: ${output.drawable.join(', ') || 'none'})`,
      )
      break
    }

    case 'vdem':
      await vdem(args)
      break

    case 'unctad':
      await unctad(args)
      break
    case 'grs':
      await grs(args)
      break
    case 'wdd':
      await wdd(args)
      break
    case 'world':
      await world(args)
      break
    case 'ilostat':
      await ilostat(args)
      break
    case 'atlas':
      await atlas(args)
      break
    case 'openalex':
      await openalex(args)
      break
    case 'github':
      await github(args)
      break

    case 'research':
      await research(args)
      break

    case 'fitness':
      await fitness(args)
      break

    case 'agenda': {
      const observations = await loadObservations()
      const delphi = await loadDelphi()
      const { countries } = scoreAll(observations, {
        currentYear: CURRENT_YEAR,
        datasetVersion: DATASET_VERSION,
        delphiRun: delphi ?? undefined,
        minPanelistConfidence: num(args, 'min-panelist-confidence', 0),
      })
      await agenda(args, countries)
      break
    }

    case 'brief':
      await brief()
      break

    case 'report': {
      const { countries, diag, delphi } = await diagnose(args)
      await writeOut(FILES.report, buildReport(countries, diag, delphi))
      console.log(`report      -> ${FILES.report}`)
      break
    }

    case 'delphi': {
      const observations = await loadObservations()
      const { countries } = scoreAll(observations, { currentYear: CURRENT_YEAR })

      const models = str(args, 'models', '').split(',').map((s) => s.trim()).filter(Boolean)
      const panel = buildPanel(models.length ? models : modelsFromEnv(), num(args, 'stances', 4))
      /* --in-session <dir>: separate working sessions answer the prompts this
       * command writes, byte for byte the gateway's. See InSessionProvider and D154. */
      const inSessionDir = str(args, 'in-session', '')
      const inSession = inSessionDir ? new InSessionProvider(resolve(inSessionDir)) : null
      if (inSession) await InSessionProvider.writeContract(resolve(inSessionDir))
      const useMock = !inSession && (bool(args, 'mock') || !process.env['AI_GATEWAY_API_KEY'])

      if (useMock && !bool(args, 'mock')) {
        console.log('AI_GATEWAY_API_KEY is not set. Falling back to the deterministic mock panel.')
      }
      const provider = inSession
        ? inSession
        : useMock
          ? new MockProvider(new Map(countries.map((c) => [c.iso3, c])))
          : new GatewayProvider()

      console.log(`Panel (${provider.name}):`)
      for (const p of panel) console.log(`  ${p.stance.label.padEnd(20)} ${useMock ? 'mock' : p.model}`)

      const requestedCountries = str(args, 'countries', '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const maxCoverage = num(args, 'max-coverage', 0.5)
      /* --dimensions a,b: rescore only the cells a release dropped (D160). An
       * unknown name stops the run rather than widening it to every dimension. */
      const requestedDimensions = str(args, 'dimensions', '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const unknownDimension = requestedDimensions.find(
        (d) => !(DIMENSIONS as readonly string[]).includes(d),
      )
      if (unknownDimension) {
        console.error(`unknown dimension "${unknownDimension}". one of: ${DIMENSIONS.join(', ')}`)
        process.exitCode = 1
        break
      }
      const run = await runDelphi(countries, {
        panel,
        provider,
        rounds: num(args, 'rounds', 2),
        countries: requestedCountries,
        datasetVersion: DATASET_VERSION,
        judgeIndicators: !bool(args, 'no-judge'),
        maxCoverage,
        dimensions: requestedDimensions as Dimension[],
        concurrency: num(args, 'concurrency', 4),
        onProgress: (m) => console.log(`  ${m}`),
      })

      if (inSession && inSession.dumped.size > 0) {
        for (const [round, n] of [...inSession.dumped.entries()].sort()) {
          console.log(`${n} prompt(s) awaiting answers for ${round === 0 ? 'the indicator audit' : `round ${round}`}`)
        }
        console.log(`prompts     -> ${resolve(inSessionDir, 'prompts')}`)
        console.log('No run written. Answer the prompts, then rerun the same command.')
        break
      }
      const note = str(args, 'note', '')
      if (note) run.note = note

      /* Activation is always explicit. A full-frame run used to activate itself,
       * which put an unreviewed panel behind every Delphi surface the moment it
       * finished, and a run that lost calls looks complete. PANEL.md and the
       * research roadmap both say to activate after review; this makes the code
       * agree with them. See D106. */
      const activate = bool(args, 'activate')
      const path = await saveDelphi(run, { activate })
      console.log(`\n${run.cellEstimates.length} cell estimates, ${run.indicatorJudgements.length} indicator judgements`)
      if (run.failedCalls) {
        console.log(
          `WARNING ${run.failedCalls} of ${run.attemptedCalls ?? 0} calls failed. Cells they covered carry fewer panelists, so their IQR understates disagreement. Review before activating.`,
        )
      }
      console.log(`delphi      -> ${path}`)
      console.log(
        activate
          ? `latest      -> ${FILES.delphiLatest}`
          : 'active run   unchanged (pass --activate once you have reviewed this run)',
      )
      break
    }

    case 'prompt': {
      const stanceId = str(args, 'stance', 'institutionalist')
      const stance = STANCES.find((s) => s.id === stanceId)
      if (!stance) {
        console.error(`unknown stance "${stanceId}". one of: ${STANCES.map((s) => s.id).join(', ')}`)
        process.exitCode = 1
        break
      }
      const panelist = { id: `${stance.id}@${str(args, 'model', 'in-session')}`, model: str(args, 'model', 'in-session'), stance }

      if (bool(args, 'system')) {
        console.log(SYSTEM_RULES)
        break
      }

      const dimension = str(args, 'audit', '')
      if (dimension) {
        if (!(DIMENSIONS as readonly string[]).includes(dimension)) {
          console.error(`unknown dimension "${dimension}". one of: ${DIMENSIONS.join(', ')}`)
          process.exitCode = 1
          break
        }
        console.log(indicatorJudgementPrompt(panelist, dimension as Dimension))
        break
      }

      const observations = await loadObservations()
      const { countries } = scoreAll(observations, { currentYear: CURRENT_YEAR })
      const wanted = args._.slice(1).map((s) => s.toUpperCase())
      const picked = wanted.length ? countries.filter((c) => wanted.includes(c.iso3)) : countries
      if (!picked.length) {
        console.error(`no country matched ${wanted.join(', ')}`)
        process.exitCode = 1
        break
      }
      if (!bool(args, 'paste')) {
        console.log(picked.map((c) => round1CellPrompt(panelist, c)).join('\n\n---\n\n'))
        break
      }

      /**
       * Paste mode. One self-contained block per batch, for a panelist working in
       * a chat window with no API access. The stance and the system rules appear
       * once instead of once per country, and the JSON contract is spelled out,
       * because a chat answer has to be pasted back into a file by hand.
       */
      const batch = Math.max(1, num(args, 'batch', 4))
      const outDir = resolve(DELPHI_DIR, str(args, 'out', 'paste'))
      await mkdir(outDir, { recursive: true })
      const batches: CountryResult[][] = []
      for (let i = 0; i < picked.length; i += batch) batches.push(picked.slice(i, i + batch))

      const written: string[] = []
      for (const [i, group] of batches.entries()) {
        const n = String(i + 1).padStart(2, '0')
        const codes = group.map((c) => c.iso3).join(', ')
        const body = `${SYSTEM_RULES}

---

${stance.prompt}

---

${group.map((c) => evidenceBrief(c)).join('\n\n---\n\n')}

---

Score all nine dimensions for each of ${codes} on 0-100, against the frame set by the current benchmark country set.

The indicator-derived score is one input, not the answer. Where evidence is thin or stale, say so and use your own knowledge, and set a lower selfConfidence. Where the indicators clearly mismeasure the dimension for this country, depart from them and explain why in one or two sentences.

For each dimension also list the specific evidence you would need in order to raise your confidence. Be concrete: name a dataset, a statistic or an observable event, not "more data".

Reply with JSON only. No commentary before or after it, no markdown fence. One object per country per dimension, ${group.length * DIMENSIONS.length} objects in total, in this exact shape:

{"cellEstimates":[{"iso3":"${group[0]?.iso3 ?? 'BRA'}","dimension":"anticipation","round":1,"panelist":"${panelist.id}","model":"${panelist.model}","score":28,"selfConfidence":0.6,"rationale":"One or two sentences.","missingEvidence":["A named dataset or observable event","Another one"]}]}

The nine dimension ids, exactly: ${DIMENSIONS.join(', ')}.
`
        const file = resolve(outDir, `${stance.id}-${n}.txt`)
        await writeFile(file, body, 'utf8')
        written.push(`${file}  (${codes})`)
      }
      /**
       * The kickoff message. A chat model cannot run this CLI, so it is told to
       * fetch the bundles it needs by raw URL. Regenerated with the bundles so
       * the file list can never drift from what is on disk.
       */
      const rel = (f: string) => `data/delphi/${str(args, 'out', 'paste')}/${f}`
      /**
       * A model with a checkout reads the files. A model in a browser fetches
       * them. Same bundles either way, so only the address changes.
       */
      const local = bool(args, 'local')
      const at = (path: string) => (local ? path : rawHref(path))
      const list = batches
        .map((group, i) => {
          const n = String(i + 1).padStart(2, '0')
          return `${i + 1}. ${at(rel(`${stance.id}-${n}.txt`))}  (${group
            .map((c) => c.iso3)
            .join(', ')})`
        })
        .join('\n')
      const start = `# You are a panelist on the National Capability Benchmark

Your stance is **${stance.label}**. Hold it for every country. Do not drift toward a
neutral view, and do not soften a score because you imagine other panelists disagree.

> ${stance.prompt}

## What to do

Work through these ${batches.length} files in order. ${
        local ? 'Read each one from the repository' : 'Fetch each one'
      }, and answer it before you open the next. Each file is self-contained: it carries the rules, your
stance, the evidence briefs, and the exact JSON shape to reply with.

${list}

## Rules that decide whether your run is usable

- Reply with JSON only. No commentary, no markdown fence. One object per country
  per dimension.
- Answer **one file per message**. Do not batch several files into one reply, and
  do not summarise. If a reply would be cut off, say so and split it yourself.
- The indicator-derived score in each brief is an input, not the answer. You are
  being asked because the indicators mismeasure some countries. Depart from them
  when you can say why in one or two sentences.
- Low confidence is a real answer. \`selfConfidence\` of 0.3 with an honest
  rationale is worth more than a confident guess.
- Do not invent statistics. Reason from the brief plus what you reliably know.
- Coordination and Trust have thin source evidence. Trust has one social-trust
  measure and one 2019 contract-enforcement measure where both are observed, but
  court performance and several institutional and social rows remain gaps. Treat
  the source-backed score as the measured baseline. Your Delphi estimate is an
  interpretation layer, not a replacement. Keep model self-confidence separate
  from source confidence.

## Background, only if you want it

- Method and provenance rules: ${at('docs/PANELIST-BRIEF.md')}
- Known artefacts, where the model is wrong about the world: ${at('docs/KNOWN-ARTEFACTS.md')}

Start with file 1.
`
      const startFile = resolve(outDir, `00-START-${stance.id}.md`)
      await writeFile(startFile, start, 'utf8')

      console.log(`${written.length} paste bundle(s) for stance "${stance.id}", ${batch} country/countries each\n`)
      console.log(`  ${startFile}  <- give this to the chat model first`)
      for (const w of written) console.log(`  ${w}`)
      console.log(`\nPaste one file per message. Save each reply, then merge with bench merge.`)
      break
    }

    case 'merge': {
      /**
       * Merges the JSON replies a panelist pasted back from a chat window into one
       * run file. Accepts either a bare array of cells or an object carrying
       * `cellEstimates`, because chat models return both. Later files win on a
       * repeated country-dimension pair, so re-pasting a corrected reply fixes it.
       */
      const stanceId = str(args, 'stance', '')
      const stance = STANCES.find((st) => st.id === stanceId)
      if (!stance) {
        console.error(`--stance is required. one of: ${STANCES.map((st) => st.id).join(', ')}`)
        process.exitCode = 1
        break
      }
      const model = str(args, 'model', '')
      if (!model) {
        console.error('--model is required, for example --model "gpt-5 (chat, in-session)"')
        process.exitCode = 1
        break
      }
      const inDir = resolve(DELPHI_DIR, str(args, 'in', 'replies'))
      const files = (await readdir(inDir)).filter((f) => f.endsWith('.json')).sort()
      if (!files.length) {
        console.error(`no .json files in ${inDir}`)
        process.exitCode = 1
        break
      }

      const panelistId = `${stance.id}@${model}`
      const byKey = new Map<string, Record<string, unknown>>()
      let read = 0
      for (const f of files) {
        const raw = JSON.parse(await readFile(resolve(inDir, f), 'utf8')) as unknown
        const list = Array.isArray(raw)
          ? raw
          : ((raw as { cellEstimates?: unknown[] }).cellEstimates ?? [])
        for (const cell of list as Array<Record<string, unknown>>) {
          read++
          byKey.set(`${String(cell['iso3'])}:${String(cell['dimension'])}`, {
            ...cell,
            round: cell['round'] ?? 1,
            panelist: panelistId,
            model,
          })
        }
      }

      const run = {
        runId: `${str(args, 'run-id', `chat-${stance.id}`)}`,
        generatedAt: str(args, 'generated-at', new Date().toISOString()),
        provenance: 'in_session',
        datasetVersion: str(args, 'dataset-version', 'unknown'),
        countrySet: [...new Set([...byKey.values()].map((cell) => String(cell['iso3'])))].sort(),
        scope: 'subset',
        maxCoverage: 1,
        promptVersion: 'chat',
        note: str(
          args,
          'note',
          `Pasted into ${model} through its chat interface, taking the ${stance.label} stance. One panelist, one round. Not a panel: the median is one opinion and the IQR is zero.`,
        ),
        panel: [{ panelist: panelistId, model, stance: `${stance.label} (N=1, not a panel)` }],
        rounds: 1,
        cellEstimates: [...byKey.values()],
        indicatorJudgements: [],
      }

      const outFile = resolve(DELPHI_DIR, str(args, 'out', `chat-${stance.id}.json`))
      await writeFile(outFile, `${JSON.stringify(run, null, 2)}\n`, 'utf8')
      console.log(`read ${read} cell(s) from ${files.length} file(s), ${byKey.size} unique after dedupe`)
      console.log(`merge       -> ${outFile}`)
      console.log(`\nNow run: pnpm bench validate`)
      break
    }

    case 'cost': {
      const observations = await loadObservations()
      const { countries } = scoreAll(observations, { currentYear: CURRENT_YEAR })
      const models = str(args, 'models', '').split(',').map((s) => s.trim()).filter(Boolean)
      const requestedCountries = str(args, 'countries', '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const pickedCountries = requestedCountries.length
        ? countries.filter((country) => requestedCountries.includes(country.iso3))
        : countries
      const est = estimateCost({
        countries: pickedCountries,
        models: models.length ? models : modelsFromEnv(),
        stances: num(args, 'stances', 4),
        rounds: num(args, 'rounds', 2),
        judgeIndicators: !bool(args, 'no-judge'),
        maxCoverage: num(args, 'max-coverage', 0.5),
      })

      console.log(
        `\n${est.calls.total} calls (${est.calls.cell} cell, ${est.calls.audit} audit) across ${est.perPanelist.length} panelists`,
      )
      console.log(
        `${(est.tokens.input / 1000).toFixed(0)}k input tokens, ${(est.tokens.output / 1000).toFixed(0)}k output tokens\n`,
      )
      for (const p of est.perPanelist) {
        console.log(
          `  ${p.panelist.padEnd(20)} ${p.model.padEnd(28)} $${p.usd.toFixed(2)}${p.verifiedPrice ? '' : '  (price unverified)'}`,
        )
      }
      console.log(`\n  ${'TOTAL'.padEnd(49)} $${est.usdTotal.toFixed(2)}`)
      console.log(
        `\nPrompt sizes are measured from the prompts this repo builds now, so re-run this after any prompt or registry change.`,
      )
      console.log(
        `Assumes ${CHARS_PER_TOKEN} chars per token and a ${OUTPUT_TOKENS.thinkingMultiplier}x thinking multiplier on output.`,
      )
      console.log(`List prices last verified ${LAST_VERIFIED}. The gateway may add margin.`)
      if (est.anyUnverifiedPrice) {
        console.log(`Some prices are unverified. Check the vendor page before quoting a figure.`)
      }
      break
    }

    case 'probe': {
      const search = str(args, 'search', '')
      if (search) {
        const wired = registrySeries()
        const hits = await searchCatalogue(new RegExp(search, 'i'))
        console.log(`${hits.length} series whose name matches /${search}/i\n`)
        for (const h of hits.slice(0, num(args, 'limit', 40))) {
          const mark = wired.has(h.series) ? ' (wired)' : ''
          console.log(
            `  ${h.series.padEnd(28)} db${String(h.sourceId).padEnd(4)} ${h.name.slice(0, 70)}${mark}`,
          )
        }
        if (hits.length > num(args, 'limit', 40)) {
          console.log(`  ... ${hits.length - num(args, 'limit', 40)} more. Narrow the pattern or raise --limit.`)
        }
        console.log('\nA listed series may still answer nothing. Probe it with --series before believing it.')
        break
      }
      const raw = str(args, 'series', '')
      if (!raw) {
        console.log('Give the series to test: pnpm bench probe --series IC.FRM.CORR.ZS,IQ.CPA.FINQ.XQ')
        console.log('Add @<id> to a code to name its database: IC.LGL.CRED.XQ@1')
        break
      }
      const wired = registrySeries()
      const requests = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((token) => {
          const [series, id] = token.split('@')
          const request: ProbeRequest = { series: series as string }
          if (id) request.sourceId = Number(id)
          return request
        })
      const already = requests.filter((r) => wired.has(r.series)).map((r) => r.series)
      if (already.length > 0) {
        console.log(`Already in the registry, probing anyway: ${already.join(', ')}`)
      }
      const from = num(args, 'from', 2010)
      console.log(
        `Probing ${requests.length} series against ${COUNTRY_ISO3.length} countries, ${from} onward...`,
      )
      const results = await probeSeries(requests, from)
      if (args.flags.get('json')) {
        console.log(JSON.stringify({ from, countrySet: COUNTRY_ISO3.length, results }, null, 2))
        break
      }
      console.log(
        `\n${'series'.padEnd(30)} ${'db'.padEnd(3)} ${'cov'.padEnd(7)} ${'latest'.padEnd(6)} ${'r(GDP)'.padEnd(7)} verdict`,
      )
      for (const r of results) {
        const cov = `${r.countries}/${r.countrySet}`
        const verdict = [r.usable ? 'usable' : r.failures.join('; '), ...r.flags].join('; ')
        console.log(
          `${r.series.padEnd(30)} ${String(r.sourceId).padEnd(3)} ${cov.padEnd(7)} ${String(r.latestYear ?? '').padEnd(6)} ${String(r.gdpPearson ?? '').padEnd(7)} ${verdict}`,
        )
      }
      const usable = results.filter((r) => r.usable).length
      console.log(
        `\n${usable} of ${results.length} pass coverage, recency and spread.`,
      )
      console.log(
        'A pass is a candidate, not a decision: read what it measures before writing a registry row. r(GDP) is a finding, not a gate (D118).',
      )
      break
    }

    case 'post': {
      await postFacts(args)
      break
    }

    case 'validate': {
      const problems = [
        ...(await validateDelphiRuns()),
        ...(await validateEvidence()),
        ...(await validateNoCaseNotes()),
        ...(await validateResearchRuns()),
        ...(await validateGlobalInstitutions()),
        ...(await validateInstitutionNetwork()),
        ...(await validateSubnational()),
        ...(await validatePosts()),
      ]
      printEvidenceGrid(buildEvidenceGrid(await loadEvidence(), await loadNoCaseNotes()))
      if (args.flags.get('fetch')) {
        console.log('Checking evidence source URLs against the live web...')
        problems.push(...(await checkEvidenceUrls()))
      }
      if (problems.length === 0) {
        console.log('All Delphi runs, evidence records, institutional networks and subnational files pass validation.')
        break
      }
      for (const p of problems) console.log(`  ${p.file.padEnd(46)} ${p.problem}`)
      const errors = problems.filter((p) => p.severity === 'error').length
      console.log(`\n${problems.length} finding(s), ${errors} error(s).`)
      if (errors > 0) process.exitCode = 1
      break
    }

    case 'all': {
      await ingestWorldBank(num(args, 'from', INGEST_FROM_YEAR), {
        snapshot: Boolean(args.flags.get('snapshot')),
      })
      const subnational = await writeSubnationalOutputs()
      console.log(`subnational -> ${FILES.subnationalIndex} (${subnational.files.length} published series)`)
      await score(args)
      await world(args)
      const { countries, diag, delphi } = await diagnose(args)
      await writeOut(FILES.report, buildReport(countries, diag, delphi))
      console.log(`report      -> ${FILES.report}`)
      await agenda(args, countries)
      await brief()
      break
    }

    default:
      console.log(`National Capability Benchmark

  pnpm bench ingest    [--from 1960] [--snapshot]  fetch World Bank series into data/observations
  pnpm bench score                        normalize, score, write index.json, one file per country, table.csv
  pnpm bench delphi    [--mock] [--rounds 2] [--countries BRA,IND] [--models a,b]
                       [--in-session <dir>] [--note text]  write the prompts for separate sessions to answer, then assemble the run
                       [--max-coverage 0.5] [--no-judge] [--concurrency 4] [--activate]
                       [--dimensions anticipation,experimentation]  rescore only the cells a release dropped (D160)
                       0.5 reviews thin dimensions; use 1 for all nine dimensions
  pnpm bench diagnose                     correlations, redundancy, GDP-sensitivity test
  pnpm bench velocity                     write the provisional five-year velocity fixture
  pnpm bench leverage                     write the provisional leverage fixture
  pnpm bench residual                     write the provisional wealth-residual fixture
  pnpm bench history                      write the provisional reconstructed history: replay, fill, holdout test, cohorts
  pnpm bench movers                       read capability change against income change, in aggregate, offline (D175)
  pnpm bench br-subnational [--year 2024]          fetch the registered Brazil subnational series
  pnpm bench institutions [--country BRA]  project the institution map into the explorer feed, one file per lexicon
  pnpm bench vdem     fetch                fetch and parse V-Dem v16 civil society, court compliance and the polarization and turnout checks
  pnpm bench unctad   fetch                fetch and parse the pinned UNCTADstat export concentration index
  pnpm bench grs      fetch                fill tax revenue from the pinned OECD Global Revenue Statistics where the World Bank has no value (run after ingest)
  pnpm bench world    fetch                every World Bank economy and its population, then how much of the world the benchmark covers (D204)
  pnpm bench wdd      fetch                read the pinned OECD top 10% wealth share, a condition beside Shared purpose (D191)
  pnpm bench ilostat  fetch [--only ltu|informality]  ILOSTAT: long-term unemployment share behind its gate, and the informal employment rate (a condition)
  pnpm bench atlas    fetch                new export products rate from the pinned Growth Lab HS92 4-digit file (about 450 MB)
  pnpm bench openalex fetch [--mailto a@b] count the OpenAlex top 10% cited share, pin counts and requests
  pnpm bench github   fetch [--commit sha|latest]  new public repositories from the pinned GitHub Innovation Graph CSV, access gate applied
  pnpm bench research inventory           write the deterministic country-gap research inventory
  pnpm bench research scout               ask AI for bounded, unpublished research leads
  pnpm bench research critique --in FILE  red-team a scout run; still cannot approve publication
  pnpm bench prompt    [BRA IND ...] [--stance wealth_sceptic] [--system] [--audit trust]
                       [--paste] [--batch 4] [--out paste] [--local]
                                          print the exact panel prompt; --paste writes chat-ready bundles
  pnpm bench merge     --stance X --model "gpt-5 (chat)" [--in replies] [--out file.json]
                                          merge pasted chat replies into one run file
  pnpm bench cost      [--rounds 2] [--stances 4] [--models a,b] [--countries BRA,IND]
                       [--max-coverage 0.5] [--no-judge]
                       0.5 reviews thin dimensions; use 1 for all nine dimensions
                                          measure the prompts and price the panel run
  pnpm bench probe     --search <regex> [--limit 40]             find World Bank series by name, with the database each needs
  pnpm bench probe     --series a,b[@db] [--from 2010] [--json]  test candidate World Bank series before wiring them
  pnpm bench fitness  validate | cost [--scope items|pilot|full] [--samples 3] | run [--models a,b] [--mode m] [--batch] [--mock] | grade [--run id] | report [--run id]
                                          public AI fitness (D168): check the item set, price a run, answer it, grade it, report it
  pnpm bench validate  [--fetch]          schema-check Delphi, evidence, institution and subnational data; --fetch live-checks evidence URLs
  pnpm bench report                       write the findings report
  pnpm bench agenda    [BRA IND ...] [--lang pt-BR]
                                          write the capability agenda, JSON plus one markdown per lexicon
  pnpm bench brief                        write the two-page brief from the release files, one markdown per language
  pnpm bench all                          ingest, score, world, diagnose, report, agenda, brief
`)
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
})
