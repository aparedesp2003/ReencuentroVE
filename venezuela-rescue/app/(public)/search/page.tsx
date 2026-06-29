import type { Metadata } from 'next'
import { SearchPage } from '@/components/search/SearchPage'

export const metadata: Metadata = {
  title: 'Buscar Personas · ReencuentroVE',
  description: 'Busca sobrevivientes y desaparecidos del terremoto de Venezuela 2026 en todas las fuentes simultáneamente.',
}

export default function Page() {
  return <SearchPage />
}
