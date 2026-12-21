'use client'

import { useEffect, useState } from 'react'
import type { User } from '../types'

interface Props {
  onJoin: (user: User) => void
}

export default function UserSetup({ onJoin }: Props) {
  const [name, setName] = useState('')
  const [players, setPlayers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/users')
      .then(r => (r.ok ? r.json() : []))
      .then((u: User[]) => setPlayers([...u].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => {})
  }, [])

  const clean = name.trim().replace(/\s+/g, ' ')
  const match = players.find(p => p.name.toLowerCase() === clean.toLowerCase())

  async function join(n: string) {
    if (!n.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: n }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      onJoin(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="crest.webp" alt="R & G wedding crest, January 2027" className="w-56 max-w-[70%] h-auto mx-auto" />
        <h1 className="font-display italic font-semibold text-[44px] leading-none text-ink mt-3 tracking-tight">Wedding Bets</h1>
        <p className="text-muted text-[17px] mt-3 mb-6">Enter your name to play. Use the same name on any phone to get back to your account.</p>

        <form onSubmit={e => { e.preventDefault(); join(clean) }} className="space-y-3 text-left">
          <label htmlFor="player-name" className="sr-only">Your name</label>
          <input
            id="player-name"
            type="text"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={24}
            autoComplete="name"
            autoCapitalize="words"
            className="w-full bg-card border border-line rounded-2xl px-4 py-3.5 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[17px]"
          />
          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}
          <button
            type="submit"
            disabled={!clean || loading}
            className="w-full bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
          >
            {loading ? 'One sec…' : match ? `Log back in as ${match.name}` : clean ? `Join as ${clean} · get ₹10 lakh` : 'Join · get ₹10 lakh'}
          </button>
        </form>

        {players.length > 0 && (
          <div className="mt-8">
            <p className="text-[15px] text-muted mb-3">Already playing? Tap your name</p>
            <div className="flex flex-wrap justify-center gap-2">
              {players.map(p => (
                <button
                  key={p.id}
                  onClick={() => join(p.name)}
                  disabled={loading}
                  className="bg-card border border-line hover:border-sage-deep text-ink text-[16px] rounded-full px-4 min-h-11"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
