import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/guard'
import { readPlayer } from '@/lib/player'
import { UserRole } from '@/types/database'

// Admin: see every reward order and mark it delivered.
export async function GET() {
  try {
    const auth = await requireRole([UserRole.ADMIN])
    if ('error' in auth) return auth.error

    const { data } = await auth.current.client.users.getUserList({ limit: 100, orderBy: '-created_at' })
    const orders = data.flatMap((u) => {
      const email = u.emailAddresses.find((e) => e.id === u.primaryEmailAddressId)?.emailAddress ?? ''
      const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || email
      return readPlayer(u).redemptions.map((r) => ({ ...r, userId: u.id, userName: name, userEmail: email }))
    })
    orders.sort((a, b) => b.at - a.at)
    return NextResponse.json(orders)
  } catch (error) {
    console.error('GET /api/admin/orders', error)
    return NextResponse.json({ error: 'Could not load orders' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireRole([UserRole.ADMIN])
    if ('error' in auth) return auth.error
    const { client } = auth.current

    const { userId, redemptionId, status } = await request.json()
    if (typeof userId !== 'string' || typeof redemptionId !== 'string') {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }
    const next = status === 'pending' ? 'pending' : 'fulfilled'

    const target = await client.users.getUser(userId)
    const player = readPlayer(target)
    const redemptions = player.redemptions.map((r) =>
      r.id === redemptionId ? { ...r, status: next as 'pending' | 'fulfilled' } : r
    )
    await client.users.updateUserMetadata(userId, {
      privateMetadata: { smartbin: { ...player, redemptions } },
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('PATCH /api/admin/orders', error)
    return NextResponse.json({ error: 'Could not update order' }, { status: 500 })
  }
}
