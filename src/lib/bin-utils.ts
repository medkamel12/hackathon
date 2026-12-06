import type { Bin, BinStatus, BinView } from '@/types/bins'

export function effectiveFill(bin: Bin, now = Date.now()): number {
  const hours = Math.max(0, now - bin.updatedAt) / 3_600_000
  const level = bin.fill + hours * bin.fillRatePerHour
  return Math.round(Math.min(100, Math.max(0, level)))
}

export function statusOf(level: number): BinStatus {
  if (level >= 75) return 'full'
  if (level >= 35) return 'half'
  return 'empty'
}

export function toView(bin: Bin, now = Date.now()): BinView {
  const level = effectiveFill(bin, now)
  return { ...bin, level, status: statusOf(level) }
}

export const STATUS_COLORS: Record<BinStatus, string> = {
  empty: '#16a34a',
  half: '#f59e0b',
  full: '#dc2626',
}

export const STATUS_LABELS: Record<BinStatus, string> = {
  empty: 'Empty',
  half: 'Half full',
  full: 'Full',
}

export interface LatLng {
  lat: number
  lng: number
}

export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Greedy nearest-neighbour route through every bin at or above `threshold`.
 * Straight-line distances: good enough to decide the order of stops.
 */
export function planRoute(bins: BinView[], start: LatLng | null, threshold: number) {
  const todo = bins.filter((b) => b.level >= threshold)
  const stops: BinView[] = []
  let current: LatLng | null = start ?? (todo[0] ? { lat: todo[0].lat, lng: todo[0].lng } : null)
  let km = 0

  while (todo.length && current) {
    let best = 0
    let bestDist = Infinity
    todo.forEach((b, i) => {
      const d = distanceKm(current as LatLng, b)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    })
    const [next] = todo.splice(best, 1)
    km += bestDist
    stops.push(next)
    current = { lat: next.lat, lng: next.lng }
  }
  return { stops, km }
}

export function timeAgo(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

export function googleMapsDirections(stops: LatLng[], origin?: LatLng | null): string {
  if (!stops.length) return ''
  const fmt = (p: LatLng) => `${p.lat},${p.lng}`
  const dest = stops[stops.length - 1]
  const via = stops.slice(0, -1).slice(0, 8) // Google allows ~9 waypoints
  const params = new URLSearchParams({ api: '1', destination: fmt(dest), travelmode: 'driving' })
  if (origin) params.set('origin', fmt(origin))
  if (via.length) params.set('waypoints', via.map(fmt).join('|'))
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

export function googleMapsTo(p: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
}
