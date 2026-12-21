// Guest-list helpers: cleaning names from the RSVP sheet and matching what a
// guest types against the list, forgiving spacing and small spelling slips.

// "Sanjaya Kumar (Dad)" -> "Sanjaya Kumar"; "Gaurav Kumar - extra room" -> "Gaurav Kumar"
export function cleanSheetName(raw: string): string {
  let s = String(raw ?? '')
  s = s.replace(/\([^)]*\)?/g, ' ') // parentheticals, even unclosed ones
  s = s.replace(/\s[-–—]\s.*$/, ' ') // " - Kid 1", " – extra room"
  s = s.replace(/[^\p{L}\p{M}\s.'’-]/gu, ' ') // stray symbols and digits
  return s.trim().replace(/\s+/g, ' ').replace(/^[-.\s]+|[-.\s]+$/g, '')
}

// Letters only, lower-case: "Roshni Ram Mohan" and "Roshni Rammohan" both -> "roshnirammohan"
export const compact = (name: string) =>
  name.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, '')

function distance(a: string, b: string): number {
  if (a === b) return 0
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = tmp
    }
  }
  return prev[b.length]
}

const firstWord = (n: string) => compact(n.split(' ')[0] || '')

export type GuestMatch =
  | { kind: 'match'; guest: string; key: string }
  | { kind: 'none' }
  | { kind: 'ambiguous'; options: string[] }

// Exact (ignoring spaces, capitals and punctuation) wins. Otherwise allow a
// slip of 1 letter on short names and 2 on longer ones, as long as the first
// names are close too, and only if exactly one guest is that close.
export function matchGuest(guests: string[], typed: string): GuestMatch {
  const t = compact(typed)
  if (!t) return { kind: 'none' }
  const exact = guests.find(g => compact(g) === t)
  if (exact) return { kind: 'match', guest: exact, key: compact(exact) }

  const allowed = t.length < 9 ? 1 : 2
  const tf = firstWord(typed)
  let best = Infinity
  let hits: string[] = []
  for (const g of guests) {
    const d = distance(t, compact(g))
    if (d > allowed) continue
    if (distance(tf, firstWord(g)) > 1) continue // "Rahul Shah" must not become "Rohan Shah"
    if (d < best) { best = d; hits = [g] } else if (d === best) hits.push(g)
  }
  const uniq = [...new Set(hits.map(compact))]
  if (uniq.length === 1) return { kind: 'match', guest: hits[0], key: uniq[0] }
  if (uniq.length > 1) return { kind: 'ambiguous', options: hits }
  return { kind: 'none' }
}

// Pull column E names from one tab of a Google Sheet shared as "anyone with the link"
export async function fetchSheetNames(sheetUrl: string, tab: string, column = 'E') {
  const id = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)?.[1]
  if (!id) throw new Error("That doesn't look like a Google Sheets link")
  const url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`
  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store', redirect: 'follow', signal: AbortSignal.timeout(15000) })
  } catch {
    throw new Error("Couldn't reach Google Sheets. Try again in a minute.")
  }
  if (!res.ok) throw new Error(`Google Sheets said ${res.status}. Is the sheet shared as "anyone with the link"?`)
  const text = await res.text()
  if (text.trimStart().startsWith('<')) throw new Error('Could not read the sheet. Check it is shared as "anyone with the link" and the tab name is right.')
  const col = column.toUpperCase().charCodeAt(0) - 65
  const rows = parseCsv(text)
  const header = rows.findIndex(r => /full\s*name/i.test(r[col] || ''))
  const names: string[] = []
  const skipped: string[] = []
  const seen = new Set<string>()
  for (const r of rows.slice(header + 1)) {
    const raw = (r[col] || '').trim()
    if (!raw) continue
    const name = cleanSheetName(raw)
    if (name.split(' ').length < 2) { skipped.push(raw); continue }
    const k = compact(name)
    if (seen.has(k)) continue
    seen.add(k)
    names.push(name)
  }
  return { names, skipped }
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}
