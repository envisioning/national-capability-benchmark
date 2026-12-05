import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import {
  COUNTRIES,
  ChallengeRecord,
  ChallengeSubmission,
  DIMENSIONS,
  type Dimension,
} from '@ncb/core'
import { loadCountry } from '@/lib/data'
import { appendRepoText } from '@/lib/files'
import { objectionDetailHref } from '@/lib/links'

export const runtime = 'nodejs'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ iso3: string; dimension: string }> },
) {
  const { iso3: rawIso3, dimension: rawDimension } = await params
  const iso3 = rawIso3.toUpperCase()
  const dimension = rawDimension as Dimension

  if (!COUNTRIES.some((country) => country.iso3 === iso3)) {
    return NextResponse.json({ error: 'unknown country' }, { status: 404 })
  }
  if (!DIMENSIONS.includes(dimension)) {
    return NextResponse.json({ error: 'unknown dimension' }, { status: 404 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'request body must be JSON' }, { status: 400 })
  }
  const submission = ChallengeSubmission.safeParse(body)
  if (!submission.success) {
    return NextResponse.json(
      { error: 'argument must be between 20 and 4000 characters, with an optional valid source URL' },
      { status: 400 },
    )
  }

  const country = await loadCountry(iso3)
  const result = country?.dimensions[dimension]
  if (!result || result.score === null) {
    return NextResponse.json({ error: 'this dimension has no score to challenge' }, { status: 409 })
  }

  const submittedAt = new Date().toISOString()
  const record = ChallengeRecord.parse({
    kind: 'dispute',
    id: `dispute-${submittedAt.replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`,
    target: {
      iso3,
      dimension,
      value: result.score,
      confidence: result.confidence,
    },
    argument: submission.data.argument,
    ...(submission.data.sourceUrl ? { sourceUrl: submission.data.sourceUrl } : {}),
    submittedAt,
    status: 'submitted',
  })

  /* The ledger is a file in the repository. A host with no writable disk
   * (the Cloudflare Worker) cannot keep it, so it says so instead of
   * pretending the record was stored. */
  try {
    await appendRepoText(
      `data/disputes/${submittedAt.slice(0, 10)}.jsonl`,
      `${JSON.stringify(record)}\n`,
    )
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
    if (code === 'EROFS') {
      return NextResponse.json({ error: 'submissions are not stored on this host' }, { status: 503 })
    }
    throw error
  }

  return NextResponse.json(
    { id: record.id, href: objectionDetailHref(record.id) },
    { status: 201 },
  )
}
