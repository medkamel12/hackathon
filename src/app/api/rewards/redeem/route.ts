import { NextRequest, NextResponse } from 'next/server'
import { requireSignedIn } from '@/lib/guard'
import { readPlayer, voucherCode, type Redemption } from '@/lib/player'
import { getReward } from '@/lib/rewards'

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSignedIn()
    if ('error' in auth) return auth.error
    const { client, user } = auth.current

    const { rewardId } = await request.json()
    const reward = getReward(rewardId)
    if (!reward) return NextResponse.json({ error: 'Unknown reward' }, { status: 400 })

    const player = readPlayer(user)
    if (player.points < reward.cost) {
      return NextResponse.json(
        { error: `You need ${reward.cost - player.points} more points for this reward.` },
        { status: 400 }
      )
    }

    const redemption: Redemption = {
      id: Math.random().toString(36).slice(2, 10),
      rewardId: reward.id,
      name: reward.name,
      cost: reward.cost,
      code: voucherCode(),
      at: Date.now(),
      status: 'pending',
    }

    // Keep the latest 30 orders (pending ones are always kept).
    const kept = [...player.redemptions, redemption]
    const pending = kept.filter((r) => r.status === 'pending')
    const done = kept.filter((r) => r.status !== 'pending').slice(-Math.max(0, 30 - pending.length))
    const redemptions = [...done, ...pending].sort((a, b) => a.at - b.at)

    const updated = { ...player, points: player.points - reward.cost, redemptions }
    await client.users.updateUserMetadata(user.id, { privateMetadata: { smartbin: updated } })

    return NextResponse.json({ redemption, points: updated.points })
  } catch (error) {
    console.error('POST /api/rewards/redeem', error)
    return NextResponse.json({ error: 'Could not redeem. Please try again.' }, { status: 500 })
  }
}
