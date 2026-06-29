import type { PersonSource } from './person'

export interface SourceSyncResult {
  source: PersonSource
  fetched: number
  upserted: number
  errors: number
  synced_at: Date
}
