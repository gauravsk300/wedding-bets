import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../../lib/db'
import { currentUser, isOwner, unauthorized } from '../../../lib/auth'

// Bride and groom only: switch "under construction" on or off
export async function POST(req: NextRequest) {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  if (!isOwner(db, me)) return NextResponse.json({ error: 'Only Gaurav and Roshni can do that' }, { status: 403 })
  const { maintenance } = await req.json().catch(() => ({}))
  db.settings.maintenance = !!maintenance
  writeDB(db)
  return NextResponse.json({ maintenance: db.settings.maintenance })
}
