'use client'

import { useCallback, useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AppHeader from '@/components/AppHeader'
import { UserRole } from '@/types/database'
import type { Redemption } from '@/lib/player'

type Order = Redemption & { userId: string; userName: string; userEmail: string }

export default function AdminOrdersPage() {
  const { isLoaded, user } = useUser()
  const router = useRouter()
  const [allowed, setAllowed] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/orders', { cache: 'no-store' })
    if (!res.ok) throw new Error()
    setOrders(await res.json())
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
          setError('Could not load orders.')
        }
      })
      .catch(() => router.push('/dashboard'))
  }, [isLoaded, user, router, load])

  const setStatus = async (o: Order, status: 'pending' | 'fulfilled') => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: o.userId, redemptionId: o.id, status }),
    })
    if (res.ok) await load()
    else setError('Could not update the order.')
  }

  if (!allowed) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading…</div>
  }

  const pending = orders.filter((o) => o.status === 'pending').length

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <AppHeader subtitle="Reward orders" />
      <main className="container mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Reward orders</h1>
            <p className="text-gray-600 dark:text-gray-300">{pending} to prepare · {orders.length} total</p>
          </div>
          <Link href="/admin/bins" className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800">
            Bins &amp; QR codes
          </Link>
        </div>
        {error && <p className="mb-4 rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm" role="alert">{error}</p>}

        <div className="rounded-xl bg-white dark:bg-gray-800 shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700 text-left text-xs uppercase text-gray-500 dark:text-gray-300">
              <tr>
                <th className="px-4 py-3">Reward</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {orders.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No orders yet.</td></tr>
              )}
              {orders.map((o) => (
                <tr key={`${o.userId}-${o.id}`} className="text-gray-900 dark:text-gray-100">
                  <td className="px-4 py-3">{o.name} <span className="text-gray-500">({o.cost} pts)</span></td>
                  <td className="px-4 py-3">{o.userName}<div className="text-xs text-gray-500">{o.userEmail}</div></td>
                  <td className="px-4 py-3 font-mono">{o.code}</td>
                  <td className="px-4 py-3">{new Date(o.at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {o.status === 'pending' ? (
                      <button onClick={() => setStatus(o, 'fulfilled')} className="rounded-lg bg-green-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-green-700">
                        Mark delivered
                      </button>
                    ) : (
                      <button onClick={() => setStatus(o, 'pending')} className="text-xs text-green-700 dark:text-green-300 hover:underline">
                        ✓ Delivered (undo)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
