export interface Survivor {
  id: string
  full_name: string
  age?: number
  gender?: string
  cedula?: string
  location_found?: string
  shelter_id?: string
  status: 'rescued' | 'hospitalized' | 'stable' | 'critical' | 'deceased'
  photo_url?: string
  registered_by?: string
  notes?: string
  created_at: string
  updated_at: string
}
