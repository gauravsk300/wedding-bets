import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { currentUser, publicUser, unauthorized } from '../../lib/auth'
import { checkUsername, tidyUsername } from '../../lib/username'

export async function GET() {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  return NextResponse.json(publicUser(db, me))
}

// Set or change your username
export async function PATCH(req: NextRequest) {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  const { username } = await req.json().catch(() => ({}))
  const u = tidyUsername(String(username ?? ''))
  const problem = checkUsername(db, u, me.id)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })
  me.username = u
  writeDB(db)
  return NextResponse.json(publicUser(db, me))
}
