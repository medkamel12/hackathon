import { NextResponse } from 'next/server'
import { requireSignedIn } from '@/lib/guard'
import { readPlayer } from '@/lib/player'
import { REWARDS } from '@/lib/rewards'

export async function GET() {
  try {
    const auth = await requireSignedIn()
    if ('error' in auth) return auth.error

    const p = readPlayer(auth.current.user)
    return NextResponse.json({
      points: p.points,
      totalScans: p.totalScans,
      redemptions: [...p.redemptions].sort((a, b) => b.at - a.at),
      rewards: REWARDS,
    })
  } catch (error) {
    console.error('GET /api/rewards/me', error)
    return NextResponse.json({ error: 'Could not load rewards' }, { status: 500 })
  }
}
