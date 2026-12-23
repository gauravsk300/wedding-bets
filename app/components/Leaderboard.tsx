'use client'

import { formatShort } from '../lib/utils'
import type { User } from '../types'

interface Props {
  users: User[]
  currentUserId: string
  onOpenProfile: (userId: string) => void
}

export default function Leaderboard({ users, currentUserId, onOpenProfile }: Props) {
  const sorted = [...users].sort((a, b) => {
    const profitA = a.totalWon - a.totalWagered
    const profitB = b.totalWon - b.totalWagered
    return profitB - profitA
  })

  if (users.length === 0) {
    return (
      <div className="text-center py-16 text-muted italic">
        <p>No players yet. Be the first to join!</p>
      </div>
    )
  }

  const medal = ['bg-marigold text-card', 'bg-sage text-[#34481c]', 'bg-lotus text-card']

  return (
    <div className="space-y-2.5">
      <div className="text-center mb-4"><span className="ribbon">Ranked by net winnings</span></div>
      {sorted.map((user, i) => {
        const profit = user.totalWon - user.totalWagered
        const winRate = user.betsPlaced > 0 ? Math.round((user.betsWon / user.betsPlaced) * 100) : 0
        const isMe = user.id === currentUserId

        return (
          <button
            key={user.id}
            onClick={() => onOpenProfile(user.id)}
            className={`card w-full text-left flex items-center gap-3 px-4 py-3 hover:border-sage ${isMe ? '!border-sage-deep !bg-sage-soft' : ''}`}
          >
            <div className={`w-9 h-9 rounded-full grid place-items-center text-[15px] font-semibold shrink-0 ${medal[i] || 'bg-paper border border-line text-muted'}`}>
              {i + 1}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[17px] truncate text-ink">
                  <span className="font-semibold">{user.username || user.name}</span>
                  {user.username && <span className="text-muted"> ({user.name})</span>}
                </span>
                {isMe && <span className="text-[13px] italic text-sage-deep shrink-0">you</span>}
              </div>
              <div className="text-[13px] text-muted">
                {user.betsPlaced} bets · {winRate}% won{user.refills ? ` · ${user.refills} ${user.refills === 1 ? 'shot' : 'shots'}` : ''}
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[17px] font-semibold text-ink">{formatShort(user.balance)}</div>
              <div className={`text-[13px] font-medium ${profit > 0 ? 'text-sage-deep' : profit < 0 ? 'text-lotus-deep' : 'text-muted'}`}>
                {profit > 0 ? '+' : ''}{formatShort(profit)}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
