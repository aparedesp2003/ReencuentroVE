export type PinCategory = 'food' | 'water' | 'medical' | 'rescue' | 'shelter'
export type PinUrgency = 'critical' | 'high' | 'medium'

export interface MapPin {
  id: string
  lat: number
  lng: number
  category: PinCategory
  urgency: PinUrgency
  description?: string
  verified: boolean
  submitted_by?: string
  resolved_at?: string
  created_at: string
}
