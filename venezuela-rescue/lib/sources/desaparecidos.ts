import type { NormalizedPerson } from '@/types/person'
import type { SourceSyncResult } from '@/types/source'

// Placeholder — implement scraper or API adapter for desaparecidosterremotovenezuela.com
export async function syncDesaparecidos(
  _upsertFn: (records: NormalizedPerson[]) => Promise<{ upserted: number; errors: number }>
): Promise<SourceSyncResult> {
  return { source: 'desaparecidos', fetched: 0, upserted: 0, errors: 0, synced_at: new Date() }
}
