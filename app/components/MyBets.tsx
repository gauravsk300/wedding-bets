'use client'

import { useState } from 'react'
import { formatLine, formatShort, timeAgo } from '../lib/utils'
import type { Bet } from '../types'

type Filter = 'all' | 'pending' | 'won' | 'lost'

interface Props {
  bets: Bet[]
  isMe?: boolean
}

export default function MyBets({ bets, isMe = true }: Props) {
  const [filter, setFilter] = useState<Filter>('all')

  const filtered = bets.filter(b => {
    if (filter === 'pending') return !b.settled
    if (filter === 'won') return b.settled && b.won
    if (filter === 'lost') return b.settled && !b.won
    return true
  }).sort((a, b) => b.placedAt - a.placedAt)


  if (bets.length === 0) {
    return (
      <div className="text-center py-16 text-muted italic">
        <p>{isMe ? 'No bets yet. Find a market and place your first one!' : 'No bets yet.'}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1 bg-marigold-soft rounded-full p-1">
        {(['all', 'pending', 'won', 'lost'] as Filter[]).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex-1 min-h-10 text-[15px] rounded-full transition-colors ${
              filter === f ? 'bg-card text-ink font-medium shadow-sm' : 'text-marigold-deep'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-center text-muted italic py-8">No {filter} bets</p>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(bet => (
            <div key={bet.id} className={`card px-4 py-3 ${bet.settled && !bet.won ? 'opacity-70' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-ink text-[17px] font-medium leading-snug flex-1">{bet.marketTitle}</p>
                <StatusBadge bet={bet} />
              </div>
              <div className="flex items-center justify-between text-[14px] text-muted mt-2">
                <div className="flex items-center gap-2">
                  <span className={`font-semibold ${bet.side === 'yes' ? 'text-sage-deep' : 'text-lotus-deep'}`}>
                    {bet.side === 'yes' ? 'Yes' : 'No'} at {formatLine(bet.price)}
                  </span>
                  <span>·</span>
                  <span>{formatShort(bet.amount)}</span>
                </div>
                <div className="text-right">
                  {bet.settled && bet.won ? (
                    <span className="text-sage-deep font-semibold">+{formatShort((bet.winnings || 0) - bet.amount)}</span>
                  ) : bet.settled ? (
                    <span className="text-lotus-deep">-{formatShort(bet.amount)}</span>
                  ) : (
                    <span>→ {formatShort(bet.payout)} if right</span>
                  )}
                </div>
              </div>
              <div className="text-[13px] text-muted/80 mt-1">{timeAgo(bet.placedAt)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusBadge({ bet }: { bet: Bet }) {
  if (!bet.settled) {
    return <span className="text-[13px] bg-marigold-soft text-marigold-deep px-2.5 py-0.5 rounded-full shrink-0">Pending</span>
  }
  if (bet.won) {
    return <span className="text-[13px] bg-sage-soft text-sage-deep px-2.5 py-0.5 rounded-full shrink-0">Won</span>
  }
  return <span className="text-[13px] bg-lotus-soft text-lotus-deep px-2.5 py-0.5 rounded-full shrink-0">Lost</span>
}
