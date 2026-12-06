import { createHmac, timingSafeEqual } from 'crypto'
import type { Bin } from '@/types/bins'

/**
 * Bin storage.
 *  - With Upstash Redis connected (Vercel -> Storage), data is saved for real.
 *  - Without it, the app runs on demo bins kept in memory (resets when the server restarts).
 */
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
const KEY = 'smartbin:bins'

export const isPersistent = Boolean(REDIS_URL && REDIS_TOKEN)

async function redis(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(REDIS_URL as string, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Redis error ${res.status}`)
  const json = (await res.json()) as { result?: unknown; error?: string }
  if (json.error) throw new Error(json.error)
  return json.result
}

// Approximate demo locations in Tunis. Replace them from Admin -> Bins & QR.
function seedBins(now: number): Bin[] {
  const mk = (
    n: number,
    name: string,
    address: string,
    lat: number,
    lng: number,
    fill: number,
    rate: number
  ): Bin => ({
    id: `SB-${String(n).padStart(3, '0')}`,
    name,
    address,
    lat,
    lng,
    fill,
    updatedAt: now,
    fillRatePerHour: rate,
    hasSensor: false,
  })
  return [
    mk(1, 'Avenue Habib Bourguiba', 'City centre, Tunis', 36.7996, 10.1806, 82, 1.5),
    mk(2, 'Belvédère Park', 'Parc du Belvédère, Tunis', 36.8189, 10.1745, 45, 2),
    mk(3, 'Lac 1 Promenade', 'Berges du Lac, Tunis', 36.8337, 10.2345, 68, 2.5),
    mk(4, 'Bardo Museum', 'Le Bardo', 36.8092, 10.1346, 22, 1),
    mk(5, 'Medina – Zitouna', 'Médina de Tunis', 36.7983, 10.1707, 91, 1.2),
    mk(6, 'Ariana Centre', 'Ariana', 36.8625, 10.1956, 55, 1.8),
    mk(7, 'La Marsa Corniche', 'La Marsa', 36.8782, 10.3247, 12, 2.2),
    mk(8, 'Carthage Byrsa', 'Carthage', 36.8528, 10.3233, 38, 1.4),
  ]
}

const g = globalThis as unknown as { __smartbins?: Bin[] }

export async function getBins(): Promise<Bin[]> {
  if (isPersistent) {
    const raw = await redis(['GET', KEY])
    if (typeof raw === 'string') return JSON.parse(raw) as Bin[]
    const seeded = seedBins(Date.now())
    await redis(['SET', KEY, JSON.stringify(seeded)])
    return seeded
  }
  if (!g.__smartbins) g.__smartbins = seedBins(Date.now())
  return g.__smartbins
}

export async function saveBins(bins: Bin[]): Promise<void> {
  if (isPersistent) {
    await redis(['SET', KEY, JSON.stringify(bins)])
  } else {
    g.__smartbins = bins
  }
}

export async function updateBin(id: string, patch: (bin: Bin) => Bin): Promise<Bin | null> {
  const bins = await getBins()
  const i = bins.findIndex((b) => b.id === id)
  if (i === -1) return null
  bins[i] = patch(bins[i])
  await saveBins(bins)
  return bins[i]
}

export function newBinId(existing: Bin[]): string {
  const used = new Set(existing.map((b) => b.id))
  for (;;) {
    const id = `SB-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    if (!used.has(id)) return id
  }
}

function secret(): string {
  const s = process.env.SCAN_SECRET ?? process.env.CLERK_SECRET_KEY
  if (!s) throw new Error('Set SCAN_SECRET (or CLERK_SECRET_KEY) to sign QR codes')
  return s
}

/** The code printed in each bin's QR. Only the server can create it. */
export function binToken(binId: string): string {
  return createHmac('sha256', secret()).update(`bin:${binId}`).digest('hex').slice(0, 16)
}

export function verifyBinToken(binId: string, token: unknown): boolean {
  if (typeof token !== 'string') return false
  const expected = Buffer.from(binToken(binId))
  const given = Buffer.from(token)
  return expected.length === given.length && timingSafeEqual(expected, given)
}
