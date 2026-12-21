import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { checkPin, displayName, nameKey, onGuestList, publicUser, setPin, startSession, tidyName, validPin } from '../../lib/auth'
import { generateId, STARTING_BALANCE } from '../../lib/utils'
import type { StoredUser } from '../../types'

const MAX_TRIES = 8
const LOCK_MINUTES = 10

// Steps: name -> (create a PIN | enter your PIN) -> logged in
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const name = tidyName(`${tidyName(String(body.firstName ?? ''))} ${tidyName(String(body.lastName ?? ''))}`).slice(0, 40)
  const pin = body.pin

  if (name.split(' ').length < 2) {
    return NextResponse.json({ error: 'Please enter your first and last name' }, { status: 400 })
  }

  const db = readDB()
  if (!onGuestList(db, name)) {
    return NextResponse.json(
      { error: `"${name}" isn't on the guest list. Check the spelling matches your invite, or ask Gaurav or Roshni to add you.` },
      { status: 403 },
    )
  }

  let user = db.users.find(u => nameKey(u.name) === nameKey(name))

  // New player, or an older account that never set a PIN
  if (!user || !user.pinHash) {
    if (pin === undefined) return NextResponse.json({ step: 'create-pin', name: user?.name ?? displayName(db, name), existing: !!user })
    if (!validPin(pin)) return NextResponse.json({ error: 'Your PIN must be 4 digits' }, { status: 400 })
    if (!user) {
      user = {
        id: generateId(),
        name: displayName(db, name),
        balance: STARTING_BALANCE,
        totalWagered: 0,
        totalWon: 0,
        betsPlaced: 0,
        betsWon: 0,
        bankReceived: STARTING_BALANCE,
        refills: 0,
      } as StoredUser
      db.users.push(user)
    }
    setPin(user, pin)
  } else {
    if (pin === undefined) return NextResponse.json({ step: 'enter-pin', name: user.name })
    if (user.lockedUntil && user.lockedUntil > Date.now()) {
      const mins = Math.ceil((user.lockedUntil - Date.now()) / 60000)
      return NextResponse.json({ error: `Too many wrong PINs. Try again in ${mins} min, or ask an admin to reset it.` }, { status: 429 })
    }
    if (!validPin(pin) || !checkPin(user, pin)) {
      user.failedPins = (user.failedPins || 0) + 1
      if (user.failedPins >= MAX_TRIES) {
        user.lockedUntil = Date.now() + LOCK_MINUTES * 60000
        user.failedPins = 0
      }
      writeDB(db)
      return NextResponse.json({ error: 'Wrong PIN. Forgot it? Ask Gaurav or Roshni to reset it.' }, { status: 401 })
    }
    user.failedPins = 0
    user.lockedUntil = undefined
  }

  const res = NextResponse.json({ user: publicUser(db, user) })
  startSession(db, user.id, res)
  writeDB(db)
  return res
}
