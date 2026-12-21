import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { generateId, STARTING_BALANCE } from '../../lib/utils'

export async function GET() {
  const db = readDB()
  return NextResponse.json(db.users)
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  // "  priya   s " -> "priya s"; matching ignores case so the same name always logs into the same account
  const name = String(body?.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 24)
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })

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
