import { NextResponse } from 'next/server'
import { readDB } from '../../lib/db'
import { currentUser, publicUser, unauthorized } from '../../lib/auth'

export async function GET() {
  const db = readDB()
  const me = await currentUser(db)
  if (!me) return unauthorized()
  return NextResponse.json(publicUser(db, me))
}
