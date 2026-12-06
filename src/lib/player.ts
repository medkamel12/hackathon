import type { User as ClerkUser } from '@clerk/nextjs/server'

export interface Redemption {
  id: string
  rewardId: string
  name: string
  cost: number
  code: string
  at: number
  status: 'pending' | 'fulfilled'
}

export interface PlayerData {
  points: number
  totalScans: number
  /** binId -> timestamp of last scan (pruned) */
  lastScan: Record<string, number>
  day: string
  dayCount: number
  redemptions: Redemption[]
}

export function emptyPlayer(): PlayerData {
  return { points: 0, totalScans: 0, lastScan: {}, day: '', dayCount: 0, redemptions: [] }
}

/** Points and history live in each user's private Clerk metadata. */
export function readPlayer(user: ClerkUser): PlayerData {
  const raw = (user.privateMetadata?.smartbin ?? {}) as Partial<PlayerData>
  return { ...emptyPlayer(), ...raw }
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function voucherCode(): string {
  return `SB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
}
