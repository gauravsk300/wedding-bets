import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../../lib/db'
import { currentUser, forbidden, isAdmin, tidyName, unauthorized } from '../../../lib/auth'
import { compact } from '../../../lib/guests'
import { mergeGuests, syncGuestSheet } from '../../../lib/sheetSync'

async function admin() {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return { db, error: unauthorized() }
  if (!isAdmin(db, me)) return { db, error: forbidden() }
  return { db, error: null }
}

export async function GET() {
  const { db, error } = await admin()
  if (error) return error
  const sheet = db.settings.sheet ?? {
    url: process.env.GUEST_SHEET_URL || '',
    tab: process.env.GUEST_SHEET_TAB || 'RoshGaurav - RSVP',
    column: 'E',
  }
  // Older lists (before the sheet sync) count as hand-added extras
  const extra = db.settings.extraGuests ?? (db.settings.sheetGuests ? [] : db.settings.guests)
  return NextResponse.json({ guests: db.settings.guests, sheetCount: db.settings.sheetGuests?.length ?? 0, extra, sheet })
}

// Set the hand-added guests (people not on the sheet): one full name per line
export async function PUT(req: NextRequest) {
  const { db, error } = await admin()
  if (error) return error
  const { text } = await req.json().catch(() => ({ text: '' }))
  const seen = new Set<string>()
  const guests: string[] = []
  const skipped: string[] = []
  for (const line of String(text ?? '').split(/[\n,]+/)) {
    const n = tidyName(line).slice(0, 40)
    if (!n) continue
    if (n.split(' ').length < 2) { skipped.push(n); continue }
    const k = compact(n)
    if (seen.has(k)) continue
    seen.add(k)
    guests.push(n)
  }
  db.settings.extraGuests = guests
  mergeGuests(db)
  writeDB(db)
  return NextResponse.json({ guests: db.settings.guests, extra: guests, sheetCount: db.settings.sheetGuests?.length ?? 0, skipped })
}

// Link a Google Sheet and pull the guest list from it
export async function POST(req: NextRequest) {
  const { db, error } = await admin()
  if (error) return error
  const body = await req.json().catch(() => ({}))
  const url = String(body.url ?? '').trim()
  const tab = String(body.tab ?? '').trim()
  const column = String(body.column ?? 'E').trim().toUpperCase().slice(0, 1)
  if (!url || !tab || !/^[A-Z]$/.test(column)) {
    return NextResponse.json({ error: 'Enter the sheet link, tab name and column letter' }, { status: 400 })
  }
  const prev = db.settings.sheet
  db.settings.sheet = { url, tab, column }
  try {
    if (!db.settings.extraGuests && !db.settings.sheetGuests) db.settings.extraGuests = db.settings.guests
    const { names, skipped } = await syncGuestSheet(db)
    writeDB(db)
    return NextResponse.json({ guests: db.settings.guests, sheetCount: names.length, skipped, sheet: db.settings.sheet })
  } catch (e) {
    db.settings.sheet = prev
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not read the sheet' }, { status: 400 })
  }
}
