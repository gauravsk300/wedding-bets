import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { checkPin, displayName, findAccount, guestMatch, isAdminName, publicUser, setPin, startSession, tidyName, validPin } from '../../lib/auth'
import { compact } from '../../lib/guests'
import { syncGuestSheet } from '../../lib/sheetSync'
import { checkUsername, tidyUsername } from '../../lib/username'
import { generateId, STARTING_BALANCE } from '../../lib/utils'
import type { StoredUser } from '../../types'

const MAX_TRIES = 8
const LOCK_MINUTES = 10

// Steps: name -> (create a PIN | enter your PIN) -> logged in
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const name = tidyName(`${tidyName(String(body.firstName ?? ''))} ${tidyName(String(body.lastName ?? ''))}`).slice(0, 40)
  const pin = body.pin
  const username = tidyUsername(String(body.username ?? ''))

  if (name.split(' ').length < 2) {
    return NextResponse.json({ error: 'Please enter your first and last name' }, { status: 400 })
  }

  let db = readDB()
  let match = guestMatch(db, name)

  // Not found? The RSVP sheet may have new names since the last sync
  if (match?.kind === 'none' && db.settings.sheet && Date.now() - (db.settings.sheet.syncedAt ?? 0) > 2 * 60_000) {
    try {
      await syncGuestSheet(db)
      writeDB(db)
      db = readDB()
      match = guestMatch(db, name)
    } catch {
      // keep the list we have
    }
  }

  if (match?.kind === 'ambiguous') {
    return NextResponse.json(
      { error: `Did you mean ${match.options.join(' or ')}? Please type your name exactly as on your invite.` },
      { status: 409 },
    )
  }
  if (match?.kind === 'none' && !isAdminName(db, name)) {
    return NextResponse.json(
      { error: `We couldn't find "${name}" on the guest list. Try your name as it appears on your invite, or ask Gaurav or Roshni to add you.` },
      { status: 403 },
    )
  }

  const key = match?.kind === 'match' ? match.key : compact(name)
  let user = findAccount(db, name, key)
  if (user && !user.guestKey && match?.kind === 'match') user.guestKey = key

  // New player, or an older account that never set a PIN
  if (!user || !user.pinHash) {
    // New players choose a username on the first screen; check it before the PIN step
    if (!user?.username) {
      if (!username) return NextResponse.json({ error: 'Pick a username too', field: 'username' }, { status: 400 })
      const problem = checkUsername(db, username, user?.id ?? '')
      if (problem) return NextResponse.json({ error: problem, field: 'username' }, { status: 400 })
    }
    if (pin === undefined) return NextResponse.json({ step: 'create-pin', name: user?.name ?? displayName(name), existing: !!user })
    if (!validPin(pin)) return NextResponse.json({ error: 'Your PIN must be 4 digits' }, { status: 400 })
    if (!user) {
      user = {
        id: generateId(),
        name: displayName(name),
        username,
        guestKey: key,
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
    if (!user.username) user.username = username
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
