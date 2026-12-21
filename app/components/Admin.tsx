'use client'

import { useEffect, useState } from 'react'
import { formatShort } from '../lib/utils'
import type { User } from '../types'

interface Props {
  me: User
  users: User[]
  onChanged: () => void
}

export default function Admin({ me, users, onChanged }: Props) {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState<string[] | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    fetch('/api/admin/guests')
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d) { setSaved(d.guests); setText(d.guests.join('\n')) } })
      .catch(() => {})
  }, [])

  async function saveGuests() {
    setBusy('guests')
    setError('')
    setNote('')
    try {
      const res = await fetch('/api/admin/guests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Failed')
      setSaved(d.guests)
      setText(d.guests.join('\n'))
      setNote(
        `Saved ${d.guests.length} ${d.guests.length === 1 ? 'guest' : 'guests'}.` +
        (d.skipped.length ? ` Skipped ${d.skipped.join(', ')}: first and last name needed.` : ''),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

  async function act(u: User, action: 'reset-pin' | 'make-admin' | 'remove-admin') {
    setBusy(u.id + action)
    setError('')
    setNote('')
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Failed')
      setNote(
        action === 'reset-pin' ? `${u.name}'s PIN is cleared. They'll pick a new one next time they log in.` :
        action === 'make-admin' ? `${u.name} is now an admin.` : `${u.name} is no longer an admin.`,
      )
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

  const listCount = text.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).length
  const dirty = saved !== null && text.trim() !== saved.join('\n').trim()
  const shown = [...users]
    .filter(u => u.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(!!b.isAdmin) - Number(!!a.isAdmin) || a.name.localeCompare(b.name))

  return (
    <div className="space-y-6">
      <div className="text-center pt-2">
        <p className="font-display italic font-semibold text-[32px] leading-none text-ink tracking-tight">Admin</p>
        <p className="text-muted text-[16px] mt-2">Only admins see this tab. Settle or delete bets with the Admin button on each bet.</p>
      </div>

      {(note || error) && (
        <p className={`text-[15px] text-center ${error ? 'text-lotus-deep' : 'text-sage-deep'}`}>{error || note}</p>
      )}

      <section className="card p-4 space-y-3">
        <div>
          <p className="text-[18px] font-semibold text-ink">Guest list</p>
          <p className="text-[15px] text-muted mt-0.5">
            {saved && saved.length > 0
              ? `${saved.length} guests. Only these names (and admins) can join.`
              : 'Empty, so anyone can join right now. Paste your guest list to lock it down.'}
          </p>
        </div>
        <label htmlFor="guest-list" className="sr-only">Guest list, one full name per line</label>
        <textarea
          id="guest-list"
          value={text}
          onChange={e => setText(e.target.value)}
          rows={8}
          placeholder={'One full name per line, e.g.\nPriya Shah\nRahul Mehta'}
          className="w-full bg-paper border border-line rounded-2xl px-4 py-3 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[16px] leading-relaxed"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] text-muted">{listCount} {listCount === 1 ? 'name' : 'names'}</span>
          <button
            onClick={saveGuests}
            disabled={!dirty || busy === 'guests'}
            className="bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[16px] font-medium px-5 min-h-11 rounded-full"
          >
            {busy === 'guests' ? 'Saving…' : 'Save guest list'}
          </button>
        </div>
        <p className="text-[14px] text-muted italic">Names must match how guests type them (capitals don&apos;t matter).</p>
      </section>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[18px] font-semibold text-ink">Players ({users.length})</p>
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search players"
            className="w-40 bg-card border border-line rounded-full px-4 min-h-10 text-[16px] focus:outline-none focus:border-sage-deep"
          />
        </div>
        {shown.map(u => (
          <div key={u.id} className="card px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[17px] font-semibold text-ink truncate">
                  {u.name}
                  {u.isAdmin && <span className="ml-2 text-[13px] font-normal bg-marigold-soft text-marigold-deep rounded-full px-2 py-0.5 align-middle">admin</span>}
                </p>
                <p className="text-[13px] text-muted">
                  {formatShort(u.balance)} · {u.betsPlaced} bets · {u.hasPin ? 'PIN set' : 'No PIN yet'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-2.5">
              <button
                onClick={() => act(u, 'reset-pin')}
                disabled={!u.hasPin || !!busy}
                className="text-[14px] border border-line bg-paper text-ink rounded-full px-3.5 min-h-10 disabled:text-muted/60"
              >
                Reset PIN
              </button>
              {u.isAdmin ? (
                <button
                  onClick={() => act(u, 'remove-admin')}
                  disabled={u.id === me.id || !!busy}
                  className="text-[14px] border border-line bg-paper text-lotus-deep rounded-full px-3.5 min-h-10 disabled:text-muted/60"
                >
                  Remove admin
                </button>
              ) : (
                <button
                  onClick={() => act(u, 'make-admin')}
                  disabled={!!busy}
                  className="text-[14px] border border-line bg-paper text-sage-deep rounded-full px-3.5 min-h-10"
                >
                  Make admin
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
