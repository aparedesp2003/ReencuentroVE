import type { NormalizedPerson } from '@/types/person'
import type { SourceSyncResult } from '@/types/source'
import { normalizeName, normalizeCedula } from '@/lib/matching/normalizer'

// API shape is inferred from public network requests on venezuelatebusca.com.
// Update field mappings if their API response changes.
interface VTBRecord {
  id: string | number
  nombre: string
  apellido?: string
  edad?: number
  sexo?: string
  cedula?: string
  ultima_ubicacion?: string
  ubicacion_actual?: string
  foto?: string
  estado?: string
  menor?: boolean
  contacto?: string
}

interface VTBResponse {
  data: VTBRecord[]
  total?: number
  page?: number
  per_page?: number
}

const BASE_URL = 'https://venezuelatebusca.com'
// Endpoint path to be confirmed by inspecting their network traffic.
const API_PATH = '/api/personas'

function toNormalizedPerson(record: VTBRecord): NormalizedPerson {
  const fullName = normalizeName(
    [record.nombre, record.apellido].filter(Boolean).join(' ')
  )
  return {
    id: '',
    source: 'venezuelatebusca',
    source_id: String(record.id),
    full_name: fullName,
    age: record.edad,
    gender: record.sexo,
    cedula: record.cedula ? normalizeCedula(record.cedula) : undefined,
    last_seen_location: record.ultima_ubicacion,
    current_location: record.ubicacion_actual,
    photo_url: record.foto,
    status: record.estado === 'encontrado' ? 'found' : 'missing',
    is_minor: record.menor ?? false,
    reported_by_contact: record.contacto,
    source_url: `${BASE_URL}/persona/${record.id}`,
    synced_at: new Date(),
  }
}

export async function fetchVenezuelaTeBuscaPage(
  page = 1
): Promise<{ records: NormalizedPerson[]; hasMore: boolean }> {
  const url = `${BASE_URL}${API_PATH}?page=${page}&per_page=100`
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 0 },
  })

  if (!response.ok) {
    throw new Error(`venezuelatebusca fetch failed: ${response.status}`)
  }

  const json: VTBResponse = await response.json()
  const records = (json.data ?? []).map(toNormalizedPerson)
  const total = json.total ?? records.length
  const perPage = json.per_page ?? 100
  const hasMore = page * perPage < total

  return { records, hasMore }
}

export async function syncVenezuelaTeBusca(
  upsertFn: (records: NormalizedPerson[]) => Promise<{ upserted: number; errors: number }>
): Promise<SourceSyncResult> {
  let fetched = 0
  let upserted = 0
  let errors = 0
  let page = 1
  let hasMore = true

  while (hasMore) {
    const { records, hasMore: more } = await fetchVenezuelaTeBuscaPage(page)
    fetched += records.length
    const result = await upsertFn(records)
    upserted += result.upserted
    errors += result.errors
    hasMore = more
    page++
  }

  return { source: 'venezuelatebusca', fetched, upserted, errors, synced_at: new Date() }
}
