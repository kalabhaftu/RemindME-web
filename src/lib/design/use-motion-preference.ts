'use client'

import { useSyncExternalStore } from 'react'
import { MOTION_SPRINGS, type MotionScheme } from './motion'

export type MotionPreference = {
  reduced: boolean
  scheme: MotionScheme
}

const subscribers = new Set<() => void>()
let motionObserver: MutationObserver | undefined
let reducedMotionQuery: MediaQueryList | undefined

function getMotionSnapshot() {
  const mode = document.documentElement.dataset.motion ?? 'system'
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const scheme = mode === 'standard' ? 'standard' : 'expressive'
  const reduced = mode === 'reduced' || prefersReducedMotion
  return `${scheme}|${reduced ? 'reduced' : 'animated'}`
}

function getServerMotionSnapshot() {
  return 'expressive|animated'
}

function subscribeToMotion(listener: () => void) {
  subscribers.add(listener)

  if (!motionObserver) {
    motionObserver = new MutationObserver(() => subscribers.forEach((notify) => notify()))
    motionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionQuery.addEventListener('change', notifyMotionSubscribers)
  }

  return () => {
    subscribers.delete(listener)
    if (subscribers.size === 0) {
      motionObserver?.disconnect()
      motionObserver = undefined
      reducedMotionQuery?.removeEventListener('change', notifyMotionSubscribers)
      reducedMotionQuery = undefined
    }
  }
}

function notifyMotionSubscribers() {
  subscribers.forEach((notify) => notify())
}

export function useMotionPreference(): MotionPreference {
  const snapshot = useSyncExternalStore(subscribeToMotion, getMotionSnapshot, getServerMotionSnapshot)
  const [scheme, motion] = snapshot.split('|')
  return {
    scheme: scheme === 'standard' ? 'standard' : 'expressive',
    reduced: motion === 'reduced',
  }
}

export function getDefaultSpatialSpring(scheme: MotionScheme) {
  return MOTION_SPRINGS[scheme].default.spatial
}
