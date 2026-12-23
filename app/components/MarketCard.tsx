'use client'

import { CATEGORY_META, formatLine, formatShort, lineExample, timeAgo } from '../lib/utils'
import { CATEGORY_TONE } from './theme'
import type { Market, BetSide } from '../types'

interface Props {
  market: Market
  onBet: (market: Market, side: BetSide) => void
  onResolve: (market: Market) => void
  currentUserId: string
  isAdmin?: boolean
  onEdit?: (market: Market) => void
}

export default function MarketCard({ market, onBet, onResolve, isAdmin, currentUserId, onEdit }: Props) {
  const canEditOwn = !isAdmin && market.creatorId === currentUserId && market.totalBets === 0 && market.status === 'open'
  const meta = CATEGORY_META[market.category]
  const tone = CATEGORY_TONE[market.category] || '#7a7264'
  const noPrice = 100 - market.yesPrice
  const isResolved = market.status === 'resolved'

  return (
    <div className={`card p-4 ${isResolved ? 'opacity-75' : ''}`}>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
          <span className="w-2 h-2 rounded-full" style={{ background: tone }} />
          {meta.label}
        </span>
        <div className="flex items-center gap-2">
          {market.totalVolume > 0 && (
            <span className="text-[13px] text-muted">{formatShort(market.totalVolume)} bet</span>
          )}
          {canEditOwn && onEdit && (
            <button
              onClick={() => onEdit(market)}
              className="text-[13px] text-sage-deep bg-sage-soft rounded-full px-3 min-h-8"
              aria-label="Edit your bet"
            >
              Edit
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => onResolve(market)}
              className="text-[13px] text-marigold-deep bg-marigold-soft rounded-full px-3 min-h-8"
              aria-label="Admin options for this bet"
            >
              Admin
            </button>
          )}
        </div>
      </div>

      <p className="text-ink font-semibold text-[19px] leading-snug mb-1">{market.title}</p>
      {market.description && (
        <p className="text-muted italic text-[15px] mb-3 leading-snug">{market.description}</p>
      )}

      {isResolved && market.result && (
        <div className={`rounded-xl px-4 py-3 my-3 text-center font-semibold ${market.result === 'yes' ? 'bg-sage-soft text-sage-deep' : 'bg-lotus-soft text-lotus-deep'}`}>
          Settled: {market.result === 'yes' ? 'it happened' : "it didn't happen"}
        </div>
      )}

      {!isResolved && (
        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <button
            onClick={() => onBet(market, 'yes')}
            className="bg-sage-soft hover:bg-sage border border-sage text-sage-deep rounded-2xl px-3.5 py-2.5 transition-colors"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] font-medium">Yes</span>
              <span className="text-[24px] font-semibold leading-tight tabular-nums">{formatLine(market.yesPrice)}</span>
            </div>
            <div className="text-[13px] opacity-80 text-left">{lineExample(market.yesPrice)}</div>
          </button>
          <button
            onClick={() => onBet(market, 'no')}
            className="bg-lotus-soft hover:bg-[#f6cfd7] border border-[#f1b9c5] text-lotus-deep rounded-2xl px-3.5 py-2.5 transition-colors"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] font-medium">No</span>
              <span className="text-[24px] font-semibold leading-tight tabular-nums">{formatLine(noPrice)}</span>
            </div>
            <div className="text-[13px] opacity-80 text-left">{lineExample(noPrice)}</div>
          </button>
        </div>
      )}

      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-line text-[13px] text-muted">
        <span>by {market.creator}</span>
        <span>{timeAgo(market.createdAt)}</span>
      </div>
    </div>
  )
}
