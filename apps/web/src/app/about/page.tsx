import type { Metadata } from 'next'
import Link from 'next/link'
import {
  COUNTRIES,
  DATASET_VERSION,
  INDICATORS,
  isDeclaredGap,
  REPO_URL,
  docHref,
  isScored,
  LIMITS_DOC,
  PROGRAM_URLS,
} from '@ncb/core'
import {
  Empty,
  FactStrip,
  Headline,
  Note,
  PageTitle,
  Section,
  type Fact,
} from '@/components/ui'
import { MISSING_DATA_HINT, loadDiagnostics, loadIndex } from '@/lib/data'
import { countryLayer } from '@/lib/layers'
import {
  agendasHref,
  objectionsHref,
  changelogHref,
  changelogReleaseHref,
  contactHref,
  countriesHref,
  countryLayerHref,
  decisionsHref,
  diagnosticsHref,
  gapsHref,
  glossaryHref,
  indicatorsHref,
  limitsHref,
  methodHref,
  supportHref,
  thesisHref,
} from '@/lib/links'
import { readWealthTracking } from '@/lib/wealth'
import { capitalize, countWord } from '@/lib/words'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'About, NCB',
  description:
    'What the National Capability Benchmark is made of, who built it, what it refuses to do, and where to start reading.',
}

/**
 * The object, not the argument.
 *
 * This page says what the benchmark is made of, what stage it is at, what it
 * will not do and how to argue with it. Why capability is worth measuring is
 * the thesis page's job, and the claim is stated there once. See D75.
 */
