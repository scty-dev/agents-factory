'use client'

import { useEffect, useRef } from 'react'

type Particle = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function AmbientCanvas({ active = true }: { active?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let running = true
    const reduced = prefersReducedMotion()
    const particles: Particle[] = []
    let radar = 0
    let mouse = { x: 0, y: 0 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = reduced ? 18 : 42
      particles.length = 0
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          z: 0.3 + Math.random() * 0.7,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
        })
      }
    }

    const onMove = (e: MouseEvent) => {
      mouse = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      }
    }

    const onVisibility = () => {
      running = document.visibilityState === 'visible'
      if (running) loop()
    }

    const draw = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      ctx.clearRect(0, 0, w, h)

      // subtle grid pulse
      const pulse = 0.04 + Math.sin(performance.now() / 2200) * 0.015
      ctx.strokeStyle = `rgba(34,211,238,${pulse})`
      ctx.lineWidth = 1
      const step = 56
      const ox = mouse.x * 8
      const oy = mouse.y * 6
      ctx.beginPath()
      for (let x = (ox % step) - step; x < w + step; x += step) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let y = (oy % step) - step; y < h + step; y += step) {
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
      }
      ctx.stroke()

      // radar arc
      if (!reduced) {
        radar += 0.012
        const cx = w * 0.5 + mouse.x * 12
        const cy = h * 0.42 + mouse.y * 10
        const grad = ctx.createConicGradient(radar, cx, cy)
        grad.addColorStop(0, 'rgba(34,211,238,0)')
        grad.addColorStop(0.15, 'rgba(34,211,238,0.12)')
        grad.addColorStop(0.3, 'rgba(34,211,238,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, cy, Math.min(w, h) * 0.28, 0, Math.PI * 2)
        ctx.fill()
      }

      // particles + links
      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx + mouse.x * 0.05 * p.z
          p.y += p.vy + mouse.y * 0.04 * p.z
          if (p.x < 0) p.x = w
          if (p.x > w) p.x = 0
          if (p.y < 0) p.y = h
          if (p.y > h) p.y = 0
        }
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 < 140 * 140) {
            const alpha = (1 - Math.sqrt(d2) / 140) * 0.18
            ctx.strokeStyle = `rgba(103,232,249,${alpha})`
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      for (const p of particles) {
        const r = 1 + p.z * 1.8
        ctx.fillStyle = `rgba(34,211,238,${0.25 + p.z * 0.45})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const loop = () => {
      if (!running) return
      draw()
      raf = requestAnimationFrame(loop)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', onMove)
    document.addEventListener('visibilitychange', onVisibility)
    loop()

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [active])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-0"
      aria-hidden
    />
  )
}
