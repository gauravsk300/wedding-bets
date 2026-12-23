'use client'

import { useState } from 'react'
import type { Market, BetSide } from '../types'

interface Props {
  market: Market
  resolverName: string
  onClose: () => void
  onResolved: (market: Market) => void
  onDeleted: (marketId: string) => void
  onEdit: (market: Market) => void
}

export default function ResolveModal({ market, onClose, onResolved, onDeleted, onEdit }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false)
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
        body: JSON.stringify({ result }),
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

  async function handleDelete() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/markets/${market.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      onDeleted(market.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  const isResolved = market.status === 'resolved'

  return (
    <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 px-4 pb-4 sm:pb-0">
      <div className="bg-card border border-line rounded-3xl w-full max-w-sm overflow-hidden shadow-xl">
        <div className="px-5 pt-4 pb-3 border-b border-line flex items-center justify-between">
          <h2 className="font-display italic font-semibold text-[26px] leading-none text-ink tracking-tight">{isResolved ? 'Admin' : 'Settle, edit or delete'}</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-3">×</button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <p className="text-ink text-[17px] leading-snug">{market.title}</p>

{!isResolved && (<>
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
          </>)}

          {isResolved && error && <p className="text-lotus-deep text-[15px]">{error}</p>}

          <div className="border-t border-line pt-4 space-y-1">
            {!confirmDelete && (
              <button onClick={() => onEdit(market)} className="w-full min-h-11 text-[16px] text-sage-deep">
                Edit this bet
              </button>
            )}
            {confirmDelete ? (
              <div className="space-y-2.5">
                <p className="text-[15px] text-ink">
                  Delete this bet for everyone? All stakes go back to the players{isResolved ? ', and any winnings paid out are taken back' : ''}.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button onClick={() => setConfirmDelete(false)} disabled={loading} className="min-h-12 rounded-2xl border border-line bg-paper text-ink text-[16px]">
                    Keep it
                  </button>
                  <button onClick={handleDelete} disabled={loading} className="min-h-12 rounded-2xl bg-lotus-deep text-card text-[16px] font-medium">
                    {loading ? 'Deleting…' : 'Delete bet'}
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="w-full min-h-11 text-[16px] text-lotus-deep">
                Delete this bet
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