export default async function AboutPage() {
  const [data, diag] = await Promise.all([loadIndex(), loadDiagnostics()])
  if (!data) return <Empty hint={MISSING_DATA_HINT} />

  /* The count of wealth-tracking dimensions is computed, never typed into the
     copy: the thesis prints the same figure and a hand-written one drifts the
     first time a re-ingest moves a correlation across the line. */
  const tracking = diag ? readWealthTracking(diag).tracking.length : null
  const brazilLayer = countryLayer('BRA')
  const wired = INDICATORS.filter(isScored).length
  const gaps = INDICATORS.filter(isDeclaredGap).length

  const facts: Fact[] = [
    {
      label: 'Dataset',
      value: data.version ?? DATASET_VERSION,
      href: changelogReleaseHref(data.version ?? DATASET_VERSION),
      note: 'Adding a country rebases every score and bumps the major number.',
    },
    {
      label: 'Countries',
      value: COUNTRIES.length,
      href: countriesHref,
      note: 'All of them set the frame that every score is measured against.',
    },
    {
      label: 'Indicators',
      value: `${wired} of ${INDICATORS.length}`,
      href: indicatorsHref,
      note: `${gaps} are declared gaps. They stay in the registry and lower confidence.`,
    },
    {
      label: 'Generated',
      value: data.generatedAt.slice(0, 10),
      href: changelogHref,
      note: 'Every published number comes from this run.',
    },
  ]

  return (
    <>
      <PageTitle>What this benchmark is</PageTitle>
      <Headline>
        NCB is a research prototype from Envisioning. It scores {COUNTRIES.length} countries on
        nine capabilities using public data, gives every score its own confidence value, and
        publishes no overall ranking.
      </Headline>

      <Section
        title="What is in the current release"
        hint="How big the dataset is, how much of it is measured, and when it last ran."
      >
        <FactStrip facts={facts} />
        <p className="mt-6 max-w-3xl text-lg leading-relaxed">
          Raw values carry their source and their year. The pipeline drops missing values and
          never fills them in, so a thin dimension shows low confidence. Why any of this is worth
          measuring is the{' '}
          <Link href={thesisHref} className="underline underline-offset-4">
            thesis
          </Link>
          , which also shows how much of the claim the data supports.
        </p>
      </Section>

      <Section
        title="What it will not do"
        hint="Four things it does not do."
      >
        <ul className="max-w-3xl list-disc space-y-3 pl-5 text-lg leading-relaxed">
          <li>
            No overall score. An average of the nine capabilities would hide where a country is
            strong and where it is weak.
          </li>
          <li>
            No ranking table and no league position. A country sits in a distribution, and its
            confidence sits beside it.
          </li>
          <li>
            No policy advice. The{' '}
            <Link href={agendasHref()} className="underline underline-offset-4">
              agendas
            </Link>{' '}
            say what to raise and what to measure first, computed from the data, and stop there.
          </li>
          <li>
            No score from a language model. Panel estimates stay in their own field, are labeled
            as estimates, and never enter a published capability score.
          </li>
        </ul>
      </Section>

      <Section
        title="Where it is weak"
        hint="The benchmark is early, and these are its current failures."
      >
        <p className="max-w-3xl text-lg leading-relaxed">
          {tracking === null
            ? 'Some capabilities correlate closely enough with income that the current indicators cannot separate the two.'
            : `${capitalize(countWord(tracking))} of the nine capabilities correlate closely enough with income that the current indicators cannot separate the two.`}{' '}
          Several dimensions rest on thin evidence, and the Delphi layer has no reviewed panel run
          behind it yet. All of that is written down:
        </p>
        <ul className="mt-6 max-w-3xl list-disc space-y-3 pl-5 text-lg leading-relaxed">
          <li>
            The{' '}
            <Link href={limitsHref} className="underline underline-offset-4">
              limits
            </Link>{' '}
            record every place the data is wrong about the world, from{' '}
            <a href={docHref(LIMITS_DOC)} className="underline underline-offset-4">
              {LIMITS_DOC}
            </a>
            .
          </li>
          <li>
            The{' '}
            <Link href={diagnosticsHref} className="underline underline-offset-4">
              diagnostics
            </Link>{' '}
            test the model against itself: wealth sensitivity, redundant indicators, dimensions
            that overlap.
          </li>
          <li>
            The{' '}
            <Link href={decisionsHref} className="underline underline-offset-4">
              decision log
            </Link>{' '}
            holds each methodological choice, what it costs and what evidence would overturn it.
          </li>
          <li>
            The{' '}
            <Link href={objectionsHref} className="underline underline-offset-4">
              challenge page
            </Link>{' '}
            is where you file an objection, a dataset for a gap or a documented delivery.
          </li>
        </ul>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed">
          The code, data and documents are in the{' '}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            open repository on GitHub
          </a>
          . You can trace every number to the series it came from.
        </p>
      </Section>

      <Section
        title="Who built it"
        hint="Envisioning researches how societies anticipate and act on change. The benchmark is part of that work."
      >
        <p className="max-w-3xl text-lg leading-relaxed">
          <a href="https://envisioning.com" className="underline underline-offset-4" rel="noopener">
            Envisioning
          </a>{' '}
          is a research institute that studies how institutions adapt to technological change. This
          benchmark is the national half of its{' '}
          <a href={PROGRAM_URLS.program} className="underline underline-offset-4" rel="noopener">
            adaptive capacity research
          </a>
          . The{' '}
          <a href={PROGRAM_URLS.organizations} className="underline underline-offset-4" rel="noopener">
            Organizational Capability Benchmark
          </a>{' '}
          applies the same nine capabilities to one organization, which assesses itself, and{' '}
          <a href={PROGRAM_URLS.hindsight} className="underline underline-offset-4" rel="noopener">
            Hindsight
          </a>{' '}
          grades published forecasts against what happened.
        </p>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed">
          Brazil is the first field case, and it
          gets no special treatment in the model. It does have a layer of its own: the{' '}
          {brazilLayer ? (
            <Link href={countryLayerHref(brazilLayer)} className="underline underline-offset-4">
              Brazilian layer
            </Link>
          ) : (
            'Brazilian layer'
          )}{' '}
          carries the institution map and the subnational spread in Portuguese. The benchmark
          itself is published once, in English.
        </p>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed">
          Envisioning is looking for institutional partners to sharpen the method, close gaps with
          comparable data, and connect a diagnosis to an intervention.{' '}
          <Link href={supportHref} className="underline underline-offset-4">
            Support
          </Link>{' '}
          says what backing the work looks like. Anything else goes to{' '}
          <Link href={contactHref} className="underline underline-offset-4">
            contact
          </Link>
          .
        </p>
      </Section>

      <Section
        title="Where to start"
        hint="Four kinds of reader, and the page each one should open first."
      >
        <dl className="max-w-3xl space-y-5 text-lg leading-relaxed">
          <div>
            <dt className="font-medium">If you report on a country</dt>
            <dd className="mt-1">
              Open its{' '}
              <Link href={countriesHref} className="underline underline-offset-4">
                profile
              </Link>{' '}
              for its nine scores, then the{' '}
              <Link href={limitsHref} className="underline underline-offset-4">
                limits
              </Link>{' '}
              before you quote a number. Confidence sits beside every score and belongs in the
              sentence with it.
            </dd>
          </div>
          <div>
            <dt className="font-medium">If you work inside government</dt>
            <dd className="mt-1">
              Start at your country&apos;s{' '}
              <Link href={agendasHref()} className="underline underline-offset-4">
                agenda
              </Link>
              . It names what to raise, what to measure first and what to hold, computed from the
              scores rather than recommended by us.
            </dd>
          </div>
          <div>
            <dt className="font-medium">If you do research</dt>
            <dd className="mt-1">
              The{' '}
              <Link href={methodHref} className="underline underline-offset-4">
                method
              </Link>{' '}
              explains the scoring, the{' '}
              <Link href={diagnosticsHref} className="underline underline-offset-4">
                diagnostics
              </Link>{' '}
              test the model against itself, the{' '}
              <Link href={glossaryHref} className="underline underline-offset-4">
                glossary
              </Link>{' '}
              defines every term this project invents, and the output directory is a Frictionless
              data package with a schema per published shape.
            </dd>
          </div>
          <div>
            <dt className="font-medium">If you want to help</dt>
            <dd className="mt-1">
              <Link href={supportHref} className="underline underline-offset-4">
                Ways to help
              </Link>{' '}
              lists every way to help, cheapest first. The fastest useful one is naming a dataset for
              an{' '}
              <Link href={gapsHref} className="underline underline-offset-4">
                open gap
              </Link>
              .
            </dd>
          </div>
        </dl>
        <Note>
          Check the confidence before quoting a score. A thin dimension rests on one or two
          indicators, and the viewer marks it wherever it is drawn.
        </Note>
      </Section>
    </>
  )
}
