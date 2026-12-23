import crypto from 'crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { DB } from './db'
import type { StoredUser, User } from '../types'
import { compact, matchGuest, type GuestMatch } from './guests'

export const SESSION_COOKIE = 'wb_session'
const SESSION_DAYS = 60

export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()
export const tidyName = (name: string) => name.trim().replace(/\s+/g, ' ')

// The bride and groom: admins who can also add and remove other admins
export const OWNER_NAMES = (process.env.OWNER_NAMES || 'Gaurav Kumar,Roshni Ram Mohan')
  .split(',').map(n => tidyName(n)).filter(Boolean)

// Does this person match one of these names? Same forgiving matching as the
// guest list: spacing, capitals and the guest list's spelling all count.
export function matchesName(db: DB, names: string[], user: { name: string; guestKey?: string }) {
  const c = compact(user.name)
  return names.some(n => {
    if (compact(n) === c) return true
    if (!user.guestKey) return false
    const m = matchGuest(db.settings.guests, n)
    return m.kind === 'match' && m.key === user.guestKey
  })
}

export const isOwner = (db: DB, user: { name: string; guestKey?: string }) => matchesName(db, OWNER_NAMES, user)

export function isAdmin(db: DB, user: { name: string; guestKey?: string }) {
  return isOwner(db, user) || matchesName(db, db.settings.adminKeys, user)
}

// Lets an admin in even if their name isn't on the guest list
export function isAdminName(db: DB, name: string) {
  return isAdmin(db, { name })
}

// null = no guest list yet, so anyone may join
export function guestMatch(db: DB, name: string): GuestMatch | null {
  if (db.settings.guests.length === 0) return null
  return matchGuest(db.settings.guests, name)
}

// The account that belongs to this name, if any
export function findAccount(db: DB, name: string, key: string) {
  const c = compact(name)
  return db.users.find(u => (u.guestKey ?? compact(u.name)) === key || compact(u.name) === c)
}

// What the browser is allowed to see about a player
export function publicUser(db: DB, u: StoredUser): User {
  const { pinHash, pinSalt, failedPins, lockedUntil, guestKey, ...rest } = u
  void pinSalt; void failedPins; void lockedUntil; void guestKey
  return { ...rest, isAdmin: isAdmin(db, u), isOwner: isOwner(db, u), hasPin: !!pinHash }
}

export function hashPin(pin: string, salt: string) {
  return crypto.scryptSync(pin, salt, 32).toString('hex')
}

export function setPin(u: StoredUser, pin: string) {
  u.pinSalt = crypto.randomBytes(16).toString('hex')
  u.pinHash = hashPin(pin, u.pinSalt)
  u.failedPins = 0
  u.lockedUntil = undefined
}

export function checkPin(u: StoredUser, pin: string) {
  if (!u.pinHash || !u.pinSalt) return false
  const a = Buffer.from(hashPin(pin, u.pinSalt), 'hex')
  const b = Buffer.from(u.pinHash, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export const validPin = (pin: unknown): pin is string => typeof pin === 'string' && /^\d{4}$/.test(pin)

export function startSession(db: DB, userId: string, res: NextResponse) {
  const token = crypto.randomBytes(24).toString('base64url')
  const now = Date.now()
  db.sessions = db.sessions.filter(s => now - s.createdAt < SESSION_DAYS * 864e5)
  db.sessions.push({ token, userId, createdAt: now })
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  })
}

// The logged-in player for this request, or null
export async function currentUser(db: DB): Promise<StoredUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const s = db.sessions.find(x => x.token === token)
  if (!s || Date.now() - s.createdAt > SESSION_DAYS * 864e5) return null
  return db.users.find(u => u.id === s.userId) || null
}

export const unauthorized = () => NextResponse.json({ error: 'Please log in again' }, { status: 401 })
export const forbidden = () => NextResponse.json({ error: 'Only admins can do that' }, { status: 403 })
export const ownersOnly = () => NextResponse.json({ error: 'Only Gaurav and Roshni can change who is an admin' }, { status: 403 })

// How a new account's name is shown: as they typed it, with each word
// capitalised ("priya shah" -> "Priya Shah")
export function displayName(name: string) {
  return tidyName(name)
    .split(' ')
    .map(w => (w === w.toLowerCase() || w === w.toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ')
}

// While "under construction" is on, only the bride and groom can change anything
export function maintenanceBlock(db: DB, me: StoredUser) {
  if (db.settings.maintenance && !isOwner(db, me)) {
    return NextResponse.json({ error: 'The app is under construction. Check back soon!' }, { status: 503 })
  }
  return null
}
