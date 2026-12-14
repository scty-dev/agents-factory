import type { Metadata } from 'next'
import { Orbitron, Share_Tech_Mono } from 'next/font/google'
import './globals.css'

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  weight: ['400', '500', '600', '700'],
})

const shareTech = Share_Tech_Mono({
  subsets: ['latin'],
  variable: '--font-share-tech',
  weight: '400',
})

export const metadata: Metadata = {
  title: 'Jarvis',
  description: 'Voice-commanded agent construction HUD',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${orbitron.variable} ${shareTech.variable}`}>
      <body>{children}</body>
    </html>
  )
}
