import fs from 'fs'
import path from 'path'
import type { Market, Bet, StoredUser, Shot } from '../types'
import { STARTING_BALANCE } from './utils'

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
export const SHOTS_DIR = path.join(DATA_DIR, 'shots')
const DB_PATH = path.join(DATA_DIR, 'db.json')

export interface Session {
  token: string
  userId: string
  createdAt: number
}

export interface Settings {
  adminKeys: string[] // lower-case full names
  guests: string[] // everyone allowed in: sheetGuests + extraGuests. Empty = anyone can join
  sheetGuests?: string[] // pulled from the RSVP sheet
  extraGuests?: string[] // added by hand in the Admin tab
  sheet?: { url: string; tab: string; column: string; syncedAt?: number; count?: number }
}

export interface DB {
  users: StoredUser[]
  markets: Market[]
  bets: Bet[]
  shots: Shot[]
  sessions: Session[]
  settings: Settings
}

const DEFAULT_ADMINS = (process.env.ADMIN_NAMES || 'Gaurav Kumar,Roshni Ram Mohan')
  .split(',').map(n => n.trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean)

function emptyDB(): DB {
  return { users: [], markets: seedMarkets(), bets: [], shots: [], sessions: [], settings: { adminKeys: DEFAULT_ADMINS, guests: [] } }
}

export function readDB(): DB {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return writeDB(emptyDB())
    }
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) as DB
    db.shots ||= []
    db.sessions ||= []
    db.settings ||= { adminKeys: DEFAULT_ADMINS, guests: [] }
    for (const u of db.users) {
      u.bankReceived ??= STARTING_BALANCE
      u.refills ??= 0
    }
    return db
  } catch {
    return emptyDB()
  }
}

export function writeDB(data: DB): DB {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
  // write to a temp file then rename, so a crash mid-write never leaves a broken db.json
  const tmp = DB_PATH + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
  fs.renameSync(tmp, DB_PATH)
  return data
}

function seedMarkets(): Market[] {
  const now = Date.now()
  return [
    {
      id: 'seed-1', title: 'The groom cries during the vows',
      description: 'Happy tears count. Ugly cry definitely counts.',
      creator: 'WeddingHost', createdAt: now, category: 'ceremony',
      yesPrice: 72, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-2', title: 'Someone gives a painfully awkward toast',
      description: 'Anything that makes the room go quiet with secondhand embarrassment.',
      creator: 'WeddingHost', createdAt: now, category: 'reception',
      yesPrice: 82, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-3', title: 'The couple leaves the reception before midnight',
      creator: 'WeddingHost', createdAt: now, category: 'reception',
      yesPrice: 55, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-4', title: 'Someone falls on the dance floor',
      description: 'Any fall, stumble-to-the-ground, or dramatic drop counts.',
      creator: 'WeddingHost', createdAt: now, category: 'dancing',
      yesPrice: 38, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-5', title: 'DJ plays a song nobody recognizes',
      description: 'If 3+ people at your table look at each other confused, it counts.',
      creator: 'WeddingHost', createdAt: now, category: 'dancing',
      yesPrice: 65, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-6', title: 'Someone shows up underdressed',
      description: 'Jeans, gym shoes, or cargo shorts at a formal wedding.',
      creator: 'WeddingHost', createdAt: now, category: 'drama',
      yesPrice: 28, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-7', title: 'Photographer makes them redo a pose 3+ times',
      description: '"One more — chin slightly down, eyes up..."',
      creator: 'WeddingHost', createdAt: now, category: 'ceremony',
      yesPrice: 78, status: 'open', totalBets: 0, totalVolume: 0,
    },
    {
      id: 'seed-8', title: 'Someone gets food on their outfit',
      description: 'Any visible stain visible in the photos.',
      creator: 'WeddingHost', createdAt: now, category: 'food',
      yesPrice: 50, status: 'open', totalBets: 0, totalVolume: 0,
    },
  ]
}
