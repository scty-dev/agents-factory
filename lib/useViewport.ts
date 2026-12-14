'use client'

import { useEffect, useState } from 'react'

export function useViewport() {
  const [vp, setVp] = useState({ w: 1280, h: 800 })

  useEffect(() => {
    const update = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  return {
    ...vp,
    isSm: vp.w < 640,
    isMd: vp.w < 900,
    isLg: vp.w < 1100,
  }
}
