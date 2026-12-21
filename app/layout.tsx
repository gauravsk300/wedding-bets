import type { Metadata, Viewport } from 'next'
import PWASetup from './components/PWASetup'
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-500.css'
import '@fontsource/eb-garamond/latin-600.css'
import '@fontsource/eb-garamond/latin-400-italic.css'
import '@fontsource/fraunces/latin-600-italic.css'
import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#fbf8f1',
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: 'Wedding Bets',
  description: "Roshni & Gaurav's wedding: bets, schedule and photos",
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'R & G',
  },
  icons: {
    apple: '/apple-touch-icon.png',
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  formatDetection: { telephone: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased">
        <PWASetup />
        {children}
      </body>
    </html>
  )
}
