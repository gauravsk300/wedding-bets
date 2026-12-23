'use client'

import { useEffect, useState } from 'react'
import { formatShort, MIN_BET, REFILL_AMOUNT, STARTING_BALANCE, timeAgo } from '../lib/utils'
import MyBets from './MyBets'
import type { Bet, Shot, User } from '../types'

interface Props {
  user: User
  isMe: boolean
  refreshKey: number
  onOpenBank: () => void
  onBack?: () => void
  onLogout?: () => void
  onEditUsername?: () => void
}

export default function Profile({ user, isMe, refreshKey, onOpenBank, onBack, onLogout, onEditUsername }: Props) {
  const [bets, setBets] = useState<Bet[]>([])
  const [shots, setShots] = useState<Shot[]>([])
  const [open, setOpen] = useState<Shot | null>(null)

  useEffect(() => {
    let live = true
    Promise.all([
      fetch(`/api/bets?userId=${encodeURIComponent(user.id)}`).then(r => (r.ok ? r.json() : [])),
      fetch(`/api/shots?userId=${encodeURIComponent(user.id)}`).then(r => (r.ok ? r.json() : [])),
    ]).then(([b, s]) => { if (live) { setBets(b); setShots(s) } }).catch(() => {})
    return () => { live = false }
  }, [user.id, user.balance, refreshKey])

  const inPlay = bets.filter(b => !b.settled).reduce((s, b) => s + b.amount, 0)
  const settled = bets.filter(b => b.settled)
  const settledStake = settled.reduce((s, b) => s + b.amount, 0)
  const net = user.totalWon - settledStake
  const bank = user.bankReceived ?? STARTING_BALANCE
  const refills = user.refills ?? 0

  const stats: { label: string; value: string; note?: string; tone?: string }[] = [
    { label: 'From the bank', value: formatShort(bank), note: refills ? `${formatShort(STARTING_BALANCE)} start + ${refills} ${refills === 1 ? 'shot' : 'shots'}` : 'Starting money' },
    { label: 'Spent on bets', value: formatShort(user.totalWagered), note: `${user.betsPlaced} ${user.betsPlaced === 1 ? 'bet' : 'bets'}` },
    { label: 'Won back', value: formatShort(user.totalWon), note: `${user.betsWon} of ${settled.length} settled won`, tone: 'text-sage-deep' },
    { label: 'Net from betting', value: (net > 0 ? '+' : '') + formatShort(net), note: 'On settled bets', tone: net > 0 ? 'text-sage-deep' : net < 0 ? 'text-lotus-deep' : 'text-ink' },
    { label: 'In play', value: formatShort(inPlay), note: 'Waiting to settle' },
    { label: 'Shots taken', value: String(refills), note: refills ? `${formatShort(refills * REFILL_AMOUNT)} from the bank` : 'None yet', tone: 'text-lotus-deep' },
  ]

  return (
    <div className="space-y-5">
      {onBack && (
        <button onClick={onBack} className="text-[15px] text-muted hover:text-ink min-h-11">← Leaderboard</button>
      )}

      <div className="text-center">
        <p className="font-display italic font-semibold text-[32px] leading-none text-ink tracking-tight break-words">{user.username || user.name}</p>
        {user.username && <p className="text-[16px] text-muted mt-1.5">{user.name}</p>}
        {isMe && onEditUsername && (
          <button onClick={onEditUsername} className="text-[14px] text-sage-deep underline underline-offset-4 min-h-9">
            Change username
          </button>
        )}
        <p className="text-[14px] text-muted mt-2">Balance</p>
        <p className="text-[40px] font-semibold text-marigold-deep leading-none tabular-nums">{formatShort(user.balance)}</p>
      </div>

      {isMe && user.balance < MIN_BET && (
        <button onClick={onOpenBank} className="w-full min-h-12 rounded-2xl bg-lotus-deep hover:bg-[#8f2a41] text-card text-[17px] font-medium">
          Out of rupees? Take a shot for {formatShort(REFILL_AMOUNT)}
        </button>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {stats.map(s => (
          <div key={s.label} className="card p-3.5">
            <div className="text-[13px] text-muted">{s.label}</div>
            <div className={`text-[22px] font-semibold leading-tight tabular-nums ${s.tone || 'text-ink'}`}>{s.value}</div>
            {s.note && <div className="text-[13px] text-muted mt-0.5">{s.note}</div>}
          </div>
        ))}
      </div>

      {shots.length > 0 && (
        <section>
          <div className="text-center mb-3"><span className="ribbon">Shot wall</span></div>
          <div className="grid grid-cols-3 gap-2">
            {shots.map(s => (
              <button key={s.id} onClick={() => setOpen(s)} className="relative aspect-square rounded-xl overflow-hidden border border-line bg-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/shots/${s.id}`} alt={`Shot ${timeAgo(s.takenAt)}`} loading="lazy" className="w-full h-full object-cover" />
                <span className="absolute bottom-1 left-1 text-[12px] bg-card/90 text-ink rounded-full px-2">{timeAgo(s.takenAt)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="text-center mb-3"><span className="ribbon">{isMe ? 'Your bets' : `${user.username || user.name}'s bets`}</span></div>
        <MyBets bets={bets} isMe={isMe} />
      </section>

      {isMe && onLogout && (
        <div className="text-center pt-2">
          <button onClick={onLogout} className="text-[15px] text-muted underline underline-offset-4 min-h-11">
            Not {user.name}? Switch player
          </button>
        </div>
      )}

      {open && (
        <button onClick={() => setOpen(null)} className="fixed inset-0 z-50 bg-ink/80 grid place-items-center p-6" aria-label="Close photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/shots/${open.id}`} alt="Shot" className="max-w-full max-h-full rounded-2xl" />
        </button>
      )}
    </div>
  )
}
