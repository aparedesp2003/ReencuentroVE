import type { PersonSource } from './person'

export interface SearchResult {
  id: string
  type: 'survivor' | 'external'
  source: PersonSource
  source_label: string
  full_name: string
  age?: number
  gender?: string
  status: string
  status_label: string
  photo_url?: string
  last_seen_location?: string
  cedula?: string
  source_url: string
  score?: number
}

export interface SearchResponse {
  data: SearchResult[]
  count: number
  page: number
  query: string
}
