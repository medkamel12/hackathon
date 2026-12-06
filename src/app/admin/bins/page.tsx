'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import QRCode from 'qrcode'
import AppHeader from '@/components/AppHeader'
import type { BinView } from '@/types/bins'
import { UserRole } from '@/types/database'
import type { LatLng } from '@/lib/bin-utils'

const BinMap = dynamic(() => import('@/components/BinMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full flex items-center justify-center text-gray-500">Loading map…</div>,
})

export default function AdminBinsPage() {
  const { isLoaded, user } = useUser()
  const router = useRouter()
  const [allowed, setAllowed] = useState(false)
  const [bins, setBins] = useState<BinView[]>([])
  const [qrs, setQrs] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [hasSensor, setHasSensor] = useState(true)
  const [pick, setPick] = useState<LatLng | null>(null)
  const [focus, setFocus] = useState<(LatLng & { key: number }) | null>(null)

  const load = useCallback(async () => {
    const [b, t] = await Promise.all([fetch('/api/bins', { cache: 'no-store' }), fetch('/api/bins/tokens')])
    if (!b.ok || !t.ok) throw new Error('load')
    const data = await b.json()
    const tokens = (await t.json()) as { id: string; token: string }[]
    setBins(data.bins)

    const origin = window.location.origin
    const entries = await Promise.all(
      tokens.map(async ({ id, token }) => {
        const url = `${origin}/scan/${encodeURIComponent(id)}?t=${token}`
        return [id, await QRCode.toDataURL(url, { width: 260, margin: 1 })] as const
      })
    )
    setQrs(Object.fromEntries(entries))
  }, [])

  useEffect(() => {
    if (!isLoaded) return
    if (!user) {
      router.push('/sign-in')
      return
    }
    fetch('/api/user/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then(async (p) => {
        if (p?.role !== UserRole.ADMIN) {
          router.push('/dashboard')
          return
        }
        setAllowed(true)
        try {
          await load()
        } catch {
          setError('Could not load bins.')
        }
      })
      .catch(() => router.push('/dashboard'))
  }, [isLoaded, user, router, load])

  const useMyLocation = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setPick(p)
        setFocus({ ...p, key: Date.now() })
      },
      () => setError('Could not get your location.')
    )
  }

  const add = async () => {
    if (!name.trim() || !pick) {
      setError('Give the bin a name and click the map to choose its location.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/bins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, address, lat: pick.lat, lng: pick.lng, hasSensor }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setName('')
      setAddress('')
      setPick(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add the bin.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (b: BinView) => {
    if (!window.confirm(`Delete "${b.name}"? Its QR code will stop working.`)) return
    await fetch(`/api/bins?id=${encodeURIComponent(b.id)}`, { method: 'DELETE' })
    await load()
  }

  if (!allowed) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading…</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <AppHeader subtitle="Bins & QR codes" />
      <main className="container mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Bins &amp; QR codes</h1>
            <p className="text-gray-600 dark:text-gray-300">Add bins, print their QR codes, connect sensors.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/orders" className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800">
              Reward orders
            </Link>
            <button onClick={() => window.print()} className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700">
              🖨️ Print QR codes
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-200 px-4 py-3 text-sm print:hidden" role="alert">
            {error}
          </p>
        )}

        {/* Add a bin */}
        <section className="rounded-xl bg-white dark:bg-gray-800 shadow overflow-hidden print:hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-5 space-y-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add a bin</h2>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (e.g. Lac 2 – Café Plaza)" className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white" />
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address (optional)" className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white" />
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                <input type="checkbox" checked={hasSensor} onChange={(e) => setHasSensor(e.target.checked)} className="accent-indigo-600" />
                This bin has our sensor (fill level comes from the sensor)
              </label>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                📍 {pick ? `${pick.lat.toFixed(5)}, ${pick.lng.toFixed(5)}` : 'Click the map to place the bin'}
              </p>
              <div className="flex gap-2">
                <button onClick={useMyLocation} className="rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                  Use my location
                </button>
                <button onClick={add} disabled={saving} className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                  {saving ? 'Saving…' : 'Add bin'}
                </button>
              </div>
            </div>
            <div className="h-72 lg:h-auto min-h-[18rem]">
              <BinMap bins={bins} onMapClick={(lat, lng) => setPick({ lat, lng })} pick={pick} focus={focus} />
            </div>
          </div>
        </section>

        {/* Sensor setup */}
        <section className="rounded-xl bg-white dark:bg-gray-800 shadow p-5 print:hidden">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Connect a sensor</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
            Add a secret <code className="font-mono">SENSOR_API_KEY</code> in Vercel (Settings → Environment Variables),
            redeploy, then have each sensor send:
          </p>
          <pre className="rounded-lg bg-gray-900 text-gray-100 text-xs p-4 overflow-x-auto">{`POST ${typeof window !== 'undefined' ? window.location.origin : ''}/api/sensor/readings
x-api-key: <SENSOR_API_KEY>
Content-Type: application/json

{ "binId": "SB-001", "fill": 63, "battery": 87, "deposit": true }`}</pre>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            <b>fill</b> = 0–100 %, <b>deposit</b> = true when the sensor just detected waste being dropped in.
          </p>
        </section>

        {/* QR codes */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 print:hidden">
            QR codes ({bins.length})
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 print:grid-cols-3">
            {bins.map((b) => (
              <div key={b.id} className="rounded-xl bg-white dark:bg-gray-800 print:dark:bg-white shadow p-4 text-center break-inside-avoid print:shadow-none print:border print:border-gray-300">
                {qrs[b.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrs[b.id]} alt={`QR code for ${b.name}`} className="mx-auto w-full max-w-[220px]" />
                ) : (
                  <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">…</div>
                )}
                <div className="mt-2 font-semibold text-gray-900 dark:text-white print:text-black text-sm">{b.name}</div>
                <div className="text-xs font-mono text-gray-500 print:text-gray-700">{b.id}</div>
                <div className="text-xs text-gray-500 print:text-gray-700">Scan to earn points ♻️</div>
                <button onClick={() => remove(b)} className="mt-2 text-xs text-red-600 hover:underline print:hidden">
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
