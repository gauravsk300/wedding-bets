'use client'

import { useEffect, useRef, useState } from 'react'
import type { User } from '../types'

interface Props {
  onJoin: (user: User) => void
}

type Step = 'name' | 'create-pin' | 'confirm-pin' | 'enter-pin'

const field =
  'w-full bg-card border border-line rounded-2xl px-4 py-3.5 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[17px]'

export default function UserSetup({ onJoin }: Props) {
  const [step, setStep] = useState<Step>('name')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [username, setUsername] = useState('')
  const [nameError, setNameError] = useState(false)
  const [shownName, setShownName] = useState('')
  const [existing, setExisting] = useState(false)
  const [pin, setPin] = useState('')
  const [firstPin, setFirstPin] = useState('')
  const [players, setPlayers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const pinRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/users')
      .then(r => (r.ok ? r.json() : []))
      .then((u: User[]) => setPlayers([...u].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (step !== 'name') setTimeout(() => pinRef.current?.focus(), 50)
  }, [step])

  const tidy = (v: string) => v.trim().replace(/\s+/g, ' ')
  const ready = !!tidy(first) && !!tidy(last)
  const clean = `${tidy(first)} ${tidy(last)}`
  const match = ready ? players.find(p => p.name.toLowerCase() === clean.toLowerCase()) : undefined
  const returning = !!match?.username // already has a username: just log in
  const canGo = ready && (returning || username.trim().length >= 3)

  async function call(f: string, l: string, p?: string) {
    setLoading(true)
    setError('')
    setNameError(false)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: f, lastName: l, username: username.trim(), pin: p }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.field === 'username') {
          setNameError(true)
          setStep('name')
          setPin('')
          setFirstPin('')
        }
        throw new Error(data.error || 'Something went wrong')
      }
      if (data.user) return onJoin(data.user)
      setShownName(data.name)
      setExisting(!!data.existing)
      setPin('')
      setStep(data.step)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setPin('')
    } finally {
      setLoading(false)
    }
  }

  function pickPlayer(name: string) {
    const [f, ...rest] = name.split(' ')
    setFirst(f)
    setLast(rest.join(' '))
    call(f, rest.join(' '))
  }

  function submitPin(e: React.FormEvent) {
    e.preventDefault()
    if (pin.length !== 4) return
    if (step === 'create-pin') {
      setFirstPin(pin)
      setPin('')
      setStep('confirm-pin')
      return
    }
    if (step === 'confirm-pin' && pin !== firstPin) {
      setError("Those PINs didn't match. Pick one again.")
      setPin('')
      setFirstPin('')
      setStep('create-pin')
      return
    }
    call(tidy(first), tidy(last), pin)
  }

  function back() {
    setStep('name')
    setPin('')
    setFirstPin('')
    setError('')
  }

  const pinTitle =
    step === 'enter-pin' ? `Welcome back, ${shownName.split(' ')[0]}` :
    step === 'confirm-pin' ? 'Type it once more' :
    existing ? `Set a PIN, ${shownName.split(' ')[0]}` : `Hi ${shownName.split(' ')[0]}! Pick a PIN`
  const pinHelp =
    step === 'enter-pin' ? 'Enter your 4-digit PIN.' :
    step === 'confirm-pin' ? 'Just to make sure.' :
    "4 digits you'll remember. You'll need it to log in on another phone, and it stops anyone else using your name."

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="crest.webp" alt="R & G wedding crest, January 2027" className={`h-auto mx-auto ${step === 'name' ? 'w-40 max-w-[50%]' : 'w-28'}`} />
        <h1 className="font-display italic font-semibold text-[44px] leading-none text-ink mt-3 tracking-tight">Wedding Bets</h1>

        {step === 'name' ? (
          <>
            <p className="text-muted text-[17px] mt-3 mb-6">Pick a username for the leaderboard, and enter your name as it appears on your invite.</p>
            <form onSubmit={e => { e.preventDefault(); if (canGo) call(tidy(first), tidy(last)) }} className="space-y-3 text-left">
              <div>
                <label htmlFor="username" className="text-[14px] text-muted block mb-1 px-1">Username</label>
                {returning ? (
                  <div className={`${field} text-muted`}>{match!.username} <span className="text-[14px]">· welcome back</span></div>
                ) : (
                  <input id="username" type="text" placeholder="e.g. ShaadiShark" value={username}
                    onChange={e => { setUsername(e.target.value); if (nameError) { setNameError(false); setError('') } }}
                    maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                    aria-invalid={nameError}
                    className={`${field} ${nameError ? 'border-lotus-deep' : ''}`} />
                )}
                {!returning && <p className="text-[13px] text-muted mt-1 px-1">Shown on the leaderboard as &ldquo;{username.trim() || 'ShaadiShark'}{ready ? ` (${clean})` : ' (Your Name)'}&rdquo;</p>}
              </div>
              <div>
              <p className="text-[14px] text-muted px-1 mb-1">Full name</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="first-name" className="sr-only">First name</label>
                  <input id="first-name" type="text" placeholder="First name" value={first} onChange={e => setFirst(e.target.value)}
                    maxLength={20} autoComplete="given-name" autoCapitalize="words" className={field} />
                </div>
                <div>
                  <label htmlFor="last-name" className="sr-only">Last name</label>
                  <input id="last-name" type="text" placeholder="Last name" value={last} onChange={e => setLast(e.target.value)}
                    maxLength={20} autoComplete="family-name" autoCapitalize="words" className={field} />
                </div>
              </div>
              </div>
              {error && <p className="text-lotus-deep text-[15px]">{error}</p>}
              <button
                type="submit"
                disabled={!canGo || loading}
                className="w-full bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
              >
                {loading ? 'One sec…' : match ? `Continue as ${match.name}` : 'Continue'}
              </button>
            </form>

            {players.length > 0 && (
              <div className="mt-8">
                <p className="text-[15px] text-muted mb-3">Already playing? Tap your name</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {players.map(p => (
                    <button
                      key={p.id}
                      onClick={() => pickPlayer(p.name)}
                      disabled={loading}
                      className="bg-card border border-line hover:border-sage-deep text-ink text-[16px] rounded-full px-4 min-h-11"
                    >
                      {p.username ? <>{p.username} <span className="text-muted">({p.name})</span></> : p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={submitPin} className="mt-5 space-y-4">
            <div>
              <p className="text-ink text-[22px] font-semibold">{pinTitle}</p>
              <p className="text-muted text-[16px] mt-1">{pinHelp}</p>
            </div>
            <label htmlFor="pin" className="sr-only">4-digit PIN</label>
            <div className="relative mx-auto w-[248px]" onClick={() => pinRef.current?.focus()}>
              <input
                ref={pinRef}
                id="pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={step === 'enter-pin' ? 'current-password' : 'new-password'}
                maxLength={4}
                value={pin}
                onChange={e => { setError(''); setPin(e.target.value.replace(/\D/g, '').slice(0, 4)) }}
                className="absolute inset-0 opacity-0 text-[16px]"
              />
              <div className="grid grid-cols-4 gap-3" aria-hidden="true">
                {[0, 1, 2, 3].map(i => (
                  <div
                    key={i}
                    className={`h-14 rounded-2xl border-2 grid place-items-center text-[28px] bg-card ${
                      i === pin.length ? 'border-sage-deep' : 'border-line'
                    }`}
                  >
                    {pin[i] ? '•' : ''}
                  </div>
                ))}
              </div>
            </div>
            {error && <p className="text-lotus-deep text-[15px]">{error}</p>}
            <button
              type="submit"
              disabled={pin.length !== 4 || loading}
              className="w-full bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[17px] font-medium py-3.5 rounded-2xl transition-colors"
            >
              {loading ? 'One sec…' : step === 'enter-pin' ? 'Log in' : step === 'create-pin' ? 'Next' : existing ? 'Save PIN' : 'Save PIN and get ₹10 lakh'}
            </button>
            <button type="button" onClick={back} className="text-[15px] text-muted min-h-11">
              ← Not {shownName}?
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
