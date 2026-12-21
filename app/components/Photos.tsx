'use client'

import { useEffect, useState } from 'react'

export default function Photos() {
  const [albumUrl, setAlbumUrl] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/config')
      .then(r => (r.ok ? r.json() : {}) as Promise<{ albumUrl?: string }>)
      .then(c => setAlbumUrl(c.albumUrl || ''))
      .catch(() => setAlbumUrl(''))
  }, [])

  return (
    <div className="space-y-5">
      <div className="text-center pt-2">
        <p className="font-display italic font-semibold text-[32px] leading-none text-ink tracking-tight">Share your photos</p>
        <p className="text-muted text-[17px] mt-3">
          Everyone&apos;s photos from the weekend go in one shared album, so the couple gets every angle.
        </p>
      </div>

      {albumUrl === null ? (
        <p className="text-center text-muted italic">Loading…</p>
      ) : albumUrl ? (
        <>
          <a
            href={albumUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-full min-h-14 rounded-2xl bg-lotus-deep hover:bg-[#8f2a41] text-card text-[18px] font-medium"
          >
            Open the shared album
          </a>
          <div className="card p-4">
            <p className="text-[17px] font-semibold text-ink mb-2">How to add yours</p>
            <ol className="list-decimal pl-5 space-y-1.5 text-[16px] text-ink/90">
              <li>Tap <strong>Open the shared album</strong>.</li>
              <li>Tap <strong>Join</strong> if it asks, so you can add photos.</li>
              <li>Tap the <strong>add photos</strong> button and pick your photos and videos.</li>
            </ol>
            <p className="text-[14px] text-muted italic mt-3">Anyone with the link can see the album, so keep it within the wedding.</p>
          </div>
        </>
      ) : (
        <div className="card p-5 text-center">
          <p className="text-ink text-[17px]">The shared album is coming soon.</p>
          <p className="text-muted text-[15px] mt-1">Check back here once the couple has set it up.</p>
        </div>
      )}
    </div>
  )
}
