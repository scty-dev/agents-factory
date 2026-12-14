'use client'

import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import clsx from 'clsx'

export function HoloPanel({
  children,
  className,
  title,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  title?: string
  delay?: number
}) {
  return (
    <motion.section
      className={clsx('holo-panel overflow-hidden', className)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.28, delay, ease: 'easeOut' }}
    >
      {title && (
        <header className="relative z-10 border-b border-cyan-400/10 px-4 pb-2 pt-3">
          <p className="holo-label">{title}</p>
        </header>
      )}
      <div className="relative z-10">{children}</div>
    </motion.section>
  )
}
