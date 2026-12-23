import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../../lib/db'
import { currentUser, forbidden, isAdmin, unauthorized, maintenanceBlock } from '../../../lib/auth'
import { findBadWord } from '../../../lib/profanity'
import type { MarketCategory } from '../../../types'

const CATEGORIES: MarketCategory[] = ['ceremony', 'reception', 'dancing', 'drama', 'food', 'misc']

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = readDB()
  const market = db.markets.find(m => m.id === id)
  if (!market) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(market)
}

// Admin only (any time): delete a bet. Everyone's stake comes back; if it was already
// settled, the payouts are taken back first, so balances end as if it never existed.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  { const blocked = maintenanceBlock(db, me); if (blocked) return blocked }
  if (!isAdmin(db, me)) return forbidden()
  const market = db.markets.find(m => m.id === id)
  if (!market) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let refunded = 0
  for (const bet of db.bets.filter(b => b.marketId === id)) {
    const user = db.users.find(u => u.id === bet.userId)
    if (!user) continue
    if (bet.settled && bet.won) {
      user.balance -= bet.winnings || 0
      user.totalWon -= bet.winnings || 0
      user.betsWon -= 1
    }
    user.balance += bet.amount
    user.totalWagered -= bet.amount
    user.betsPlaced -= 1
    refunded += 1
  }
  db.bets = db.bets.filter(b => b.marketId !== id)
  db.markets = db.markets.filter(m => m.id !== id)
  writeDB(db)
  return NextResponse.json({ ok: true, refunded })
}

// Edit a bet. The person who made it can edit until someone bets on it;
// admins can edit any time. Bets already placed keep the line they got.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  { const blocked = maintenanceBlock(db, me); if (blocked) return blocked }
  const market = db.markets.find(m => m.id === id)
  if (!market) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const admin = isAdmin(db, me)
  const mine = market.creatorId === me.id
  if (!admin) {
    if (!mine) return NextResponse.json({ error: 'Only the person who made this bet, or an admin, can edit it' }, { status: 403 })
    if (market.totalBets > 0) return NextResponse.json({ error: 'Someone has already bet on this, so only an admin can change it now' }, { status: 403 })
    if (market.status !== 'open') return NextResponse.json({ error: 'This bet is settled' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const title = String(body.title ?? market.title).trim().slice(0, 120)
  const description = String(body.description ?? market.description ?? '').trim().slice(0, 240)
  if (!title) return NextResponse.json({ error: 'Title required' }, { status: 400 })
  if (findBadWord(`${title} ${description}`)) {
    return NextResponse.json({ error: "Let's keep it family-friendly. Please reword your bet." }, { status: 400 })
  }
  const yesPrice = body.yesPrice === undefined ? market.yesPrice : Math.round(Number(body.yesPrice))
  if (!(yesPrice >= 1 && yesPrice <= 99)) return NextResponse.json({ error: 'YES price must be 1–99' }, { status: 400 })
  const category = CATEGORIES.includes(body.category) ? body.category : market.category

  market.title = title
  market.description = description || undefined
  market.category = category
  market.yesPrice = yesPrice
  market.editedAt = Date.now()
  for (const b of db.bets) if (b.marketId === id) b.marketTitle = title
  writeDB(db)
  return NextResponse.json(market)
}
