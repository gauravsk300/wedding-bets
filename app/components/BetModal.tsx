'use client'

import { useState } from 'react'
import { calcPayout, formatLine, formatRupees, formatShort, MIN_BET } from '../lib/utils'
import type { Market, BetSide, User } from '../types'

interface Props {
  market: Market
  side: BetSide
  user: User
  onClose: () => void
  onBetPlaced: (updatedUser: User) => void
  onOpenBank: () => void
}

const PRESETS = [50_000, 1_00_000, 2_50_000, 5_00_000]

export default function BetModal({ market, side, user, onClose, onBetPlaced, onOpenBank }: Props) {
  // Amount is typed in lakh (1 = ₹1,00,000)
  const [lakh, setLakh] = useState('')
  const [exact, setExact] = useState<number | null>(null) // set by presets / All in
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const price = side === 'yes' ? market.yesPrice : 100 - market.yesPrice
  const amount = exact ?? Math.round((parseFloat(lakh) || 0) * 1_00_000)
  const payout = calcPayout(amount, price)
  const profit = payout - amount
  const afterBalance = user.balance - amount
  const tooMuch = amount > user.balance
  const isValid = amount >= MIN_BET && !tooMuch

  const setRupees = (r: number) => {
    setExact(r)
    setLakh(String(Math.floor((r / 1_00_000) * 100) / 100))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValid) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/bets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, marketId: market.id, side, amount }),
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
              Betting {isYes ? 'Yes' : 'No'} at {formatLine(price)}
            </span>
            <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-3">×</button>
          </div>
          <p className="text-ink font-medium text-[17px] leading-snug">{market.title}</p>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {user.balance < MIN_BET ? (
            <div className="bg-marigold-soft rounded-2xl p-4 text-center">
              <p className="text-ink text-[16px] mb-3">You&apos;re out of rupees.</p>
              <button type="button" onClick={onOpenBank} className="w-full min-h-12 rounded-2xl bg-lotus-deep text-card text-[16px] font-medium">
                Take a shot for ₹5L
              </button>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <label htmlFor="bet-amount" className="text-[14px] text-muted">How much? (in lakh)</label>
                  <span className="text-[13px] text-muted">You have {formatShort(user.balance)}</span>
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl text-muted">₹</span>
                  <input
                    id="bet-amount"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    placeholder="1"
                    value={lakh}
                    onChange={e => { setExact(null); setLakh(e.target.value) }}
                    autoFocus
                    className="w-full bg-paper border border-line rounded-2xl pl-9 pr-24 py-3 text-ink text-xl font-semibold focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage"
                  />
                  <span className="absolute right-20 top-1/2 -translate-y-1/2 text-[15px] text-muted">lakh</span>
                  <button
                    type="button"
                    onClick={() => setRupees(user.balance)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[14px] text-marigold-deep font-medium min-h-10"
                  >
                    All in
                  </button>
                </div>
                <div className="flex gap-2 mt-2">
                  {PRESETS.filter(v => v <= user.balance).map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setRupees(v)}
                      className={`flex-1 text-[15px] rounded-full min-h-10 transition-colors ${amount === v ? 'bg-marigold text-card' : 'bg-marigold-soft hover:bg-[#fbe3b5] text-marigold-deep'}`}
                    >
                      {formatShort(v)}
                    </button>
                  ))}
                </div>
              </div>

              {amount > 0 && (
                <div className="bg-paper border border-line rounded-2xl p-4">
                  <p className="text-[15px] text-muted">If you&apos;re right</p>
                  <p className="text-[22px] font-semibold text-ink leading-snug">
                    {formatShort(amount)} <span className="text-muted font-normal">→</span> <span className="text-sage-deep">{formatShort(payout)}</span>
                  </p>
                  <p className="text-[14px] text-muted mt-1">
                    {formatRupees(profit)} profit · {tooMuch ? <span className="text-lotus-deep">more than you have</span> : <>{formatShort(afterBalance)} left after</>}
                  </p>
                </div>
              )}
              {amount > 0 && amount < MIN_BET && <p className="text-muted text-[14px]">Minimum bet is {formatRupees(MIN_BET)}.</p>}

              {error && <p className="text-lotus-deep text-[15px]">{error}</p>}

              <button
                type="submit"
                disabled={!isValid || loading}
                className={`w-full py-3.5 rounded-2xl text-[17px] font-medium text-card transition-colors disabled:bg-line disabled:text-muted ${
                  isYes ? 'bg-sage-deep hover:bg-[#3f5824]' : 'bg-lotus-deep hover:bg-[#8f2a41]'
                }`}
              >
                {loading ? 'Placing…' : amount > 0 ? `Bet ${formatShort(amount)} on ${isYes ? 'Yes' : 'No'}` : `Place ${isYes ? 'Yes' : 'No'} bet`}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
