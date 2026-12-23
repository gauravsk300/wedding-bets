import fs from 'fs'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'
import { readDB, writeDB, SHOTS_DIR } from '../../lib/db'
import { generateId, MIN_BET, REFILL_AMOUNT } from '../../lib/utils'
import { currentUser, publicUser, unauthorized, maintenanceBlock } from '../../lib/auth'

const MAX_BYTES = 8 * 1024 * 1024

// A guest who is out of rupees sends a fresh photo of their shot and gets ₹5 lakh.
export async function POST(req: NextRequest) {
  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Send the photo as a form upload' }, { status: 400 })
  }
  const photo = form.get('photo')
  if (!(photo instanceof Blob) || photo.size === 0) {
    return NextResponse.json({ error: 'Take a photo of your shot first' }, { status: 400 })
  }
  if (!photo.type.startsWith('image/')) return NextResponse.json({ error: 'That is not a photo' }, { status: 400 })
  if (photo.size > MAX_BYTES) return NextResponse.json({ error: 'Photo is too large' }, { status: 400 })

  const db = readDB()
  const user = await currentUser(db)
  if (!user) return unauthorized()
  { const blocked = maintenanceBlock(db, user); if (blocked) return blocked }
  if (user.balance >= MIN_BET) {
    return NextResponse.json({ error: 'The bank only pays out once you are out of rupees' }, { status: 400 })
  }

  const id = generateId()
  fs.mkdirSync(SHOTS_DIR, { recursive: true })
  fs.writeFileSync(path.join(SHOTS_DIR, `${id}.jpg`), Buffer.from(await photo.arrayBuffer()))

  const shot = { id, userId: user.id, userName: user.name, amount: REFILL_AMOUNT, takenAt: Date.now() }
  db.shots.push(shot)
  user.balance += REFILL_AMOUNT
  user.bankReceived += REFILL_AMOUNT
  user.refills += 1
  writeDB(db)
  return NextResponse.json({ shot, user: publicUser(db, user) }, { status: 201 })
}
