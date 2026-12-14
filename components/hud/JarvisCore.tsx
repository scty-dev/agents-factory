'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Mesh } from 'three'
import { useJarvisStore } from '@/lib/store'
import { getSpeaker } from '@/lib/voice'

function CoreOrb() {
  const mesh = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  const intensityRef = useRef(0.6)

  useEffect(() => {
    return useJarvisStore.subscribe((s) => {
      const active = Object.values(s.agentStatus).filter(
        (st) => st === 'working' || st === 'thinking',
      ).length
      let base = 0.6
      if (s.phase === 'conversation') base = 1.1
      if (s.phase === 'building' || s.phase === 'verifying') base = 1.3 + active * 0.08
      if (s.phase === 'launching' || s.phase === 'done') base = 1.6
      intensityRef.current =
        base + (s.jarvisSpeaking ? s.voiceAmplitude * 1.4 : s.voiceAmplitude * 0.3)
    })
  }, [])

  useFrame((_, delta) => {
    const intensity = intensityRef.current
    if (mesh.current) {
      mesh.current.rotation.y += delta * (0.35 + intensity * 0.35)
      mesh.current.rotation.x += delta * 0.12
      mesh.current.scale.setScalar(1 + intensity * 0.06)
      const mat = mesh.current.material as { emissiveIntensity?: number }
      if (mat.emissiveIntensity != null) mat.emissiveIntensity = 0.7 + intensity * 0.6
    }
    if (ring.current) {
      ring.current.rotation.z -= delta * (0.25 + intensity * 0.35)
    }
  })

  return (
    <>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#0891b2"
          emissiveIntensity={1}
          metalness={0.65}
          roughness={0.25}
          wireframe
        />
      </mesh>
      <mesh ref={ring} scale={1.55}>
        <torusGeometry args={[1, 0.028, 12, 64]} />
        <meshStandardMaterial color="#a5f3fc" emissive="#22d3ee" emissiveIntensity={1.1} />
      </mesh>
      <pointLight color="#22d3ee" intensity={2.4} distance={8} />
    </>
  )
}

export function JarvisCore({
  size = 280,
  onActivate,
  bargeIn = false,
}: {
  size?: number
  onActivate?: () => void
  /** If true, clicking while Jarvis speaks interrupts TTS. */
  bargeIn?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (bargeIn && useJarvisStore.getState().jarvisSpeaking) {
          getSpeaker().stop()
        }
        onActivate?.()
      }}
      className="relative block shrink-0 rounded-full focus:outline-none"
      style={{ width: size, height: size }}
      aria-label="Activate Jarvis"
    >
      <div className="pointer-events-none absolute inset-[8%] core-ring core-breathe spin-slower" />
      <div
        className="pointer-events-none absolute inset-[16%] core-ring spin-slow"
        style={{ borderStyle: 'dashed', opacity: 0.7 }}
      />
      <div className="pointer-events-none absolute inset-[24%] core-ring" style={{ opacity: 0.4 }} />
      <div className="pointer-events-none absolute inset-[18%] rounded-full bg-cyan-400/20 blur-2xl" />
      <Canvas
        camera={{ position: [0, 0, 4.2], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={0.4} />
        <CoreOrb />
      </Canvas>
    </button>
  )
}
