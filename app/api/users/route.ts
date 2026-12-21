import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { generateId, STARTING_BALANCE } from '../../lib/utils'

export async function GET() {
  const db = readDB()
  return NextResponse.json(db.users)
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  // Accounts are keyed on first + last name. Spacing and capitals are ignored,
  // so "priya  shah" logs back into "Priya Shah".
  const tidy = (v: unknown) => String(v ?? '').trim().replace(/\s+/g, ' ')
  const raw = body?.firstName !== undefined ? `${tidy(body.firstName)} ${tidy(body.lastName)}` : tidy(body?.name)
  const name = tidy(raw).slice(0, 40)
  if (name.split(' ').length < 2) {
    return NextResponse.json({ error: 'Please enter your first and last name' }, { status: 400 })
  }

  const db = readDB()
  const existing = db.users.find(u => u.name.toLowerCase() === name.toLowerCase())
  if (existing) return NextResponse.json(existing)

  const user = {
    id: generateId(),
    name,
    balance: STARTING_BALANCE,
    totalWagered: 0,
    totalWon: 0,
    betsPlaced: 0,
    betsWon: 0,
    bankReceived: STARTING_BALANCE,
    refills: 0,
  }
  db.users.push(user)
  writeDB(db)
  return NextResponse.json(user, { status: 201 })
}
