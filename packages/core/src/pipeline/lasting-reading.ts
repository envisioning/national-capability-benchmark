import type { Dimension } from '../model/index.js'

/** The shape `bench lasting` publishes, apart from the reader-safe viewer code. See D214. */
export type LastingYear = {
  year: number
  /** The gap on the rows readable that year, null when the year is not readable. */
  gap: number | null
  rows: string[]
  held: boolean | null
}

export type LastingReading = 'lasting' | 'recent' | 'one-row' | 'unread'

export type LastingCase = {
  iso3: string
  country: string
  dimension: Dimension
  gap: number
  score: number
  peerMedian: number
  rows: string[]
  /** The rows without which the gap goes: empty when the row test passes. */
  carriedBy: string[]
  years: LastingYear[]
  reading: LastingReading
}

export type LastingFile = {
  generatedAt: string
  datasetVersion: string
  params: { currentYear: number; spans: number[]; gapFloor: number; holdFloor: number; peers: number }
  summary: {
    cases: number
    lasting: number
    recent: number
    oneRow: number
    unread: number
    /** Cases with every past year readable, whatever the row test says. */
    timeTested: number
    heldShare: number | null
    chanceShare: number | null
  }
  cases: LastingCase[]
}
