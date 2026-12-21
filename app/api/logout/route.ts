import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { readDB, writeDB } from '../../lib/db'
import { SESSION_COOKIE } from '../../lib/auth'

export async function POST() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) {
    const db = readDB()
    db.sessions = db.sessions.filter(s => s.token !== token)
    writeDB(db)
  }
  store.delete(SESSION_COOKIE)
  return NextResponse.json({ ok: true })
}
