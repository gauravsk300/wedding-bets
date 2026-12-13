'use client'

import { useEffect, useRef, useState } from 'react'
import { formatShort, REFILL_AMOUNT } from '../lib/utils'
import type { User } from '../types'

interface Props {
  user: User
  onClose: () => void
  onRefilled: (user: User) => void
}

// Live camera only: guests can't pick an old photo from their camera roll.
export default function ShotCamera({ user, onClose, onRefilled }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState('')
  const [camError, setCamError] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (photo) return
    let cancelled = false
    async function start() {
      setCamError('')
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
      } catch {
        setCamError('Camera unavailable. Allow camera access for this site in your browser settings, then try again.')
      }
    }
    start()
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
  }, [facing, photo])

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function snap() {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * scale)
    c.height = Math.round(v.videoHeight * scale)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    c.toBlob(b => {
      if (!b) return
      setPhoto(b)
      setPreview(URL.createObjectURL(b))
    }, 'image/jpeg', 0.85)
  }

  async function send() {
    if (!photo) return
    setSending(true)
    setError('')
    try {
      const form = new FormData()
      form.append('userId', user.id)
      form.append('photo', photo, 'shot.jpg')
      const res = await fetch('/api/refill', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'The bank said no')
      onRefilled(data.user)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/50 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 px-4 pb-4 sm:pb-0">
      <div className="bg-card border border-line rounded-3xl w-full max-w-sm overflow-hidden shadow-xl">
        <div className="px-5 pt-4 pb-3 border-b border-line flex items-center justify-between">
          <h2 className="font-display italic font-semibold text-[26px] leading-none text-ink tracking-tight">The bank</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink text-2xl leading-none min-w-11 min-h-11 -mr-3">×</button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <p className="text-ink text-[16px] leading-snug">
            Take a shot, snap a photo of it, and the bank pays you <strong className="text-sage-deep">{formatShort(REFILL_AMOUNT)}</strong>.
          </p>

          <div className="relative aspect-square rounded-2xl overflow-hidden bg-ink">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Your shot" className="w-full h-full object-cover" />
            ) : camError ? (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-card/90 text-[15px]">{camError}</div>
            ) : (
              <video ref={videoRef} playsInline muted autoPlay className="w-full h-full object-cover" />
            )}
            {!preview && !camError && (
              <button
                onClick={() => setFacing(f => (f === 'environment' ? 'user' : 'environment'))}
                className="absolute top-3 right-3 bg-card/90 text-ink text-[14px] rounded-full px-3 min-h-9"
              >
                Flip
              </button>
            )}
          </div>

          {error && <p className="text-lotus-deep text-[15px]">{error}</p>}

          {preview ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => { setPhoto(null); setPreview('') }}
                disabled={sending}
                className="min-h-12 rounded-2xl border border-line bg-paper text-ink text-[16px]"
              >
                Retake
              </button>
              <button
                onClick={send}
                disabled={sending}
                className="min-h-12 rounded-2xl bg-sage-deep hover:bg-[#3f5824] text-card text-[16px] font-medium disabled:bg-line disabled:text-muted"
              >
                {sending ? 'Sending…' : `Get ${formatShort(REFILL_AMOUNT)}`}
              </button>
            </div>
          ) : (
            <button
              onClick={snap}
              disabled={!!camError}
              className="w-full min-h-12 rounded-2xl bg-lotus-deep hover:bg-[#8f2a41] text-card text-[17px] font-medium disabled:bg-line disabled:text-muted"
            >
              Snap photo
            </button>
          )}
          <p className="text-[13px] text-muted italic text-center">Fresh photos only. Every shot shows on your profile.</p>
        </div>
      </div>
    </div>
  )
}
