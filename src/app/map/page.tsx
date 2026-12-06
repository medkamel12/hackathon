'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import Link from 'next/link'
import AppHeader from '@/components/AppHeader'
import type { BinView, BinStatus } from '@/types/bins'
import { UserRole } from '@/types/database'
import {
  STATUS_COLORS,
  STATUS_LABELS,
  distanceKm,
  googleMapsDirections,
  googleMapsTo,
  planRoute,
  timeAgo,
  type LatLng,
} from '@/lib/bin-utils'

const BinMap = dynamic(() => import('@/components/BinMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center text-gray-500">Loading map…</div>
  ),
})

type Filter = 'all' | BinStatus

export default function MapPage() {
  const { isLoaded, user } = useUser()
  const [bins, setBins] = useState<BinView[]>([])
  const [persistent, setPersistent] = useState(true)
  const [role, setRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [me, setMe] = useState<LatLng | null>(null)
  const [locError, setLocError] = useState<string | null>(null)
  const [threshold, setThreshold] = useState(60)
  const [routeOn, setRouteOn] = useState(false)
  const [focus, setFocus] = useState<(LatLng & { key: number }) | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const isWorker = role === UserRole.SANITATION_WORKER || role === UserRole.ADMIN

  const loadBins = useCallback(async () => {
    try {
      const res = await fetch('/api/bins', { cache: 'no-store' })
      if (!res.ok) throw new Error('Could not load bins')
      const data = await res.json()
      setBins(data.bins)
      setPersistent(data.persistent)
      setError(null)
    } catch {
      setError('Could not load the bins. Please refresh.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isLoaded || !user) return
    loadBins()
    const t = setInterval(loadBins, 30_000)
    fetch('/api/user/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => setRole(p?.role ?? null))
      .catch(() => setRole(null))
    return () => clearInterval(t)
  }, [isLoaded, user, loadBins])

  const locate = () => {
    setLocError(null)
    if (!navigator.geolocation) {
      setLocError('Location is not supported on this device.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setMe(p)
        setFocus({ ...p, key: Date.now() })
      },
      () => setLocError('Could not get your location. Allow location access and try again.'),
      { enableHighAccuracy: true, timeout: 10_000 }
    )
  }

  const sorted = useMemo(() => {
    const list = filter === 'all' ? bins : bins.filter((b) => b.status === filter)
    return [...list].sort((a, b) => b.level - a.level)
  }, [bins, filter])

  const plan = useMemo(() => (routeOn ? planRoute(bins, me, threshold) : null), [routeOn, bins, me, threshold])

  const counts = useMemo(
    () => ({
      full: bins.filter((b) => b.status === 'full').length,
      half: bins.filter((b) => b.status === 'half').length,
      empty: bins.filter((b) => b.status === 'empty').length,
    }),
    [bins]
  )

  const select = (b: BinView) => {
    setSelectedId(b.id)
    setFocus({ lat: b.lat, lng: b.lng, key: Date.now() })
  }

  const collect = async (id: string) => {
    setBusyId(id)
    try {
      const res = await fetch('/api/bins/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error()
      await loadBins()
    } catch {
      setError('Could not mark the bin as collected.')
    } finally {
      setBusyId(null)
    }
  }

  const nearest = (b: BinView) => (me ? `${distanceKm(me, b).toFixed(1)} km` : null)

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <AppHeader subtitle="Live bin map" />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Map */}
        <div className="relative h-[45vh] lg:h-auto lg:flex-1">
          <BinMap
            bins={bins}
            selectedId={selectedId}
            onSelect={setSelectedId}
            route={plan?.stops}
            origin={me}
            focus={focus}
          />
          <div className="absolute bottom-3 left-3 z-[400] bg-white/95 dark:bg-gray-800/95 rounded-lg shadow px-3 py-2 text-xs flex gap-3">
            {(['empty', 'half', 'full'] as BinStatus[]).map((s) => (
              <span key={s} className="flex items-center gap-1 text-gray-700 dark:text-gray-200">
                <span className="w-3 h-3 rounded-full" style={{ background: STATUS_COLORS[s] }} />
                {STATUS_LABELS[s]}
              </span>
            ))}
          </div>
        </div>

        {/* Side panel */}
        <aside className="lg:w-[400px] flex-1 lg:flex-none min-h-0 overflow-y-auto bg-white dark:bg-gray-800 border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-700">
          <div className="p-4 space-y-4">
            {!persistent && (
              <p className="text-xs rounded-lg bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200 px-3 py-2">
                Demo mode: showing sample bins. Connect Upstash Redis in Vercel to save real data.
              </p>
            )}
            {error && (
              <p className="text-sm rounded-lg bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200 px-3 py-2" role="alert">
                {error}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              {(['full', 'half', 'empty'] as BinStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilter(filter === s ? 'all' : s)}
                  className={`rounded-lg border p-2 transition-colors ${
                    filter === s
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30'
                      : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="text-xl font-bold" style={{ color: STATUS_COLORS[s] }}>
                    {counts[s]}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300">{STATUS_LABELS[s]}</div>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={locate}
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                📍 {me ? 'Update my location' : 'Find bins near me'}
              </button>
              {!isWorker && (
                <Link
                  href="/rewards"
                  className="flex-1 text-center rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  🎁 Rewards
                </Link>
              )}
            </div>
            {locError && <p className="text-xs text-red-600 dark:text-red-400">{locError}</p>}

            {/* Worker route planner */}
            {isWorker && (
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-900/20 p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 dark:text-white">Today&apos;s route</h3>
                  <button
                    onClick={() => setRouteOn((v) => !v)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                      routeOn
                        ? 'bg-white dark:bg-gray-700 text-indigo-700 dark:text-indigo-300 border border-indigo-300'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {routeOn ? 'Hide route' : 'Plan route'}
                  </button>
                </div>
                <label className="block text-xs text-gray-600 dark:text-gray-300">
                  Collect bins that are at least <b>{threshold}%</b> full
                  <input
                    type="range"
                    min={20}
                    max={95}
                    step={5}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </label>
                {routeOn && plan && (
                  <div className="space-y-2">
                    {!me && (
                      <p className="text-xs text-gray-600 dark:text-gray-300">
                        Tip: tap &quot;Find bins near me&quot; so the route starts from where you are.
                      </p>
                    )}
                    {plan.stops.length === 0 ? (
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        No bin is above {threshold}% right now. 🎉
                      </p>
                    ) : (
                      <>
                        <p className="text-sm text-gray-700 dark:text-gray-200">
                          {plan.stops.length} stop{plan.stops.length > 1 ? 's' : ''} · about{' '}
                          {plan.km.toFixed(1)} km (straight line)
                        </p>
                        <ol className="space-y-1">
                          {plan.stops.map((b, i) => (
                            <li key={b.id}>
                              <button
                                onClick={() => select(b)}
                                className="w-full text-left text-sm flex items-center gap-2 hover:underline text-gray-800 dark:text-gray-100"
                              >
                                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center">
                                  {i + 1}
                                </span>
                                {b.name} <span className="text-gray-500">({b.level}%)</span>
                              </button>
                            </li>
                          ))}
                        </ol>
                        <a
                          href={googleMapsDirections(plan.stops, me)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-center rounded-lg bg-indigo-600 text-white px-3 py-2 text-sm font-medium hover:bg-indigo-700"
                        >
                          Open route in Google Maps
                        </a>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Bin list */}
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {filter === 'all' ? 'All bins' : `${STATUS_LABELS[filter]} bins`} ({sorted.length})
              </h3>
              {loading && <p className="text-sm text-gray-500">Loading…</p>}
              {sorted.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    selectedId === b.id
                      ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <button onClick={() => select(b)} className="w-full text-left">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">{b.name}</div>
                        {b.address && <div className="text-xs text-gray-500 dark:text-gray-400">{b.address}</div>}
                      </div>
                      <span
                        className="shrink-0 text-xs font-semibold text-white rounded-full px-2 py-0.5"
                        style={{ background: STATUS_COLORS[b.status] }}
                      >
                        {b.level}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${b.level}%`, background: STATUS_COLORS[b.status] }}
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-gray-500 dark:text-gray-400">
                      <span>{b.hasSensor ? '📡 Live sensor' : 'Demo data'}</span>
                      <span>Updated {timeAgo(b.updatedAt)}</span>
                      {b.battery !== undefined && <span>🔋 {b.battery}%</span>}
                      {nearest(b) && <span>{nearest(b)} away</span>}
                    </div>
                  </button>
                  <div className="mt-2 flex gap-2">
                    <a
                      href={googleMapsTo(b)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center rounded-lg border border-gray-300 dark:border-gray-600 px-2 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      🧭 Directions
                    </a>
                    {isWorker && (
                      <button
                        onClick={() => collect(b.id)}
                        disabled={busyId === b.id || b.level === 0}
                        className="flex-1 rounded-lg bg-green-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        {busyId === b.id ? 'Saving…' : '✓ Mark collected'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
