import type { DB } from './db'
import { compact, fetchSheetNames } from './guests'

// Refresh the guest list from the linked RSVP sheet (if one is set up)
export async function syncGuestSheet(db: DB) {
  const sheet = db.settings.sheet
  if (!sheet?.url) throw new Error('No sheet linked yet')
  const { names, skipped } = await fetchSheetNames(sheet.url, sheet.tab, sheet.column)
  if (names.length === 0) throw new Error('Found no names in that column. Check the tab name and column.')
  db.settings.sheetGuests = names
  mergeGuests(db)
  db.settings.sheet = { ...sheet, syncedAt: Date.now(), count: names.length }
  return { names, skipped }
}

export function mergeGuests(db: DB) {
  const seen = new Set<string>()
  const all: string[] = []
  for (const n of [...(db.settings.sheetGuests ?? []), ...(db.settings.extraGuests ?? [])]) {
    const k = compact(n)
    if (k && !seen.has(k)) { seen.add(k); all.push(n) }
  }
  db.settings.guests = all
}
