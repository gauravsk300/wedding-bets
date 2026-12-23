'use client'

import { useState } from 'react'
import { CATEGORY_META, formatLine, lineExample } from '../lib/utils'
import { CATEGORY_TONE } from './theme'
import type { Market, MarketCategory } from '../types'

interface Props {
  userName: string
  onClose: () => void
  onCreated: (market: Market) => void
  editing?: Market // set to edit an existing bet instead of creating one
}

export default function CreateMarketModal({ onClose, onCreated, editing }: Props) {
  const [title, setTitle] = useState(editing?.title ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [category, setCategory] = useState<MarketCategory>(editing?.category ?? 'misc')
  const [yesPrice, setYesPrice] = useState(editing?.yesPrice ?? 50)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(editing ? `/api/markets/${editing.id}` : '/api/markets', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, category, yesPrice }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      onCreated(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const noPrice = 100 - yesPrice

  return (
    <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 px-4 pb-4 sm:pb-0">
      <div className="bg-card border border-line rounded-3xl w-full max-w-sm overflow-hidden max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-5 pt-4 pb-3 border-b border-line flex items-center justify-between">
          <h2 className="font-display italic font-semibold text-[26px] leading-none text-ink tracking-tight">{editing ? 'Edit bet' : 'New bet'}</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-3">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          <div>
            <label className="text-[14px] text-muted mb-1.5 block">The question</label>
            <input
              type="text"
              placeholder="e.g. The groom cries during the vows"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={120}
              autoFocus
              className="w-full bg-paper border border-line rounded-2xl px-4 py-3 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[17px]"
            />
          </div>

          <div>
            <label className="text-[14px] text-muted mb-1.5 block">What counts (optional)</label>
            <textarea
              placeholder="Clarify what counts…"
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={240}
              rows={2}
              className="w-full bg-paper border border-line rounded-2xl px-4 py-3 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[17px] resize-none"
            />
          </div>

          <div>
            <label className="text-[14px] text-muted mb-1.5 block">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.entries(CATEGORY_META) as [MarketCategory, typeof CATEGORY_META[string]][]).map(([key, m]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  className={`text-[14px] min-h-11 px-1 rounded-full border transition-colors inline-flex items-center justify-center gap-1.5 ${
                    category === key
                      ? 'bg-sage-soft border-sage-deep text-sage-deep font-medium'
                      : 'bg-paper border-line text-muted hover:text-ink'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: CATEGORY_TONE[key] }} />
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[14px] text-muted mb-1.5 block">How likely is Yes?</label>
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="bg-sage-soft border border-sage rounded-2xl p-3 text-center text-sage-deep">
                <div className="text-[13px]">Yes</div>
                <div className="text-2xl font-semibold tabular-nums">{formatLine(yesPrice)}</div>
                <div className="text-[13px] opacity-80">{yesPrice}% · {lineExample(yesPrice)}</div>
              </div>
              <div className="bg-lotus-soft border border-[#f1b9c5] rounded-2xl p-3 text-center text-lotus-deep">
                <div className="text-[13px]">No</div>
                <div className="text-2xl font-semibold tabular-nums">{formatLine(noPrice)}</div>
                <div className="text-[13px] opacity-80">{noPrice}% · {lineExample(noPrice)}</div>
              </div>
            </div>
            <input
              type="range"
              min="1"
              max="99"
              value={yesPrice}
              onChange={e => setYesPrice(Number(e.target.value))}
              className="w-full"
              aria-label="Chance of Yes"
            />
            <div className="flex justify-between text-[13px] text-muted mt-1.5">
              <span>Unlikely</span>
              <span>50/50</span>
              <span>Likely</span>
            </div>
          </div>

          {editing && editing.totalBets > 0 && (
            <p className="text-[14px] text-muted bg-marigold-soft rounded-2xl p-3">
              {editing.totalBets} {editing.totalBets === 1 ? 'bet has' : 'bets have'} been placed. Those keep the line they got; a new line applies to new bets only.
            </p>
          )}
          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}

          <button
            type="submit"
            disabled={!title.trim() || loading}
            className="w-full bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
          >
            {loading ? 'Saving…' : editing ? 'Save changes' : 'Create bet'}
          </button>
        </form>
      </div>
    </div>
  )
}
