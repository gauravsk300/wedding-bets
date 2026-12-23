import type { DB } from './db'
import { findBadUsername } from './profanity'

export const USERNAME_MIN = 3
export const USERNAME_MAX = 20

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

// Returns an error message, or null if the username is fine for this player
export function checkUsername(db: DB, raw: string, userId: string): string | null {
  const u = raw.trim().replace(/\s+/g, ' ')
  if (u.length < USERNAME_MIN) return `Usernames need at least ${USERNAME_MIN} characters`
  if (u.length > USERNAME_MAX) return `Keep it to ${USERNAME_MAX} characters or fewer`
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(u)) return 'Use letters, numbers, spaces, dots, dashes or underscores'
  if (findBadUsername(u)) return "Let's keep it family-friendly. Please pick another username."
  const s = squash(u)
  if (db.users.some(x => x.id !== userId && x.username && squash(x.username) === s)) return 'That username is taken. Try another.'
  // don't let someone use another guest's real name as their username
  if (db.users.some(x => x.id !== userId && squash(x.name) === s)) return "That's another guest's name. Pick something else."
  return null
}

export const tidyUsername = (raw: string) => raw.trim().replace(/\s+/g, ' ')
