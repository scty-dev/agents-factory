'use client'

import { useEffect, useRef, useState } from 'react'

/** Reveal text progressively; grows with streaming `text` updates. */
export function TypewriterText({
  text,
  cps = 40,
  className,
}: {
  text: string
  /** Characters per second */
  cps?: number
  className?: string
}) {
  const [n, setN] = useState(0)
  const prevText = useRef('')

  useEffect(() => {
    if (!text.startsWith(prevText.current) || text.length < prevText.current.length) {
      // Replaced message — restart
      setN(0)
    }
    prevText.current = text
  }, [text])

  useEffect(() => {
    if (n >= text.length) return
    const ms = Math.max(10, Math.round(1000 / cps))
    const id = window.setTimeout(() => setN((v) => Math.min(text.length, v + 1)), ms)
    return () => window.clearTimeout(id)
  }, [n, text, cps])

  // Catch up if text streams faster than typewriter (jump toward live length)
  useEffect(() => {
    if (text.length > n + 24) {
      setN((v) => Math.min(text.length, v + 8))
    }
  }, [text, n])

  return <span className={className}>{text.slice(0, n)}</span>
}
