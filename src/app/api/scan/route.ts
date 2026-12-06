import { NextRequest, NextResponse } from 'next/server'
import { requireSignedIn } from '@/lib/guard'
import { getBins, verifyBinToken } from '@/lib/bins'
import { emptyPlayer, readPlayer, today } from '@/lib/player'
import { MAX_SCANS_PER_DAY, POINTS_PER_SCAN, SCAN_COOLDOWN_MIN } from '@/lib/rewards'

const DEPOSIT_WINDOW_MS = 10 * 60 * 1000

// Scanning a bin's QR code gives points.
export async function POST(request: NextRequest) {
  try {
    const auth = await requireSignedIn()
    if ('error' in auth) return auth.error
    const { client, user } = auth.current

    const { binId, token } = await request.json()
    if (typeof binId !== 'string' || !verifyBinToken(binId, token)) {
      return NextResponse.json({ error: 'This QR code is not valid.' }, { status: 400 })
    }

    const bin = (await getBins()).find((b) => b.id === binId)
    if (!bin) return NextResponse.json({ error: 'This bin no longer exists.' }, { status: 404 })

    // Optional: only reward a scan right after the bin's sensor detected a deposit.
    if (process.env.REQUIRE_RECENT_DEPOSIT === '1') {
      if (!bin.lastDepositAt || Date.now() - bin.lastDepositAt > DEPOSIT_WINDOW_MS) {
        return NextResponse.json(
          { error: 'No recent deposit detected on this bin. Drop your waste in first, then scan.' },
          { status: 409 }
        )
      }
    }

    const now = Date.now()
    const player = readPlayer(user) ?? emptyPlayer()

    const last = player.lastScan[binId]
    if (last && now - last < SCAN_COOLDOWN_MIN * 60_000) {
      const wait = Math.ceil((SCAN_COOLDOWN_MIN * 60_000 - (now - last)) / 60_000)
      return NextResponse.json(
        { error: `You already scanned this bin. Try again in ${wait} min.` },
        { status: 429 }
      )
    }

    const day = today()
    const dayCount = player.day === day ? player.dayCount : 0
    if (dayCount >= MAX_SCANS_PER_DAY) {
      return NextResponse.json(
        { error: `Daily limit reached (${MAX_SCANS_PER_DAY} scans). Come back tomorrow!` },
        { status: 429 }
      )
    }

    // Keep only recent scan timestamps so the metadata stays small.
    const lastScan: Record<string, number> = {}
    for (const [id, ts] of Object.entries(player.lastScan)) {
      if (now - ts < 2 * 3_600_000) lastScan[id] = ts
    }
    lastScan[binId] = now

    const updated = {
      ...player,
      points: player.points + POINTS_PER_SCAN,
      totalScans: player.totalScans + 1,
      lastScan,
      day,
      dayCount: dayCount + 1,
    }

    await client.users.updateUserMetadata(user.id, { privateMetadata: { smartbin: updated } })

    return NextResponse.json({
      awarded: POINTS_PER_SCAN,
      points: updated.points,
      totalScans: updated.totalScans,
      binName: bin.name,
    })
  } catch (error) {
    console.error('POST /api/scan', error)
    return NextResponse.json({ error: 'Could not save your scan. Please try again.' }, { status: 500 })
  }
}
