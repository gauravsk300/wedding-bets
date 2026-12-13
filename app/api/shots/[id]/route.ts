import fs from 'fs'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'
import { SHOTS_DIR } from '../../../lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const file = path.join(SHOTS_DIR, `${id}.jpg`)
  if (!fs.existsSync(file)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return new NextResponse(fs.readFileSync(file), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' },
  })
}
