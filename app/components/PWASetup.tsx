'use client'

import { useEffect } from 'react'
import InstallPrompt from './InstallPrompt'

export default function PWASetup() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])
  return <InstallPrompt />
}
