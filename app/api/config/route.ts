import { connection, NextResponse } from 'next/server'
import { readDB } from '../../lib/db'

// Read at request time so the album link can be changed in Railway without a rebuild
export async function GET() {
  await connection()
  return NextResponse.json({ albumUrl: process.env.PHOTO_ALBUM_URL || '', maintenance: !!readDB().settings.maintenance })
}
