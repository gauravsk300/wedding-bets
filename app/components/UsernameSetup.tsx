'use client'

import { useState } from 'react'
import type { User } from '../types'

interface Props {
  user: User
  onDone: (user: User) => void
  onCancel?: () => void // set when changing an existing username
}

const IDEAS = ['ShaadiShark', 'BaraatBoss', 'Mehendi Maven', 'Sangeet Star', 'HaldiHustler', 'DJ Request Line']

export default function UsernameSetup({ user, onDone, onCancel }: Props) {
  const [value, setValue] = useState(user.username ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const clean = value.trim().replace(/\s+/g, ' ')

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (clean.length < 3) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: clean }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      onDone(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="crest.webp" alt="" className="w-28 h-auto mx-auto" />
        <h1 className="font-display italic font-semibold text-[36px] leading-tight text-ink mt-3 tracking-tight">
          {onCancel ? 'Change your username' : `Last step, ${user.name.split(' ')[0]}`}
        </h1>
        <p className="text-muted text-[17px] mt-2 mb-5">
          Pick a username for the leaderboard. Everyone will see it next to your real name, like{' '}
          <span className="text-ink whitespace-nowrap">{clean || 'ShaadiShark'} ({user.name})</span>.
        </p>
        <form onSubmit={save} className="space-y-3 text-left">
          <label htmlFor="username" className="sr-only">Username</label>
          <input
            id="username"
            value={value}
            onChange={e => { setError(''); setValue(e.target.value) }}
            maxLength={20}
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Your username"
            className="w-full bg-card border border-line rounded-2xl px-4 py-3.5 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[17px]"
          />
          <div className="flex justify-between text-[13px] text-muted px-1">
            <span>3–20 letters, numbers, spaces, . _ -</span>
            <span>{clean.length}/20</span>
          </div>
          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}
          <button
            type="submit"
            disabled={clean.length < 3 || loading}
            className="w-full bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
          >
            {loading ? 'Saving…' : onCancel ? 'Save username' : "Let's play"}
          </button>
        </form>
        <div className="mt-6">
          <p className="text-[14px] text-muted mb-2">Need an idea?</p>
          <div className="flex flex-wrap justify-center gap-2">
            {IDEAS.map(i => (
              <button key={i} type="button" onClick={() => { setError(''); setValue(i) }} className="bg-card border border-line text-ink text-[15px] rounded-full px-3.5 min-h-10">
                {i}
              </button>
            ))}
          </div>
        </div>
        {onCancel && (
          <button type="button" onClick={onCancel} className="mt-5 text-[15px] text-muted min-h-11">Cancel</button>
        )}
      </div>
    </div>
  )
}
