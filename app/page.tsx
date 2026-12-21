'use client'

import { useState, useEffect, useCallback } from 'react'
import Header, { type Tab } from './components/Header'
import MarketCard from './components/MarketCard'
import CreateMarketModal from './components/CreateMarketModal'
import BetModal from './components/BetModal'
import ResolveModal from './components/ResolveModal'
import Leaderboard from './components/Leaderboard'
import Profile from './components/Profile'
import ShotCamera from './components/ShotCamera'
import BankCard from './components/BankCard'
import { MIN_BET } from './lib/utils'
import UserSetup from './components/UserSetup'
import Photos from './components/Photos'
import type { Market, User, BetSide } from './types'


export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [markets, setMarkets] = useState<Market[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [tab, setTab] = useState<Tab>('markets')
  const [showCreate, setShowCreate] = useState(false)
  const [betTarget, setBetTarget] = useState<{ market: Market; side: BetSide } | null>(null)
  const [resolveTarget, setResolveTarget] = useState<Market | null>(null)
  const [loading, setLoading] = useState(true)
  const [showBank, setShowBank] = useState(false)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // Restore the session saved on this phone, and check it against the server:
  // if the account isn't found by id, log back in by name so balances and bets stay with the person.
  useEffect(() => {
    let saved: User | null = null
    try {
      const raw = localStorage.getItem('wedding-bets-user')
      if (raw) saved = JSON.parse(raw)
    } catch {
      localStorage.removeItem('wedding-bets-user')
    }
    if (!saved?.id || !saved.name) {
      setLoading(false)
      return
    }
    const s = saved
    ;(async () => {
      try {
        const res = await fetch('/api/users')
        const all: User[] = res.ok ? await res.json() : []
        let fresh = all.find(u => u.id === s.id)
        if (!fresh) {
          const r = await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: s.name }),
          })
          if (r.ok) fresh = await r.json()
        }
        if (fresh) {
          setUser(fresh)
          localStorage.setItem('wedding-bets-user', JSON.stringify(fresh))
        } else {
          setUser(s)
        }
      } catch {
        setUser(s) // offline: show what we had
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  function logout() {
    localStorage.removeItem('wedding-bets-user')
    setUser(null)
    setTab('markets')
    setViewingId(null)
  }

  const fetchData = useCallback(async (currentUser: User | null) => {
    if (!currentUser) return
    try {
      const [marketsRes, usersRes] = await Promise.all([
        fetch('/api/markets'),
        fetch('/api/users'),
      ])
      if (marketsRes.ok) setMarkets(await marketsRes.json())
      if (usersRes.ok) {
        const allUsers: User[] = await usersRes.json()
        setUsers(allUsers)
        // Keep local user balance in sync
        const fresh = allUsers.find(u => u.id === currentUser.id)
        if (fresh) {
          setUser(prev => (prev && JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh))
          localStorage.setItem('wedding-bets-user', JSON.stringify(fresh))
        }
      }
    } catch {
      // silently ignore network errors during polling
    }
  }, [])

  // Initial fetch + poll every 5s
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    const u = { id: userId } as User
    fetchData(u)
    const interval = setInterval(() => fetchData(u), 5000)
    return () => clearInterval(interval)
  }, [userId, fetchData])

  function handleJoin(newUser: User) {
    setUser(newUser)
    localStorage.setItem('wedding-bets-user', JSON.stringify(newUser))
  }

  function handleBetPlaced(updatedUser: User) {
    setUser(updatedUser)
    localStorage.setItem('wedding-bets-user', JSON.stringify(updatedUser))
    setBetTarget(null)
    setRefreshKey(k => k + 1)
    fetchData(updatedUser)
  }

  function handleRefilled(updatedUser: User) {
    setUser(updatedUser)
    localStorage.setItem('wedding-bets-user', JSON.stringify(updatedUser))
    setShowBank(false)
    setBetTarget(null)
    setRefreshKey(k => k + 1)
    fetchData(updatedUser)
  }

  function changeTab(t: Tab) {
    setTab(t)
    setViewingId(null)
    window.scrollTo(0, 0)
  }

  function handleMarketCreated(market: Market) {
    setMarkets(prev => [market, ...prev])
    setShowCreate(false)
  }

  function handleMarketResolved(market: Market) {
    setMarkets(prev => prev.map(m => m.id === market.id ? market : m))
    setResolveTarget(null)
    setRefreshKey(k => k + 1)
    fetchData(user)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-muted italic">Loading…</div>
      </div>
    )
  }

  if (!user) return <UserSetup onJoin={handleJoin} />

  const openMarkets = markets.filter(m => m.status === 'open')
  const resolvedMarkets = markets.filter(m => m.status === 'resolved')

  return (
    <div className="min-h-screen bg-paper">
      <Header user={user} tab={tab} onTabChange={changeTab} onCreateMarket={() => setShowCreate(true)} />

      <main className="max-w-2xl mx-auto px-4 py-4 pb-16">
        {tab === 'markets' && (
          <div className="space-y-3">
            {user.balance < MIN_BET && <BankCard onOpen={() => setShowBank(true)} />}
            {markets.length === 0 ? (
              <div className="text-center py-16 text-muted">
                <p className="mb-4 italic">No bets on the board yet.</p>
                <button
                  onClick={() => setShowCreate(true)}
                  className="bg-sage-deep hover:bg-[#3f5824] text-card px-5 min-h-11 rounded-full font-medium transition-colors"
                >
                  Create the first one
                </button>
              </div>
            ) : (
              <>
                {openMarkets.length > 0 && (
                  <div className="space-y-3">
                    {openMarkets.map(m => (
                      <MarketCard
                        key={m.id}
                        market={m}
                        onBet={(market, side) => setBetTarget({ market, side })}
                        onResolve={setResolveTarget}
                        currentUserId={user.id}
                      />
                    ))}
                  </div>
                )}
                {resolvedMarkets.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-center pt-4 pb-1"><span className="ribbon">Settled</span></div>
                    {resolvedMarkets.map(m => (
                      <MarketCard
                        key={m.id}
                        market={m}
                        onBet={(market, side) => setBetTarget({ market, side })}
                        onResolve={setResolveTarget}
                        currentUserId={user.id}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <Profile user={user} isMe refreshKey={refreshKey} onOpenBank={() => setShowBank(true)} onLogout={logout} />
        )}

        {tab === 'photos' && <Photos />}

        {tab === 'leaderboard' && !viewingId && (
          <Leaderboard
            users={users}
            currentUserId={user.id}
            onOpenProfile={id => { setViewingId(id); window.scrollTo(0, 0) }}
          />
        )}

        {tab === 'leaderboard' && viewingId && (() => {
          const viewed = viewingId === user.id ? user : users.find(u => u.id === viewingId)
          return viewed ? (
            <Profile
              user={viewed}
              isMe={viewed.id === user.id}
              refreshKey={refreshKey}
              onOpenBank={() => setShowBank(true)}
              onBack={() => setViewingId(null)}
            />
          ) : null
        })()}
      </main>

      {showCreate && (
        <CreateMarketModal
          userName={user.name}
          onClose={() => setShowCreate(false)}
          onCreated={handleMarketCreated}
        />
      )}

      {betTarget && (
        <BetModal
          market={betTarget.market}
          side={betTarget.side}
          user={user}
          onClose={() => setBetTarget(null)}
          onBetPlaced={handleBetPlaced}
          onOpenBank={() => setShowBank(true)}
        />
      )}

      {showBank && (
        <ShotCamera user={user} onClose={() => setShowBank(false)} onRefilled={handleRefilled} />
      )}

      {resolveTarget && (
        <ResolveModal
          market={resolveTarget}
          resolverName={user.name}
          onClose={() => setResolveTarget(null)}
          onResolved={handleMarketResolved}
        />
      )}
    </div>
  )
}
