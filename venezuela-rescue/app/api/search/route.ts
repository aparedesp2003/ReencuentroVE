import { NextResponse } from 'next/server'
import Fuse from 'fuse.js'
import { createClient } from '@/lib/supabase/server'
import { normalizeForSearch, normalizeCedula } from '@/lib/matching/normalizer'
import type { SearchResult } from '@/types/search'
import type { PersonSource } from '@/types/person'

const PAGE_SIZE = 20
const CANDIDATE_LIMIT = 150

const SOURCE_LABELS: Record<string, string> = {
  survivor_tracker: 'Registro Local',
  venezuelatebusca: 'Venezuela Te Busca',
  desaparecidos: 'Desaparecidos VE',
  ninos_ve: 'Niños Venezuela',
  rescate_infantil: 'Rescate Infantil',
}

const STATUS_LABELS: Record<string, string> = {
  missing: 'Por localizar',
  found: 'Localizado',
  rescued: 'Rescatado',
  hospitalized: 'Hospitalizado',
  stable: 'Estable',
  critical: 'Crítico',
  deceased: 'Fallecido',
}

function statusLabel(s: string) {
  return STATUS_LABELS[s] ?? s
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() ?? ''
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))

  if (q.length < 2) {
    return NextResponse.json({ data: [], count: 0, page, query: q })
  }

  const normalized = normalizeForSearch(q)
  const cedula = normalizeCedula(q)
  const isCedula = /^\d{6,10}$/.test(cedula)

  const supabase = createClient()

  const orClause = isCedula
    ? `full_name.ilike.%${normalized}%,cedula.eq.${cedula}`
    : `full_name.ilike.%${normalized}%`

  const [survivorsRes, externalsRes] = await Promise.all([
    supabase
      .from('survivors')
      .select('id, full_name, age, gender, status, photo_url, location_found, cedula')
      .or(orClause)
      .limit(Math.floor(CANDIDATE_LIMIT / 3)),

    supabase
      .from('external_persons')
      .select('id, source, full_name, age, gender, status, photo_url, last_seen_location, cedula, source_url, current_location')
      .or(orClause)
      .limit(CANDIDATE_LIMIT),
  ])

  const survivors: SearchResult[] = (survivorsRes.data ?? []).map((s) => ({
    id: s.id,
    type: 'survivor' as const,
    source: 'survivor_tracker' as PersonSource,
    source_label: SOURCE_LABELS.survivor_tracker,
    full_name: s.full_name,
    age: s.age ?? undefined,
    gender: s.gender ?? undefined,
    status: s.status,
    status_label: statusLabel(s.status),
    photo_url: s.photo_url ?? undefined,
    last_seen_location: s.location_found ?? undefined,
    cedula: s.cedula ?? undefined,
    source_url: `/survivors/${s.id}`,
  }))

  const externals: SearchResult[] = (externalsRes.data ?? []).map((e) => ({
    id: e.id,
    type: 'external' as const,
    source: e.source as PersonSource,
    source_label: SOURCE_LABELS[e.source] ?? e.source,
    full_name: e.full_name,
    age: e.age ?? undefined,
    gender: e.gender ?? undefined,
    status: e.status,
    status_label: statusLabel(e.status),
    photo_url: e.photo_url ?? undefined,
    last_seen_location: e.last_seen_location ?? e.current_location ?? undefined,
    cedula: e.cedula ?? undefined,
    source_url: e.source_url ?? '#',
  }))

  const allCandidates = [...survivors, ...externals]

  const fuse = new Fuse(allCandidates, {
    keys: ['full_name', 'cedula'],
    threshold: 0.3,
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
  })

  const ranked = fuse.search(normalized)
  const total = ranked.length
  const offset = (page - 1) * PAGE_SIZE
  const pageData = ranked.slice(offset, offset + PAGE_SIZE).map((r) => ({
    ...r.item,
    score: r.score ?? 0,
  }))

  return NextResponse.json({ data: pageData, count: total, page, query: q })
}
