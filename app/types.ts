export type MarketCategory = 'ceremony' | 'reception' | 'dancing' | 'drama' | 'food' | 'misc'
export type MarketStatus = 'open' | 'resolved'
export type BetSide = 'yes' | 'no'

export interface Market {
  id: string
  title: string
  description?: string
  creator: string
  creatorId?: string
  editedAt?: number
  createdAt: number
  category: MarketCategory
  yesPrice: number // 1–99: creator-set probability for YES
  status: MarketStatus
  result?: BetSide
  resolvedBy?: string
  resolvedAt?: number
  totalBets: number
  totalVolume: number
}

export interface Bet {
  id: string
  marketId: string
  marketTitle: string
  userId: string
  userName: string
  side: BetSide
  amount: number
  price: number // price at time of bet
  payout: number // potential payout if correct
  placedAt: number
  settled: boolean
  won?: boolean
  winnings?: number
}

export interface User {
  id: string
  name: string
  username?: string // fun display name, shown as "username (Real Name)"
  balance: number
  totalWagered: number
  totalWon: number
  betsPlaced: number
  betsWon: number
  bankReceived: number // starting money plus every refill from the bank
  refills: number // how many shots they've taken for a refill
  isAdmin?: boolean // filled in by the server from the admin list
  isOwner?: boolean // bride or groom: can add and remove admins
  hasPin?: boolean
}

// Stored on the server only; never sent to the browser
export interface StoredUser extends User {
  guestKey?: string // the guest-list entry this account belongs to
  pinHash?: string
  pinSalt?: string
  failedPins?: number
  lockedUntil?: number
}

export interface Shot {
  id: string
  userId: string
  userName: string
  amount: number // rupees received for this shot
  takenAt: number
}
