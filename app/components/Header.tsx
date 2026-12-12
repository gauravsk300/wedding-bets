'use client'

import { formatChips } from '../lib/utils'
import type { User } from '../types'

type Tab = 'markets' | 'my-bets' | 'leaderboard'

interface Props {
  user: User
  tab: Tab
  onTabChange: (t: Tab) => void
  onCreateMarket: () => void
}

export default function Header({ user, tab, onTabChange, onCreateMarket }: Props) {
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
            <div className="text-right">
              <p className="text-[13px] text-muted leading-none">{user.name}</p>
              <p className="text-base font-semibold text-marigold-deep leading-tight">
                {formatChips(user.balance)} chips
              </p>
            </div>
            <button
              onClick={onCreateMarket}
              className="bg-sage-deep hover:bg-[#3f5824] text-card text-[15px] font-medium px-4 min-h-11 rounded-full transition-colors"
            >
              + New
            </button>
          </div>
        </div>

        <nav className="flex gap-1 border-b border-line">
          {(['markets', 'my-bets', 'leaderboard'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => onTabChange(t)}
              className={`px-3 min-h-11 text-[16px] transition-colors border-b-2 -mb-px ${
                tab === t
                  ? 'text-ink border-lotus font-medium'
                  : 'text-muted border-transparent hover:text-ink'
              }`}
            >
              {t === 'markets' ? 'Markets' : t === 'my-bets' ? 'My Bets' : 'Leaderboard'}
            </button>
          ))}
        </nav>
      </div>
      <div className="garland" aria-hidden="true" />
    </header>
  )
}
