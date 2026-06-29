import type { NormalizedPerson, PersonStatus } from '@/types/person'
import type { SourceSyncResult } from '@/types/source'
import { normalizeCedula } from '@/lib/matching/normalizer'

const BASE_URL = 'https://venezuelatebusca.com'
const DATA_ENDPOINT = '/_root.data'

const FETCH_HEADERS = {
  Accept: '*/*',
  'Accept-Language': 'es,en;q=0.9',
  Referer: `${BASE_URL}/`,
  'User-Agent': 'Mozilla/5.0 (compatible; ReencuentroVE/1.0; +https://reencuentrove.org)',
}

// ─── Remix turbo-stream decoder ───────────────────────────────────────────────
// The /_root.data endpoint returns an array where objects use {"_N": M} notation:
//   N = index of the key string in the array
//   M = index of the value in the array
// Negative indices (-5, -7) represent null.
type TurboVal = string | number | boolean | null | TurboVal[] | { [k: string]: TurboVal }

function decodeTurboStream(arr: unknown[]): TurboVal {
  function resolve(idx: number): TurboVal {
    if (idx < 0) return null
    const item = arr[idx]
    if (item === null || item === undefined) return null
    if (typeof item !== 'object') return item as string | number | boolean
    if (Array.isArray(item)) return (item as number[]).map(resolve)
    const out: { [k: string]: TurboVal } = {}
    for (const [k, v] of Object.entries(item as Record<string, number>)) {
      const keyName = arr[parseInt(k.slice(1))] as string
      out[keyName] = resolve(v)
    }
    return out
  }
  return resolve(0)
}

// ─── API types (confirmed from live network inspection) ───────────────────────
interface VTBReporter {
  name?: string | null
  phone?: string | null
  email?: string | null
}

interface VTBSource {
  id: string
  source: string // "form" | "hospital_list" | "r4_conecta" | "persons_list"
  sourceId?: string | null
  notes?: string | null
}

interface VTBPerson {
  id: string
  firstName: string
  lastName: string
  idNumber?: string | null
  age?: number | null
  gender?: string | null  // "female" | "male"
  lastSeen?: string | null
  description?: string | null
  status?: string | null
  photoUrl?: string | null
  createdAt: string
  updatedAt: string
  lastActivityAt?: string | null
  reporter?: VTBReporter | null
  foundNote?: string | null
  finder?: unknown
  hospitalName?: string | null
  hospitalStatus?: string | null // "admitted"
  sources?: VTBSource[]
  tips?: unknown[]
}

interface VTBPagination {
  page: number
  hasMore: boolean
}

// ─── Mapping helpers ──────────────────────────────────────────────────────────
function resolveStatus(p: VTBPerson): PersonStatus {
  if (p.hospitalStatus === 'admitted') return 'hospitalized'
  if (p.foundNote || p.hospitalName) return 'found'
  return 'missing'
}

function resolveContact(reporter: VTBReporter | null | undefined): string | undefined {
  if (!reporter) return undefined
  return reporter.phone ?? reporter.email ?? reporter.name ?? undefined
}

function toTitleCase(str: string): string {
  return str.replace(/\b\p{L}/gu, (c) => c.toUpperCase())
}

function toNormalizedPerson(p: VTBPerson): NormalizedPerson {
  // Title-case on ingest because VTB stores many names in all-lowercase.
  // Normalisation for matching happens separately at search time.
  const fullName = toTitleCase(
    [p.firstName, p.lastName].filter(Boolean).join(' ')
  )
  return {
    id: '',
    source: 'venezuelatebusca',
    source_id: p.id,
    full_name: fullName,
    age: p.age ?? undefined,
    gender: p.gender ?? undefined,
    cedula: p.idNumber ? normalizeCedula(p.idNumber) : undefined,
    last_seen_location: p.lastSeen ?? undefined,
    current_location: p.hospitalName ?? undefined,
    photo_url: p.photoUrl ? `${BASE_URL}${p.photoUrl}` : undefined,
    status: resolveStatus(p),
    is_minor: typeof p.age === 'number' ? p.age < 18 : false,
    reported_by_contact: resolveContact(p.reporter),
    source_url: `${BASE_URL}/?query=${encodeURIComponent([p.firstName, p.lastName].join(' '))}`,
    synced_at: new Date(),
  }
}

// ─── Fetch a single page ──────────────────────────────────────────────────────
export interface VTBPageResult {
  records: NormalizedPerson[]
  hasMore: boolean
  page: number
  stats?: { total: number; missing: number; found: number }
}

export async function fetchVenezuelaTeBuscaPage(page: number): Promise<VTBPageResult> {
  const url = `${BASE_URL}${DATA_ENDPOINT}?page=${page}`
  const response = await fetch(url, {
    headers: FETCH_HEADERS,
    next: { revalidate: 0 },
  })

  if (!response.ok) {
    throw new Error(`venezuelatebusca HTTP ${response.status} on page ${page}`)
  }

  const arr = (await response.json()) as unknown[]
  const decoded = decodeTurboStream(arr) as Record<string, unknown>

  // Remix route structure: { "routes/_index": { data: { persons, pagination, stats } } }
  const routeData = (
    (decoded['routes/_index'] as Record<string, unknown>)?.data as Record<string, unknown>
  )

  if (!routeData) {
    throw new Error('Unexpected response shape — route data not found')
  }

  const persons = (routeData.persons as VTBPerson[] | null) ?? []
  const pagination = routeData.pagination as VTBPagination | null
  const statsRaw = routeData.stats as Record<string, number> | null

  return {
    records: persons.map(toNormalizedPerson),
    hasMore: pagination?.hasMore ?? false,
    page: pagination?.page ?? page,
    stats: statsRaw
      ? { total: statsRaw.total, missing: statsRaw.missing, found: statsRaw.found }
      : undefined,
  }
}

// ─── Full paginated sync ──────────────────────────────────────────────────────
// maxPages limits how many pages are fetched per cron invocation.
// 77k records ÷ 24 per page ≈ 3,200 pages total.
// At 10 pages/run × every 5 min = full refresh every ~26 hours.
// Upsert is idempotent so re-running is always safe.
export async function syncVenezuelaTeBusca(
  upsertFn: (records: NormalizedPerson[]) => Promise<{ upserted: number; errors: number }>,
  startPage = 1,
  maxPages = 10
): Promise<SourceSyncResult> {
  let fetched = 0
  let upserted = 0
  let errors = 0
  let page = startPage
  let hasMore = true

  while (hasMore && page < startPage + maxPages) {
    const result = await fetchVenezuelaTeBuscaPage(page)
    fetched += result.records.length
    const batch = await upsertFn(result.records)
    upserted += batch.upserted
    errors += batch.errors
    hasMore = result.hasMore
    page++
  }

  return { source: 'venezuelatebusca', fetched, upserted, errors, synced_at: new Date() }
}
