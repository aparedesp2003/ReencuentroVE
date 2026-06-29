import Fuse from 'fuse.js'
import type { NormalizedPerson } from '@/types/person'

const MATCH_THRESHOLD = 0.3

export function buildFuseIndex(items: NormalizedPerson[]) {
  return new Fuse(items, {
    keys: ['full_name', 'cedula'],
    threshold: MATCH_THRESHOLD,
    includeScore: true,
    useExtendedSearch: false,
    ignoreLocation: true,
    minMatchCharLength: 2,
  })
}

export function fuseSearch(
  index: Fuse<NormalizedPerson>,
  query: string,
  limit = 20
): Array<{ item: NormalizedPerson; score: number }> {
  const results = index.search(query, { limit })
  return results
    .filter((r) => r.score !== undefined && r.score <= MATCH_THRESHOLD)
    .map((r) => ({ item: r.item, score: r.score! }))
}
