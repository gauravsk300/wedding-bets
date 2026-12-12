'use client'

import { useState } from 'react'
import type { User } from '../types'

interface Props {
  onJoin: (user: User) => void
}

export default function UserSetup({ onJoin }: Props) {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      onJoin(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm text-center">
        <img src="crest.webp" alt="R & G wedding crest, January 2027" className="w-64 max-w-[75%] h-auto mx-auto" />
        <h1 className="font-display italic font-semibold text-[44px] leading-none text-ink mt-3 tracking-tight">Wedding Bets</h1>
        <p className="text-muted text-[17px] mt-3 mb-6">Pick a name to claim your 1,000 chips</p>

        <form onSubmit={handleSubmit} className="space-y-3 text-left">
          <input
            type="text"
            placeholder="Your name or nickname"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={24}
            autoFocus
            className="w-full bg-card border border-line rounded-2xl px-4 py-3.5 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[17px]"
          />
          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}
          <button
            type="submit"
            disabled={!name.trim() || loading}
            className="w-full bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
          >
            {loading ? 'Joining…' : "Let's go →"}
          </button>
        </form>

        <p className="text-muted text-[15px] italic mt-6">
          Same name, same account. Share the link with every guest.
        </p>
      </div>
    </div>
  )
}
