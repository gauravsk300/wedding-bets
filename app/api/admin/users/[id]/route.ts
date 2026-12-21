import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../../../lib/db'
import { currentUser, forbidden, isAdmin, nameKey, publicUser, unauthorized } from '../../../../lib/auth'
import { compact, matchGuest } from '../../../../lib/guests'

// Admin actions on one player: reset their PIN, or make / unmake an admin
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  if (!isAdmin(db, me)) return forbidden()
  const user = db.users.find(u => u.id === id)
  if (!user) return NextResponse.json({ error: 'Player not found' }, { status: 404 })
  const { action } = await req.json().catch(() => ({}))
  const key = nameKey(user.name)

  if (action === 'reset-pin') {
    user.pinHash = undefined
    user.pinSalt = undefined
    user.failedPins = 0
    user.lockedUntil = undefined
    db.sessions = db.sessions.filter(s => s.userId !== user.id) // log them out everywhere
  } else if (action === 'make-admin') {
    if (!isAdmin(db, user)) db.settings.adminKeys.push(key)
  } else if (action === 'remove-admin') {
    if (user.id === me.id) return NextResponse.json({ error: "You can't remove yourself as admin" }, { status: 400 })
    db.settings.adminKeys = db.settings.adminKeys.filter(k => {
      if (compact(k) === compact(user.name)) return false
      const m = matchGuest(db.settings.guests, k)
      return !(m.kind === 'match' && user.guestKey && m.key === user.guestKey)
    })
  } else {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  }
  writeDB(db)
  return NextResponse.json(publicUser(db, user))
}
