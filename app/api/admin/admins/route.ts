import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB, type DB } from '../../../lib/db'
import { currentUser, displayName, forbidden, isOwner, matchesName, OWNER_NAMES, ownersOnly, tidyName, unauthorized } from '../../../lib/auth'
import { compact } from '../../../lib/guests'

function list(db: DB) {
  const joined = (name: string) => db.users.find(u => matchesName(db, [name], u))
  const owners = OWNER_NAMES.map(n => ({ name: joined(n)?.name ?? n, owner: true, joined: !!joined(n) }))
  const admins = db.settings.adminKeys
    .filter(k => !OWNER_NAMES.some(o => compact(o) === compact(k)))
    .map(k => {
      const u = joined(k)
      // older entries were stored lower-case; show them nicely
      const shown = u?.name ?? (k === k.toLowerCase() ? k.replace(/\b\w/g, c => c.toUpperCase()) : k)
      return { name: shown, key: k, owner: false, joined: !!u }
    })
  return [...owners, ...admins]
}

async function who() {
  const db = readDB()
  const me = await currentUser(db)
  return { db, me }
}

// Any admin can see who the admins are
export async function GET() {
  const { db, me } = await who()
  if (!me) return unauthorized()
  if (!matchesName(db, [...OWNER_NAMES, ...db.settings.adminKeys], me)) return forbidden()
  return NextResponse.json(list(db))
}

// Bride and groom only: add an admin by full name (they don't need to have joined yet)
export async function POST(req: NextRequest) {
  const { db, me } = await who()
  if (!me) return unauthorized()
  if (!isOwner(db, me)) return ownersOnly()
  const { name } = await req.json().catch(() => ({}))
  const n = displayName(tidyName(String(name ?? '')).slice(0, 40))
  if (n.split(' ').length < 2) return NextResponse.json({ error: 'Enter their first and last name' }, { status: 400 })
  const already = [...OWNER_NAMES, ...db.settings.adminKeys].some(k => compact(k) === compact(n))
  if (!already) db.settings.adminKeys.push(n)
  writeDB(db)
  return NextResponse.json(list(db))
}

// Bride and groom only: remove an admin
export async function DELETE(req: NextRequest) {
  const { db, me } = await who()
  if (!me) return unauthorized()
  if (!isOwner(db, me)) return ownersOnly()
  const { key } = await req.json().catch(() => ({}))
  if (OWNER_NAMES.some(o => compact(o) === compact(String(key ?? '')))) {
    return NextResponse.json({ error: "The bride and groom can't be removed" }, { status: 400 })
  }
  db.settings.adminKeys = db.settings.adminKeys.filter(k => k !== key)
  writeDB(db)
  return NextResponse.json(list(db))
}
