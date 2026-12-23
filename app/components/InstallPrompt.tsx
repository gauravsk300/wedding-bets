'use client'

import { useEffect, useState } from 'react'

// Helps guests put the app on their home screen:
// - Android Chrome: a real Install button (one tap + confirm)
// - iPhone Safari: points at Share → Add to Home Screen (Apple allows no button)
// - In-app browsers (Instagram, Facebook…): tells them to open in their browser first
type Mode = 'android' | 'android-manual' | 'ios' | 'ipad' | 'in-app' | null

interface BIPEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const KEY = 'wb-install-dismissed'
const SNOOZE_DAYS = 3

function detect(): Mode {
  const ua = navigator.userAgent
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (standalone) return null
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const android = /Android/.test(ua)
  if (!ios && !android) return null // laptops: no banner
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|LinkedInApp|GSA\/|WhatsApp/i.test(ua)) return 'in-app'
  const ipad = /iPad/.test(ua) || /Macintosh/.test(ua)
  return ios ? (ipad ? 'ipad' : 'ios') : 'android-manual' // upgraded to 'android' if Chrome offers an install prompt
}

export default function InstallPrompt() {
  const [mode, setMode] = useState<Mode>(null)
  const [deferred, setDeferred] = useState<BIPEvent | null>(null)
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    try {
      const t = Number(localStorage.getItem(KEY) || 0)
      if (Date.now() - t < SNOOZE_DAYS * 864e5) return
    } catch {}
    const m = detect()
    if (!m) return
    setMode(m)
    // give the page a moment so the banner doesn't flash in on load
    const show = setTimeout(() => setHidden(false), 1200)

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BIPEvent)
      setMode('android')
    }
    const onInstalled = () => setMode(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      clearTimeout(show)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function dismiss() {
    try { localStorage.setItem(KEY, String(Date.now())) } catch {}
    setMode(null)
  }

  async function install() {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    setDeferred(null)
    if (outcome === 'accepted') setMode(null)
  }

  if (!mode || hidden) return null

  const ShareIcon = (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="inline-block align-[-4px] mx-0.5">
      <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="#2f6fd6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16" fill="none" stroke="#2f6fd6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )

  return (
    <div
      role="dialog"
      aria-label="Add Wedding Bets to your home screen"
      className="fixed inset-x-0 bottom-0 z-40 px-3"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
    >
      <div className="max-w-md mx-auto bg-card border border-line rounded-3xl shadow-xl p-4">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apple-touch-icon.png" alt="" className="w-14 h-14 rounded-2xl border border-line shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[18px] font-semibold text-ink leading-tight">Get the Wedding Bets app</p>
            {mode === 'android' && <p className="text-[15px] text-muted mt-0.5">Adds the crest to your home screen. No app store needed.</p>}
            {mode === 'android-manual' && (
              <p className="text-[15px] text-ink/85 mt-0.5">Tap <strong>⋮</strong> in your browser, then <strong>Add to Home screen</strong>.</p>
            )}
            {(mode === 'ios' || mode === 'ipad') && (
              <p className="text-[15px] text-ink/85 mt-0.5">
                Tap {ShareIcon} <strong>Share</strong> {mode === 'ios' ? 'below' : 'at the top'}, then <strong>Add to Home Screen</strong>.
              </p>
            )}
            {mode === 'in-app' && (
              <p className="text-[15px] text-ink/85 mt-0.5">
                Open this page in <strong>Safari</strong> (iPhone) or <strong>Chrome</strong> (Android) first: tap <strong>•••</strong> and choose <strong>Open in browser</strong>.
              </p>
            )}
          </div>
          <button onClick={dismiss} aria-label="Not now" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-2 -mt-2">×</button>
        </div>
        {mode === 'android' && (
          <button
            onClick={install}
            className="mt-3 w-full min-h-12 rounded-2xl bg-sage-deep hover:bg-[#3f5824] text-card text-[17px] font-medium"
          >
            Install
          </button>
        )}
        {mode === 'ios' && (
          <div className="flex justify-center mt-2" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" className="animate-bounce"><path d="M12 4v15m-6-6 6 6 6-6" fill="none" stroke="#4f6b2f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        )}
      </div>
    </div>
  )
}
