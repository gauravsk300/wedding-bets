'use client'

import { useState } from 'react'
import type { Market, BetSide } from '../types'

interface Props {
  market: Market
  resolverName: string
  onClose: () => void
  onResolved: (market: Market) => void
}

export default function ResolveModal({ market, resolverName, onClose, onResolved }: Props) {
  const [result, setResult] = useState<BetSide | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleResolve() {
    if (!result) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/markets/${market.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result, resolvedBy: resolverName }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      onResolved(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 px-4 pb-4 sm:pb-0">
      <div className="bg-card border border-line rounded-3xl w-full max-w-sm overflow-hidden shadow-xl">
        <div className="px-5 pt-4 pb-3 border-b border-line flex items-center justify-between">
          <h2 className="font-display italic font-semibold text-[26px] leading-none text-ink tracking-tight">Settle this bet</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-3">×</button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <p className="text-ink text-[17px] leading-snug">{market.title}</p>

          <div>
            <p className="text-[14px] text-muted mb-2">What happened?</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setResult('yes')}
                className={`py-4 rounded-2xl text-[17px] font-semibold border transition-colors ${
                  result === 'yes'
                    ? 'bg-sage-deep border-sage-deep text-card'
                    : 'bg-sage-soft border-sage text-sage-deep'
                }`}
              >
                It happened
              </button>
              <button
                onClick={() => setResult('no')}
                className={`py-4 rounded-2xl text-[17px] font-semibold border transition-colors ${
                  result === 'no'
                    ? 'bg-lotus-deep border-lotus-deep text-card'
                    : 'bg-lotus-soft border-[#f1b9c5] text-lotus-deep'
                }`}
              >
                It didn&apos;t
              </button>
            </div>
          </div>

          {result && (
            <div className="bg-marigold-soft rounded-2xl p-3 text-[15px] text-ink">
              Everyone who bet <strong className={result === 'yes' ? 'text-sage-deep' : 'text-lotus-deep'}>{result === 'yes' ? 'Yes' : 'No'}</strong> gets paid. Other bets are lost.
            </div>
          )}

          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}

          <button
            onClick={handleResolve}
            disabled={!result || loading}
            className="w-full bg-ink hover:bg-black disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
          >
            {loading ? 'Settling…' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}
