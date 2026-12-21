import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../../lib/db'
import { currentUser, forbidden, isAdmin, tidyName, unauthorized } from '../../../lib/auth'

export async function GET() {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  if (!isAdmin(db, me)) return forbidden()
  return NextResponse.json({ guests: db.settings.guests, adminKeys: db.settings.adminKeys })
}

// Replace the guest list: one full name per line (commas also work)
export async function PUT(req: NextRequest) {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  if (!isAdmin(db, me)) return forbidden()
  const { text } = await req.json().catch(() => ({ text: '' }))
  const seen = new Set<string>()
  const guests: string[] = []
  const skipped: string[] = []
  for (const line of String(text ?? '').split(/[\n,]+/)) {
    const n = tidyName(line).slice(0, 40)
    if (!n) continue
    if (n.split(' ').length < 2) { skipped.push(n); continue }
    const k = n.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    guests.push(n)
  }
  db.settings.guests = guests
  writeDB(db)
  return NextResponse.json({ guests, skipped })
}
