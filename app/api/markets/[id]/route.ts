import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../../lib/db'
import { currentUser, forbidden, isAdmin, unauthorized } from '../../../lib/auth'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = readDB()
  const market = db.markets.find(m => m.id === id)
  if (!market) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(market)
}

// Admin only: delete a bet. Everyone's stake comes back; if it was already
// settled, the payouts are taken back first, so balances end as if it never existed.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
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
