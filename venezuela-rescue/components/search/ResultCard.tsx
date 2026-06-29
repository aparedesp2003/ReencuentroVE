import Image from 'next/image'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import type { SearchResult } from '@/types/search'

const STATUS_STYLES: Record<string, string> = {
  missing:      'bg-red-100 text-red-800 border-red-200',
  found:        'bg-green-100 text-green-800 border-green-200',
  rescued:      'bg-green-100 text-green-800 border-green-200',
  hospitalized: 'bg-blue-100 text-blue-800 border-blue-200',
  stable:       'bg-green-100 text-green-800 border-green-200',
  critical:     'bg-red-100 text-red-800 border-red-200',
  deceased:     'bg-gray-100 text-gray-600 border-gray-200',
}

const SOURCE_STYLES: Record<string, string> = {
  survivor_tracker: 'bg-emerald-100 text-emerald-800',
  venezuelatebusca: 'bg-blue-100 text-blue-800',
  desaparecidos:    'bg-purple-100 text-purple-800',
  ninos_ve:         'bg-pink-100 text-pink-800',
  rescate_infantil: 'bg-orange-100 text-orange-800',
}

const GENDER_LABEL: Record<string, string> = {
  male: 'Masculino',
  female: 'Femenino',
  masculino: 'Masculino',
  femenino: 'Femenino',
}

interface Props {
  result: SearchResult
}

export function ResultCard({ result }: Props) {
  const statusStyle = STATUS_STYLES[result.status] ?? 'bg-gray-100 text-gray-700'
  const sourceStyle = SOURCE_STYLES[result.source] ?? 'bg-gray-100 text-gray-700'
  const genderLabel = result.gender ? (GENDER_LABEL[result.gender.toLowerCase()] ?? result.gender) : null

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        <a
          href={result.source_url}
          target={result.type === 'external' ? '_blank' : undefined}
          rel={result.type === 'external' ? 'noopener noreferrer' : undefined}
          className="flex gap-3 p-4"
        >
          {/* Photo */}
          <div className="shrink-0 w-16 h-16 rounded-md overflow-hidden bg-gray-100 relative">
            {result.photo_url ? (
              <Image
                src={result.photo_url}
                alt={result.full_name}
                fill
                className="object-cover"
                sizes="64px"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-2xl select-none">
                {result.full_name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start gap-1.5 mb-1">
              <span className="font-semibold text-base leading-tight truncate">
                {result.full_name}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2">
              <Badge variant="outline" className={`text-xs ${statusStyle}`}>
                {result.status_label}
              </Badge>
              <Badge variant="outline" className={`text-xs ${sourceStyle}`}>
                {result.source_label}
              </Badge>
            </div>

            <div className="text-sm text-muted-foreground space-y-0.5">
              {(result.age !== undefined || genderLabel) && (
                <p>
                  {[result.age ? `${result.age} años` : null, genderLabel]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {result.last_seen_location && (
                <p className="truncate">📍 {result.last_seen_location}</p>
              )}
              {result.cedula && (
                <p className="font-mono text-xs">CI: {result.cedula}</p>
              )}
            </div>
          </div>

          {/* Arrow */}
          <div className="shrink-0 self-center text-gray-400 text-lg">›</div>
        </a>
      </CardContent>
    </Card>
  )
}
