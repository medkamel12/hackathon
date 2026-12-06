'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import Link from 'next/link'
import AppHeader from '@/components/AppHeader'
import type { BinView } from '@/types/bins'
import { MAX_SCANS_PER_DAY, POINTS_PER_SCAN } from '@/lib/rewards'

type State =
  | { kind: 'ready' }
  | { kind: 'working' }
  | { kind: 'done'; awarded: number; points: number }
  | { kind: 'error'; message: string }

function ScanInner() {
  const params = useParams<{ binId: string }>()
  const search = useSearchParams()
  const { isLoaded, user } = useUser()
  const binId = decodeURIComponent(params.binId)
  const token = search.get('t') ?? ''

  const [binName, setBinName] = useState<string | null>(null)
  const [state, setState] = useState<State>({ kind: 'ready' })

  useEffect(() => {
    if (!isLoaded || !user) return
    fetch('/api/bins')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setBinName((d?.bins as BinView[] | undefined)?.find((b) => b.id === binId)?.name ?? null))
      .catch(() => setBinName(null))
  }, [isLoaded, user, binId])

  const claim = async () => {
    setState({ kind: 'working' })
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ binId, token }),
      })
      const data = await res.json()
      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Something went wrong.' })
      } else {
        setState({ kind: 'done', awarded: data.awarded, points: data.points })
      }
    } catch {
      setState({ kind: 'error', message: 'Could not reach the server. Check your connection.' })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-indigo-900">
      <AppHeader subtitle="Scan & earn" />
      <main className="container mx-auto px-6 py-12 max-w-md">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
          {state.kind === 'done' ? (
            <>
              <div className="text-6xl mb-4">🎉</div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">+{state.awarded} points!</h1>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Thanks for recycling. You now have <b>{state.points}</b> points.
              </p>
              <Link
                href="/rewards"
                className="block rounded-xl bg-indigo-600 text-white px-6 py-3 font-semibold hover:bg-indigo-700"
              >
                Choose a reward
              </Link>
            </>
          ) : (
            <>
              <div className="text-6xl mb-4">♻️</div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {binName ?? 'Smart Bin'}
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Dropped your waste in this bin? Claim <b>{POINTS_PER_SCAN} points</b> now. You can scan up to{' '}
                {MAX_SCANS_PER_DAY} times a day.
              </p>
              {state.kind === 'error' && (
                <p className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-200 px-3 py-2 text-sm" role="alert">
                  {state.message}
                </p>
              )}
              <button
                onClick={claim}
                disabled={state.kind === 'working' || !token}
                className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 font-semibold hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50"
              >
                {state.kind === 'working' ? 'Checking…' : 'I recycled here – claim points'}
              </button>
              {!token && (
                <p className="mt-3 text-xs text-gray-500">This link is missing its code. Scan the QR on the bin again.</p>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default function ScanPage() {
  return (
    <Suspense fallback={null}>
      <ScanInner />
    </Suspense>
  )
}
