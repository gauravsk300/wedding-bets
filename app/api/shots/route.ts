import { NextRequest, NextResponse } from 'next/server'
import { readDB } from '../../lib/db'

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  const db = readDB()
  const shots = userId ? db.shots.filter(s => s.userId === userId) : db.shots
  return NextResponse.json([...shots].sort((a, b) => b.takenAt - a.takenAt))
}
