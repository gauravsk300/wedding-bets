import crypto from 'crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { DB } from './db'
import type { StoredUser, User } from '../types'

export const SESSION_COOKIE = 'wb_session'
const SESSION_DAYS = 60

export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()
export const tidyName = (name: string) => name.trim().replace(/\s+/g, ' ')

export function isAdmin(db: DB, user: { name: string }) {
  return db.settings.adminKeys.includes(nameKey(user.name))
}

export function onGuestList(db: DB, name: string) {
  if (db.settings.guests.length === 0) return true // no list yet: open to everyone
  const key = nameKey(name)
  return db.settings.adminKeys.includes(key) || db.settings.guests.some(g => nameKey(g) === key)
}

// What the browser is allowed to see about a player
export function publicUser(db: DB, u: StoredUser): User {
  const { pinHash, pinSalt, failedPins, lockedUntil, ...rest } = u
  void pinSalt; void failedPins; void lockedUntil
  return { ...rest, isAdmin: isAdmin(db, u), hasPin: !!pinHash }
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

// How a new account's name is stored: the guest list's spelling if it's on the
// list, else each word capitalised ("priya shah" -> "Priya Shah")
export function displayName(db: DB, name: string) {
  const key = nameKey(name)
  const listed = db.settings.guests.find(g => nameKey(g) === key)
  if (listed) return tidyName(listed)
  return tidyName(name)
    .split(' ')
    .map(w => (w === w.toLowerCase() || w === w.toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ')
}
