import { NextResponse } from 'next/server'
// Sync handler — invoked by Vercel Cron every 5 minutes
// Auth is enforced by middleware (x-cron-secret header)

export async function GET() {
  // TODO: implement in Phase 2 — lib/sources/venezuelatebusca.ts
  return NextResponse.json({ message: 'sync endpoint placeholder' })
}
