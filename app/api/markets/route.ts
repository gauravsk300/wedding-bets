import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { generateId } from '../../lib/utils'
import type { MarketCategory } from '../../types'
import { currentUser, unauthorized, maintenanceBlock } from '../../lib/auth'
import { findBadWord } from '../../lib/profanity'

export async function GET() {
  const db = readDB()
  return NextResponse.json(db.markets)
}

export async function POST(req: NextRequest) {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  { const blocked = maintenanceBlock(db, me); if (blocked) return blocked }

  const body = await req.json()
  const { title, description, category, yesPrice } = body

  if (!title?.trim()) return NextResponse.json({ error: 'Title required' }, { status: 400 })
  if (findBadWord(`${title} ${description ?? ''}`)) {
    return NextResponse.json({ error: "Let's keep it family-friendly. Please reword your bet." }, { status: 400 })
  }
  if (!yesPrice || yesPrice < 1 || yesPrice > 99) {
    return NextResponse.json({ error: 'YES price must be 1–99' }, { status: 400 })
  }

  const market = {
    id: generateId(),
    title: String(title).trim().slice(0, 120),
    description: String(description ?? '').trim().slice(0, 240) || undefined,
    creator: me.name,
    creatorId: me.id,
    createdAt: Date.now(),
    category: (category || 'misc') as MarketCategory,
    yesPrice: Number(yesPrice),
    status: 'open' as const,
    totalBets: 0,
    totalVolume: 0,
  }

  db.markets.unshift(market)
  writeDB(db)
  return NextResponse.json(market, { status: 201 })
}
