import { NextResponse } from 'next/server'
import { readDB } from '../../lib/db'
import { publicUser } from '../../lib/auth'

export async function GET() {
  const db = readDB()
  return NextResponse.json(db.users.map(u => publicUser(db, u)))
}
