export type PersonSource =
  | 'survivor_tracker'
  | 'venezuelatebusca'
  | 'desaparecidos'
  | 'ninos_ve'
  | 'rescate_infantil'

export type PersonStatus =
  | 'missing'
  | 'found'
  | 'rescued'
  | 'hospitalized'
  | 'deceased'

export interface NormalizedPerson {
  id: string
  source: PersonSource
  source_id: string
  full_name: string
  age?: number
  gender?: string
  cedula?: string
  last_seen_location?: string
  current_location?: string
  photo_url?: string
  status: PersonStatus
  is_minor: boolean
  reported_by_contact?: string
  source_url: string
  synced_at: Date
}
