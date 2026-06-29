import type { NormalizedPerson } from '@/types/person'
import type { SourceSyncResult } from '@/types/source'

// Placeholder — implement adapter for ninosvenezuela.org once partnership is confirmed.
export async function syncNinos(
  _upsertFn: (records: NormalizedPerson[]) => Promise<{ upserted: number; errors: number }>
): Promise<SourceSyncResult> {
  return { source: 'ninos_ve', fetched: 0, upserted: 0, errors: 0, synced_at: new Date() }
}
