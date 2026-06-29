'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ResultCard } from './ResultCard'
import type { SearchResult, SearchResponse } from '@/types/search'

const DEBOUNCE_MS = 400
const PAGE_SIZE = 20

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [results, setResults] = useState<SearchResult[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const debouncedQuery = useDebounce(query, DEBOUNCE_MS)

  const search = useCallback(async (q: string, p: number) => {
    if (q.length < 2) {
      setResults([])
      setTotal(0)
      setSearched(false)
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&page=${p}`)
      const data: SearchResponse = await res.json()
      setResults(data.data)
      setTotal(data.count)
      setSearched(true)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setPage(1)
    search(debouncedQuery, 1)
  }, [debouncedQuery, search])

  useEffect(() => {
    if (page > 1) search(debouncedQuery, page)
  }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  const totalPages = Math.ceil(total / PAGE_SIZE)
  const showResults = searched && !loading
  const showEmpty = showResults && results.length === 0
  const showSkeletons = loading

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-red-700 text-white py-6 px-4 text-center shadow-md">
        <h1 className="text-2xl font-bold tracking-tight">ReencuentroVE</h1>
        <p className="text-red-200 text-sm mt-1">
          Plataforma unificada de búsqueda · Terremoto Venezuela 2026
        </p>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {/* Search input */}
        <div className="space-y-2">
          <label htmlFor="search" className="block text-sm font-medium text-gray-700">
            Buscar persona por nombre o cédula
          </label>
          <Input
            id="search"
            ref={inputRef}
            type="search"
            placeholder="Ej: María González o 12345678"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 text-base"
            autoFocus
            autoComplete="off"
          />
          {debouncedQuery.length >= 2 && !loading && (
            <p className="text-xs text-muted-foreground">
              {total > 0
                ? `${total} resultado${total !== 1 ? 's' : ''} encontrado${total !== 1 ? 's' : ''}`
                : 'Sin resultados'}
            </p>
          )}
        </div>

        {/* Skeletons while loading */}
        {showSkeletons && (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-3 p-4 bg-white rounded-lg border">
                <Skeleton className="w-16 h-16 rounded-md shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {showResults && results.length > 0 && (
          <div className="space-y-3">
            {results.map((r) => (
              <ResultCard key={`${r.source}-${r.id}`} result={r} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {showEmpty && (
          <div className="text-center py-12 text-gray-500">
            <p className="text-4xl mb-3">🔍</p>
            <p className="font-medium">No se encontraron resultados para</p>
            <p className="font-bold text-gray-700">"{debouncedQuery}"</p>
            <p className="text-sm mt-2">
              Intenta con otro nombre, apodo o número de cédula.
            </p>
          </div>
        )}

        {/* Initial state */}
        {!searched && !loading && (
          <div className="text-center py-10 text-gray-400">
            <p className="text-5xl mb-4">🇻🇪</p>
            <p className="text-sm">
              Busca en todas las fuentes de datos simultáneamente.
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && showResults && (
          <div className="flex justify-center gap-2 pt-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 rounded-md border text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors"
            >
              ← Anterior
            </button>
            <span className="px-4 py-2 text-sm text-gray-600">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 rounded-md border text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors"
            >
              Siguiente →
            </button>
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-gray-400 py-6 px-4">
        Datos actualizados desde Venezuela Te Busca, Desaparecidos VE y fuentes aliadas.
        <br />
        ¿Tienes información? Escríbenos a{' '}
        <a href="mailto:contacto@reencuentrove.org" className="underline">
          contacto@reencuentrove.org
        </a>
      </footer>
    </div>
  )
}
