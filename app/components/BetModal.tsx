'use client'

import { useState } from 'react'
import { calcPayout, calcProfit, calcMultiplier, formatChips } from '../lib/utils'
import type { Market, BetSide, User } from '../types'

interface Props {
  market: Market
  side: BetSide
  user: User
  onClose: () => void
  onBetPlaced: (updatedUser: User) => void
}

export default function BetModal({ market, side, user, onClose, onBetPlaced }: Props) {
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const price = side === 'yes' ? market.yesPrice : 100 - market.yesPrice
  const numAmount = parseInt(amount) || 0
  const payout = calcPayout(numAmount, price)
  const profit = calcProfit(numAmount, price)
  const afterBalance = user.balance - numAmount

  const isValid = numAmount >= 1 && numAmount <= user.balance

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValid) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/bets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, marketId: market.id, side, amount: numAmount }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      onBetPlaced(data.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const isYes = side === 'yes'
  const accent = isYes ? 'text-sage-deep' : 'text-lotus-deep'

  return (
    <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 px-4 pb-4 sm:pb-0">
      <div className="bg-card border border-line rounded-3xl w-full max-w-sm overflow-hidden shadow-xl">
        <div className={`px-5 py-4 border-b border-line ${isYes ? 'bg-sage-soft' : 'bg-lotus-soft'}`}>
          <div className="flex items-center justify-between mb-1">
            <span className={`text-[15px] font-semibold ${accent}`}>
              Betting {isYes ? 'Yes' : 'No'}
            </span>
            <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-3">×</button>
          </div>
          <p className="text-ink font-medium text-[17px] leading-snug">{market.title}</p>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          <div>
            <label className="text-[14px] text-muted mb-1.5 block">Amount (chips)</label>
            <div className="relative">
              <input
                type="number"
                min="1"
                max={user.balance}
                placeholder="0"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                autoFocus
                className="w-full bg-paper border border-line rounded-2xl px-4 py-3 text-ink text-xl font-semibold focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage pr-20"
              />
              <button
                type="button"
                onClick={() => setAmount(String(user.balance))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[14px] text-marigold-deep font-medium"
              >
                All in
              </button>
            </div>
            <div className="flex gap-2 mt-2">
              {[50, 100, 250, 500].filter(v => v <= user.balance).map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(String(v))}
                  className="flex-1 text-[15px] bg-marigold-soft hover:bg-[#fbe3b5] text-marigold-deep rounded-full min-h-10 transition-colors"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {numAmount > 0 && (
            <div className="bg-paper border border-line rounded-2xl p-3.5 space-y-1.5 text-[15px]">
              <div className="flex justify-between">
                <span className="text-muted">Price</span>
                <span className="text-ink">{price}¢ · pays {calcMultiplier(price)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">If you're right</span>
                <span className="text-ink font-semibold">{formatChips(payout)} chips</span>
              </div>
              <div className="flex justify-between border-t border-line pt-1.5">
                <span className="text-muted">Profit</span>
                <span className={`font-semibold ${profit >= 0 ? 'text-sage-deep' : 'text-lotus-deep'}`}>
                  +{formatChips(profit)} chips
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Balance after</span>
                <span className={afterBalance < 0 ? 'text-lotus-deep' : 'text-ink'}>
                  {formatChips(afterBalance)} chips
                </span>
              </div>
            </div>
          )}

          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}

          <button
            type="submit"
            disabled={!isValid || loading}
            className={`w-full py-3.5 rounded-2xl text-[17px] font-medium text-card transition-colors disabled:bg-line disabled:text-muted ${
              isYes ? 'bg-sage-deep hover:bg-[#3f5824]' : 'bg-lotus-deep hover:bg-[#8f2a41]'
            }`}
          >
            {loading ? 'Placing…' : `Place ${isYes ? 'Yes' : 'No'} bet`}
          </button>
        </form>
      </div>
    </div>
  )
}
