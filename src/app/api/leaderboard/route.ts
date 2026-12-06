import { NextResponse } from 'next/server'
import { requireSignedIn } from '@/lib/guard'
import { readPlayer } from '@/lib/player'

// Top recyclers. Only first name + last initial is shown.
export async function GET() {
  try {
    const auth = await requireSignedIn()
    if ('error' in auth) return auth.error

    const { data } = await auth.current.client.users.getUserList({ limit: 100, orderBy: '-created_at' })
    const rows = data
      .map((u) => {
        const p = readPlayer(u)
        const first = u.firstName || 'Recycler'
        const initial = u.lastName ? ` ${u.lastName[0].toUpperCase()}.` : ''
        return { id: u.id, name: `${first}${initial}`, scans: p.totalScans, earned: p.points }
      })
      .filter((r) => r.scans > 0)
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 5)
      .map((r) => ({ name: r.name, scans: r.scans, isYou: r.id === auth.current.user.id }))

    return NextResponse.json(rows)
  } catch (error) {
    console.error('GET /api/leaderboard', error)
    return NextResponse.json({ error: 'Could not load leaderboard' }, { status: 500 })
  }
}
