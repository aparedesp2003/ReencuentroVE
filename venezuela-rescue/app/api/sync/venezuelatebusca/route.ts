import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { syncVenezuelaTeBusca } from '@/lib/sources/venezuelatebusca'
import type { NormalizedPerson } from '@/types/person'

// Called by Vercel Cron every 5 minutes.
// Reads the last synced page from Supabase key-value (app_config table) and
// continues from there, advancing 10 pages per run.
// Auth enforced by middleware via x-cron-secret header.

const PAGE_BATCH = 10

export async function GET() {
  const admin = createAdminClient()

  // Read cursor — stored as a simple row in app_config (created on first run if missing)
  const { data: configRow } = await admin
    .from('app_config')
    .select('value')
    .eq('key', 'vtb_sync_page')
    .maybeSingle()

  const startPage: number = configRow?.value ? parseInt(configRow.value, 10) : 1

  async function upsertBatch(records: NormalizedPerson[]) {
    let upserted = 0
    let errors = 0

    const rows = records.map((p) => ({
      source: p.source,
      source_id: p.source_id,
      full_name: p.full_name,
      age: p.age ?? null,
      gender: p.gender ?? null,
      cedula: p.cedula ?? null,
      last_seen_location: p.last_seen_location ?? null,
      current_location: p.current_location ?? null,
      photo_url: p.photo_url ?? null,
      status: p.status,
      is_minor: p.is_minor,
      reported_by_contact: p.reported_by_contact ?? null,
      source_url: p.source_url,
      synced_at: new Date().toISOString(),
    }))

    const { error } = await admin
      .from('external_persons')
      .upsert(rows, { onConflict: 'source,source_id', ignoreDuplicates: false })

    if (error) {
      console.error('[sync/vtb] upsert error:', error.message)
      errors += rows.length
    } else {
      upserted += rows.length
    }

    return { upserted, errors }
  }

  try {
    const result = await syncVenezuelaTeBusca(upsertBatch, startPage, PAGE_BATCH)

    // Advance cursor; reset to 1 if we've exhausted all pages
    const nextPage = result.fetched < PAGE_BATCH * 24 ? 1 : startPage + PAGE_BATCH
    await admin
      .from('app_config')
      .upsert({ key: 'vtb_sync_page', value: String(nextPage) }, { onConflict: 'key' })

    console.log('[sync/vtb]', result, '→ next page:', nextPage)
    return NextResponse.json({ ...result, next_page: nextPage })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[sync/vtb] fatal:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
