import { NextResponse } from 'next/server'
// Federated search orchestrator — Phase 2 implementation
// Queries both survivors and external_persons, runs Fuse.js ranking

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') ?? ''
  const page = Number(searchParams.get('page') ?? '1')

  if (!q || q.length < 2) {
    return NextResponse.json({ data: [], count: 0, page, limit: 20 })
  }

  // TODO: implement federated search with Fuse.js normalizer
  return NextResponse.json({ data: [], count: 0, page, limit: 20 })
}
