'use client'

import { useCallback, useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import Link from 'next/link'
import AppHeader from '@/components/AppHeader'
import type { Reward } from '@/lib/rewards'
import { MAX_SCANS_PER_DAY, POINTS_PER_SCAN } from '@/lib/rewards'
import type { Redemption } from '@/lib/player'

interface Me {
  points: number
  totalScans: number
  redemptions: Redemption[]
  rewards: Reward[]
}
interface Leader {
  name: string
  scans: number
  isYou: boolean
}

export default function RewardsPage() {
  const { isLoaded, user } = useUser()
  const [me, setMe] = useState<Me | null>(null)
  const [leaders, setLeaders] = useState<Leader[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([fetch('/api/rewards/me'), fetch('/api/leaderboard')])
      if (!a.ok) throw new Error()
      setMe(await a.json())
      if (b.ok) setLeaders(await b.json())
    } catch {
      setError('Could not load your rewards. Please refresh.')
    }
  }, [])

  useEffect(() => {
    if (isLoaded && user) load()
  }, [isLoaded, user, load])

  const redeem = async (r: Reward) => {
    if (!window.confirm(`Redeem "${r.name}" for ${r.cost} points?`)) return
    setBusy(r.id)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/rewards/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rewardId: r.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Could not redeem.')
      } else {
        setNotice(`Done! Your voucher code is ${data.redemption.code}. Show it to claim your reward.`)
        await load()
      }
    } catch {
      setError('Could not reach the server.')
    } finally {
      setBusy(null)
    }
  }

  const points = me?.points ?? 0
  const categories = ['Plants', 'Clothes', 'Eco gear'] as const

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <AppHeader subtitle="Rewards" />
      <main className="container mx-auto px-4 sm:px-6 py-8 max-w-5xl space-y-8">
        {/* Balance */}
        <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white p-6 sm:p-8 shadow-xl">
          <p className="text-indigo-100 text-sm">Your balance</p>
          <div className="flex items-end gap-3 flex-wrap">
            <span className="text-5xl sm:text-6xl font-bold">{me ? points : '…'}</span>
            <span className="text-xl mb-2">points</span>
          </div>
          <p className="mt-3 text-indigo-100 text-sm">
            {me ? `${me.totalScans} bin${me.totalScans === 1 ? '' : 's'} recycled so far` : ' '}
          </p>
        </section>

        {error && (
          <p className="rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-200 px-4 py-3 text-sm" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-lg bg-green-50 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-4 py-3 text-sm" role="status">
            {notice}
          </p>
        )}

        {/* How it works */}
        <section className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: '🗑️', title: '1. Drop your waste', text: 'Use a Smart Bin with a sensor.' },
            { icon: '📱', title: '2. Scan the QR code', text: `Scan the code on the bin: +${POINTS_PER_SCAN} points (up to ${MAX_SCANS_PER_DAY} a day).` },
            { icon: '🎁', title: '3. Get a prize', text: 'Trade points for plants, clothes and eco gear.' },
          ].map((s) => (
            <div key={s.title} className="rounded-xl bg-white dark:bg-gray-800 shadow p-5">
              <div className="text-3xl mb-2">{s.icon}</div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{s.title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">{s.text}</p>
            </div>
          ))}
        </section>

        {/* Catalog */}
        {categories.map((cat) => {
          const items = (me?.rewards ?? []).filter((r) => r.category === cat)
          if (!items.length) return null
          return (
            <section key={cat}>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{cat}</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((r) => {
                  const can = points >= r.cost
                  return (
                    <div key={r.id} className="rounded-xl bg-white dark:bg-gray-800 shadow p-5 flex flex-col">
                      <div className="text-5xl mb-3">{r.emoji}</div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{r.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300 flex-1 mb-4">{r.description}</p>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{r.cost} pts</span>
                        <button
                          onClick={() => redeem(r)}
                          disabled={!can || busy === r.id}
                          className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {busy === r.id ? 'Redeeming…' : can ? 'Redeem' : `${r.cost - points} more`}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}

        <div className="grid md:grid-cols-2 gap-6">
          {/* My orders */}
          <section className="rounded-xl bg-white dark:bg-gray-800 shadow p-5">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">My rewards</h2>
            {me && me.redemptions.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Nothing yet. Scan a bin to earn your first points!
              </p>
            )}
            <ul className="space-y-3">
              {me?.redemptions.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">{r.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Code <span className="font-mono">{r.code}</span> · {new Date(r.at).toLocaleDateString()}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium rounded-full px-2 py-1 ${
                      r.status === 'fulfilled'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {r.status === 'fulfilled' ? 'Delivered' : 'Preparing'}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Leaderboard */}
          <section className="rounded-xl bg-white dark:bg-gray-800 shadow p-5">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">🏆 Top recyclers</h2>
            {leaders.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">Be the first on the board!</p>
            )}
            <ol className="space-y-2">
              {leaders.map((l, i) => (
                <li
                  key={`${l.name}-${i}`}
                  className={`flex items-center justify-between text-sm rounded-lg px-3 py-2 ${
                    l.isYou ? 'bg-indigo-50 dark:bg-indigo-900/30' : ''
                  }`}
                >
                  <span className="text-gray-900 dark:text-white">
                    {i + 1}. {l.name} {l.isYou && <span className="text-xs text-indigo-600">(you)</span>}
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">{l.scans} scans</span>
                </li>
              ))}
            </ol>
            <Link href="/map" className="mt-4 inline-block text-sm text-indigo-600 dark:text-indigo-400 hover:underline">
              Find a Smart Bin near you →
            </Link>
          </section>
        </div>
      </main>
    </div>
  )
}
