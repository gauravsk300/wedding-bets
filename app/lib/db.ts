import fs from 'fs'
import path from 'path'
import type { Market, Bet, StoredUser, Shot } from '../types'
import { STARTING_BALANCE } from './utils'
import { isOwner } from './auth'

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
  seedsCleared?: boolean
  resetPlayers1?: boolean // one-time wipe of all players before launch
  maintenance?: boolean // "under construction": only the bride and groom can use the app
  cleanup2?: boolean // one-time: bets cleared, guests logged out, construction mode on
  adminsAdded?: string[] // one-time admin additions already applied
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

const DEFAULT_ADMINS = (process.env.ADMIN_NAMES || 'Rajeev Laungani,Saahil Dhulla')
  .split(',').map(n => n.trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean)

function emptyDB(): DB {
  return { users: [], markets: [], bets: [], shots: [], sessions: [], settings: { adminKeys: DEFAULT_ADMINS, guests: [], seedsCleared: true, resetPlayers1: true, cleanup2: true, adminsAdded: ['Rajeev Laungani', 'Saahil Dhulla'] } }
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
    // One-time: admins added on request (they can be removed later in the app)
    for (const n of ['Rajeev Laungani', 'Saahil Dhulla']) {
      db.settings.adminsAdded ||= []
      if (db.settings.adminsAdded.includes(n)) continue
      if (!db.settings.adminKeys.some(k => k.replace(/\s+/g, '').toLowerCase() === n.replace(/\s+/g, '').toLowerCase())) db.settings.adminKeys.push(n)
      db.settings.adminsAdded.push(n)
      writeDB(db)
    }
    // One-time reset before launch: everyone signs up again with a username.
    // Keeps the guest list, admins and sheet link.
    if (!db.settings.resetPlayers1) {
      db.users = []
      db.sessions = []
      db.bets = []
      db.shots = []
      db.markets = []
      try { fs.rmSync(SHOTS_DIR, { recursive: true, force: true }) } catch {}
      db.settings.resetPlayers1 = true
      db.settings.seedsCleared = true
      writeDB(db)
    }
    // One-time (23 Dec): delete every bet with stakes refunded, log out everyone
    // but the bride and groom, and switch on "under construction"
    if (!db.settings.cleanup2) {
      for (const bet of db.bets) {
        const u = db.users.find(x => x.id === bet.userId)
        if (!u) continue
        if (bet.settled && bet.won) {
          u.balance -= bet.winnings || 0
          u.totalWon -= bet.winnings || 0
          u.betsWon -= 1
        }
        u.balance += bet.amount
        u.totalWagered -= bet.amount
        u.betsPlaced -= 1
      }
      db.bets = []
      db.markets = []
      db.sessions = db.sessions.filter(s => {
        const u = db.users.find(x => x.id === s.userId)
        return !!u && isOwner(db, u)
      })
      db.settings.maintenance = true
      db.settings.cleanup2 = true
      writeDB(db)
    }
    // One-time clean-up: the 8 sample bets the app used to start with.
    // Only ones nobody has bet on are removed.
    if (!db.settings.seedsCleared) {
      const betOn = new Set(db.bets.map(b => b.marketId))
      db.markets = db.markets.filter(m => !m.id.startsWith('seed-') || betOn.has(m.id))
      db.settings.seedsCleared = true
      writeDB(db)
    }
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

