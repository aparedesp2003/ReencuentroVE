import { NextResponse } from 'next/server'
// Notification dispatcher: WhatsApp (Twilio) + email (Resend)

export async function POST(request: Request) {
  // TODO: implement Twilio + Resend notification dispatch
  const body = await request.json()
  return NextResponse.json({ queued: true, body })
}
