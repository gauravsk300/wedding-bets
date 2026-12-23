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
import Admin from './components/Admin'
import Schedule from './components/Schedule'
import UsernameSetup from './components/UsernameSetup'
import UnderConstruction from './components/UnderConstruction'
import type { Market, User, BetSide } from './types'


export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [markets, setMarkets] = useState<Market[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [tab, setTab] = useState<Tab>('markets')
  const [showCreate, setShowCreate] = useState(false)
  const [betTarget, setBetTarget] = useState<{ market: Market; side: BetSide } | null>(null)
  const [resolveTarget, setResolveTarget] = useState<Market | null>(null)
  const [editTarget, setEditTarget] = useState<Market | null>(null)
  const [maintenance, setMaintenance] = useState(false)
  const [ownerLogin, setOwnerLogin] = useState(false)

  // "Under construction" switch, checked on load and with each refresh
  const checkConfig = useCallback(() => {
    fetch('/api/config').then(r => (r.ok ? r.json() : null)).then(c => { if (c) setMaintenance(!!c.maintenance) }).catch(() => {})
  }, [])
  useEffect(() => {
    checkConfig()
    const t = setInterval(checkConfig, 15000)
    return () => clearInterval(t)
  }, [checkConfig])
  const [loading, setLoading] = useState(true)
  const [showBank, setShowBank] = useState(false)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [editingUsername, setEditingUsername] = useState(false)

  // The server keeps each phone logged in with a cookie; ask it who we are
  useEffect(() => {
    try { localStorage.removeItem('wedding-bets-user') } catch {} // old, pre-PIN sessions
    fetch('/api/me')
      .then(r => (r.ok ? r.json() : null))
      .then(u => { if (u) setUser(u) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function logout() {
    await fetch('/api/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
    setTab('markets')
    setViewingId(null)
  }

  const fetchData = useCallback(async (currentUser: User | null) => {
    if (!currentUser) return
    try {
      const [meRes, marketsRes, usersRes] = await Promise.all([
        fetch('/api/me'),
        fetch('/api/markets'),
        fetch('/api/users'),
      ])
      if (meRes.status === 401) {
        setUser(null) // logged out elsewhere, e.g. an admin reset their PIN
        return
      }
      if (meRes.ok) {
        const fresh: User = await meRes.json()
        setUser(prev => (prev && JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh))
      }
      if (marketsRes.ok) setMarkets(await marketsRes.json())
      if (usersRes.ok) setUsers(await usersRes.json())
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
  }

  function handleBetPlaced(updatedUser: User) {
    setUser(updatedUser)
    setBetTarget(null)
    setRefreshKey(k => k + 1)
    fetchData(updatedUser)
  }

  function handleRefilled(updatedUser: User) {
    setUser(updatedUser)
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

  if (maintenance && !user?.isOwner) {
    if (!user && ownerLogin) return <UserSetup onJoin={handleJoin} />
    return (
      <UnderConstruction
        signedInAs={user ? user.username || user.name : undefined}
        onOwnerLogin={() => setOwnerLogin(true)}
        onLogout={logout}
      />
    )
  }

  if (!user) return <UserSetup onJoin={handleJoin} />

  // Everyone picks a username before playing (new players right after their PIN;
  // existing players the next time they open the app, or after an admin resets it)
  if (!user.username || editingUsername) {
    return (
      <UsernameSetup
        user={user}
        onDone={u => { setUser(u); setEditingUsername(false); fetchData(u) }}
        onCancel={user.username ? () => setEditingUsername(false) : undefined}
      />
    )
  }

  const openMarkets = markets.filter(m => m.status === 'open')
  const resolvedMarkets = markets.filter(m => m.status === 'resolved')

  return (
    <div className="min-h-screen bg-paper">
      <Header user={user} tab={tab} onTabChange={changeTab} onCreateMarket={() => setShowCreate(true)} />

      {maintenance && user.isOwner && (
        <button
          onClick={() => setTab('admin')}
          className="block w-full bg-marigold-soft text-marigold-deep text-[14px] text-center px-4 py-2"
        >
          Under construction: only you and {user.name.startsWith('Gaurav') ? 'Roshni' : 'Gaurav'} can see the app. Switch off in Admin.
        </button>
      )}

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
                        isAdmin={!!user.isAdmin}
                        onEdit={setEditTarget}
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
                        isAdmin={!!user.isAdmin}
                        onEdit={setEditTarget}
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
          <Profile user={user} isMe refreshKey={refreshKey} onOpenBank={() => setShowBank(true)} onLogout={logout} onEditUsername={() => setEditingUsername(true)} />
        )}

        {tab === 'schedule' && <Schedule />}

        {tab === 'photos' && <Photos />}

        {tab === 'admin' && user.isAdmin && (
          <Admin me={user} users={users} onChanged={() => fetchData(user)} maintenance={maintenance} onMaintenance={setMaintenance} />
        )}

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
          onDeleted={id => {
            setMarkets(prev => prev.filter(m => m.id !== id))
            setResolveTarget(null)
            setRefreshKey(k => k + 1)
            fetchData(user)
          }}
          onEdit={m => { setResolveTarget(null); setEditTarget(m) }}
        />
      )}

      {editTarget && (
        <CreateMarketModal
          userName={user.name}
          editing={editTarget}
          onClose={() => setEditTarget(null)}
          onCreated={updated => {
            setMarkets(prev => prev.map(m => (m.id === updated.id ? updated : m)))
            setEditTarget(null)
            setRefreshKey(k => k + 1)
            fetchData(user)
          }}
        />
      )}
    </div>
  )
}
