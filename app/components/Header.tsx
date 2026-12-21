'use client'

import { useEffect, useRef } from 'react'
import { formatShort } from '../lib/utils'
import type { User } from '../types'

export type Tab = 'markets' | 'schedule' | 'photos' | 'profile' | 'leaderboard' | 'admin'

const TAB_LABEL: Record<Tab, string> = { markets: 'Bets', schedule: 'Schedule', photos: 'Photos', profile: 'Profile', leaderboard: 'Leaderboard', admin: 'Admin' }

interface Props {
  user: User
  tab: Tab
  onTabChange: (t: Tab) => void
  onCreateMarket: () => void
}

export default function Header({ user, tab, onTabChange, onCreateMarket }: Props) {
  const navRef = useRef<HTMLElement>(null)
  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab])
  return (
    <header className="bg-paper/95 backdrop-blur sticky top-0 z-10">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between gap-3 pt-3 pb-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="crest-sm.webp" alt="" className="w-11 h-auto shrink-0" />
            <div className="min-w-0">
              <div className="font-display italic font-semibold text-[25px] leading-none text-ink whitespace-nowrap tracking-tight">Wedding Bets</div>
              <div className="text-[13px] text-muted mt-1 whitespace-nowrap">R &amp; G · Jan 2027</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button onClick={() => onTabChange('profile')} className="text-right min-h-11" aria-label="Your profile">
              <p className="text-[13px] text-muted leading-none max-w-[7rem] truncate">{user.name.split(' ')[0]}</p>
              <p className="text-[18px] font-semibold text-marigold-deep leading-tight tabular-nums">
                {formatShort(user.balance)}
              </p>
            </button>
            <button
              onClick={onCreateMarket}
              className="bg-sage-deep hover:bg-[#3f5824] text-card text-[15px] font-medium px-4 min-h-11 rounded-full transition-colors"
            >
              + New
            </button>
          </div>
        </div>

        <nav ref={navRef} className="flex gap-1 border-b border-line overflow-x-auto [scrollbar-width:none]">
          {(['markets', 'schedule', 'photos', 'profile', 'leaderboard', ...(user.isAdmin ? ['admin'] : [])] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => onTabChange(t)}
              aria-current={tab === t ? 'page' : undefined}
              className={`px-3 min-h-11 text-[16px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-px ${
                tab === t
                  ? 'text-ink border-lotus font-medium'
                  : 'text-muted border-transparent hover:text-ink'
              }`}
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </nav>
      </div>
      <div className="garland" aria-hidden="true" />
    </header>
  )
}
