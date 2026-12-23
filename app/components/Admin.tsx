'use client'

import { useEffect, useState } from 'react'
import { formatShort } from '../lib/utils'
import type { User } from '../types'

interface Props {
  me: User
  users: User[]
  onChanged: () => void
  maintenance: boolean
  onMaintenance: (on: boolean) => void
}

export default function Admin({ me, users, onChanged, maintenance, onMaintenance }: Props) {
  const [text, setText] = useState('')
  const [savedExtra, setSavedExtra] = useState<string[] | null>(null)
  const [total, setTotal] = useState(0)
  const [sheetCount, setSheetCount] = useState(0)
  const [sheet, setSheet] = useState({ url: '', tab: 'RoshGaurav - RSVP', column: 'E', syncedAt: 0 })
  const [skipped, setSkipped] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [admins, setAdmins] = useState<{ name: string; key?: string; owner: boolean; joined: boolean }[]>([])
  const [newAdmin, setNewAdmin] = useState('')

  useEffect(() => {
    fetch('/api/admin/admins').then(r => (r.ok ? r.json() : [])).then(setAdmins).catch(() => {})
  }, [])

  async function setConstruction(on: boolean) {
    setBusy('maint')
    setError('')
    setNote('')
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maintenance: on }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Failed')
      onMaintenance(d.maintenance)
      setNote(d.maintenance ? 'Under construction is on. Guests see a holding screen.' : 'The app is open to all guests.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

  async function changeAdmins(method: 'POST' | 'DELETE', payload: object, done: string) {
    setBusy('admins')
    setError('')
    setNote('')
    try {
      const res = await fetch('/api/admin/admins', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Failed')
      setAdmins(d)
      setNote(done)
      setNewAdmin('')
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

  useEffect(() => {
    fetch('/api/admin/guests')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!d) return
        setTotal(d.guests.length)
        setSheetCount(d.sheetCount)
        setSavedExtra(d.extra)
        setText(d.extra.join('\n'))
        setSheet({ url: d.sheet.url || '', tab: d.sheet.tab || '', column: d.sheet.column || 'E', syncedAt: d.sheet.syncedAt || 0 })
      })
      .catch(() => {})
  }, [])

  async function syncSheet() {
    setBusy('sheet')
    setError('')
    setNote('')
    try {
      const res = await fetch('/api/admin/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: sheet.url, tab: sheet.tab, column: sheet.column }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Failed')
      setTotal(d.guests.length)
      setSheetCount(d.sheetCount)
      setSkipped(d.skipped)
      setSheet(s => ({ ...s, syncedAt: d.sheet.syncedAt }))
      setNote(`Pulled ${d.sheetCount} names from the sheet.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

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
      setSavedExtra(d.extra)
      setText(d.extra.join('\n'))
      setTotal(d.guests.length)
      setNote(
        `Saved ${d.extra.length} extra ${d.extra.length === 1 ? 'guest' : 'guests'}.` +
        (d.skipped.length ? ` Skipped ${d.skipped.join(', ')}: first and last name needed.` : ''),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

  async function act(u: User, action: 'reset-pin' | 'reset-username' | 'make-admin' | 'remove-admin') {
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
      if (action !== 'reset-pin') fetch('/api/admin/admins').then(r => (r.ok ? r.json() : admins)).then(setAdmins).catch(() => {})
      setNote(
        action === 'reset-pin' ? `${u.name}'s PIN is cleared. They'll pick a new one next time they log in.` :
        action === 'reset-username' ? `${u.name}'s username is cleared. They'll be asked for a new one.` :
        action === 'make-admin' ? `${u.name} is now an admin.` : `${u.name} is no longer an admin.`,
      )
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy('')
    }
  }

  const shown = [...users]
    .filter(u => `${u.name} ${u.username ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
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

      {me.isOwner && (
        <section className={`card p-4 ${maintenance ? '!border-marigold !bg-marigold-soft' : ''}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[18px] font-semibold text-ink">Under construction</p>
              <p className="text-[15px] text-muted mt-0.5">
                {maintenance
                  ? 'On: guests and other admins see a holding screen. Only you and your partner can use the app.'
                  : 'Off: the app is open to everyone on the guest list.'}
              </p>
            </div>
            <button
              role="switch"
              aria-checked={maintenance}
              aria-label="Under construction"
              onClick={() => setConstruction(!maintenance)}
              disabled={busy === 'maint'}
              className={`relative w-14 h-8 rounded-full shrink-0 transition-colors ${maintenance ? 'bg-marigold' : 'bg-line'}`}
            >
              <span className={`absolute top-1 w-6 h-6 rounded-full bg-card shadow transition-all ${maintenance ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        </section>
      )}

      <section className="card p-4 space-y-3">
        <div>
          <p className="text-[18px] font-semibold text-ink">Guest list</p>
          <p className="text-[15px] text-muted mt-0.5">
            {total > 0
              ? `${total} guests can join (plus admins). Names are matched forgivingly: spacing, capitals and small typos are fine.`
              : 'Empty, so anyone can join right now. Link the RSVP sheet to lock it down.'}
          </p>
        </div>

        <div className="bg-paper border border-line rounded-2xl p-3.5 space-y-2.5">
          <p className="text-[16px] font-semibold text-ink">From the RSVP sheet</p>
          <div>
            <label htmlFor="sheet-url" className="text-[14px] text-muted">Google Sheet link (shared as &ldquo;anyone with the link&rdquo;)</label>
            <input id="sheet-url" type="url" value={sheet.url} onChange={e => setSheet(s => ({ ...s, url: e.target.value }))}
              placeholder="https://docs.google.com/spreadsheets/d/…" className="w-full bg-paper border border-line rounded-xl px-3 min-h-11 text-ink text-[16px] focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage mt-1" />
          </div>
          <div className="grid grid-cols-[1fr_5.5rem] gap-2">
            <div>
              <label htmlFor="sheet-tab" className="text-[14px] text-muted">Tab</label>
              <input id="sheet-tab" value={sheet.tab} onChange={e => setSheet(s => ({ ...s, tab: e.target.value }))} className="w-full bg-paper border border-line rounded-xl px-3 min-h-11 text-ink text-[16px] focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage mt-1" />
            </div>
            <div>
              <label htmlFor="sheet-col" className="text-[14px] text-muted">Column</label>
              <input id="sheet-col" value={sheet.column} maxLength={1} onChange={e => setSheet(s => ({ ...s, column: e.target.value.toUpperCase() }))} className="w-full bg-paper border border-line rounded-xl px-3 min-h-11 text-ink text-[16px] focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage mt-1 text-center" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px] text-muted">
              {sheet.syncedAt ? `${sheetCount} names · synced ${new Date(sheet.syncedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Not synced yet'}
            </span>
            <button
              onClick={syncSheet}
              disabled={!sheet.url || !sheet.tab || busy === 'sheet'}
              className="bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[16px] font-medium px-5 min-h-11 rounded-full shrink-0"
            >
              {busy === 'sheet' ? 'Syncing…' : sheet.syncedAt ? 'Sync again' : 'Sync from sheet'}
            </button>
          </div>
          <p className="text-[14px] text-muted italic">
            Notes like &ldquo;(Dad)&rdquo; or &ldquo;- Kid 1&rdquo; are dropped. If someone new RSVPs, they can join straight away: the app re-checks the sheet when it doesn&apos;t recognise a name.
          </p>
          {skipped.length > 0 && (
            <p className="text-[14px] text-marigold-deep">Skipped (need a first and last name): {skipped.join(', ')}</p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="guest-list" className="text-[16px] font-semibold text-ink block">Extra guests (not on the sheet)</label>
          <textarea
            id="guest-list"
            value={text}
            onChange={e => setText(e.target.value)}
            rows={4}
            placeholder={'One full name per line, e.g.\nPriya Shah'}
            className="w-full bg-paper border border-line rounded-2xl px-4 py-3 text-ink placeholder-muted/70 focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage text-[16px] leading-relaxed"
          />
          <div className="flex justify-end">
            <button
              onClick={saveGuests}
              disabled={savedExtra === null || text.trim() === savedExtra.join('\n').trim() || busy === 'guests'}
              className="bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[16px] font-medium px-5 min-h-11 rounded-full"
            >
              {busy === 'guests' ? 'Saving…' : 'Save extra guests'}
            </button>
          </div>
        </div>
      </section>

      <section className="card p-4 space-y-3">
        <div>
          <p className="text-[18px] font-semibold text-ink">Admins</p>
          <p className="text-[15px] text-muted mt-0.5">
            Admins can settle and delete bets, edit the guest list and reset PINs.
            {me.isOwner ? ' As bride or groom, you can add and remove admins.' : ' Only Gaurav and Roshni can add or remove admins.'}
          </p>
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {admins.map(a => (
            <li key={a.key ?? a.name} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[17px] text-ink truncate">{a.name}</p>
                <p className="text-[13px] text-muted">{a.owner ? 'Bride / groom' : 'Admin'}{a.joined ? '' : ' · hasn’t joined yet'}</p>
              </div>
              {me.isOwner && !a.owner && (
                <button
                  onClick={() => changeAdmins('DELETE', { key: a.key }, `${a.name} is no longer an admin.`)}
                  disabled={!!busy}
                  className="text-[14px] border border-line bg-paper text-lotus-deep rounded-full px-3.5 min-h-10 shrink-0"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        {me.isOwner && (
          <form
            onSubmit={e => { e.preventDefault(); const n = newAdmin.trim().replace(/\s+/g, ' ').replace(/\b\p{Ll}/gu, c => c.toUpperCase()); if (n) changeAdmins('POST', { name: n }, `${n} is now an admin. They'll see the Admin tab next time they open the app.`) }}
            className="flex gap-2"
          >
            <label htmlFor="new-admin" className="sr-only">New admin&apos;s full name</label>
            <input
              id="new-admin"
              value={newAdmin}
              onChange={e => setNewAdmin(e.target.value)}
              placeholder="Full name, e.g. Priya Shah"
              autoCapitalize="words"
              className="flex-1 min-w-0 bg-paper border border-line rounded-full px-4 min-h-11 text-ink text-[16px] focus:outline-none focus:border-sage-deep focus:ring-2 focus:ring-sage"
            />
            <button
              type="submit"
              disabled={newAdmin.trim().split(/\s+/).length < 2 || !!busy}
              className="bg-sage-deep hover:bg-[#3f5824] disabled:bg-line disabled:text-muted text-card text-[16px] font-medium px-5 min-h-11 rounded-full shrink-0"
            >
              Add admin
            </button>
          </form>
        )}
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
                  {u.username ? `@ ${u.username}` : 'No username yet'} · {formatShort(u.balance)} · {u.betsPlaced} bets · {u.hasPin ? 'PIN set' : 'No PIN yet'}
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
              <button
                onClick={() => act(u, 'reset-username')}
                disabled={!u.username || !!busy}
                className="text-[14px] border border-line bg-paper text-ink rounded-full px-3.5 min-h-10 disabled:text-muted/60"
              >
                Reset username
              </button>
              {me.isOwner && !u.isOwner && (u.isAdmin ? (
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
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
