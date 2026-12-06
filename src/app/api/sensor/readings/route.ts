import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { updateBin } from '@/lib/bins'

function validKey(given: string | null): boolean {
  const expected = process.env.SENSOR_API_KEY
  if (!expected || !given) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(given)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Called by the sensor on each bin.
 *   POST /api/sensor/readings
 *   Header: x-api-key: <SENSOR_API_KEY>
 *   Body:   { "binId": "SB-001", "fill": 63, "battery": 87, "deposit": true }
 */
export async function POST(request: NextRequest) {
  try {
    if (!process.env.SENSOR_API_KEY) {
      return NextResponse.json({ error: 'Sensor API is not configured (SENSOR_API_KEY)' }, { status: 503 })
    }
    if (!validKey(request.headers.get('x-api-key'))) {
      return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
    }

    const body = await request.json()
    const fill = Number(body.fill)
    if (typeof body.binId !== 'string' || !Number.isFinite(fill)) {
      return NextResponse.json({ error: 'binId and fill are required' }, { status: 400 })
    }

    const now = Date.now()
    const battery = Number(body.battery)
    const bin = await updateBin(body.binId, (b) => ({
      ...b,
      hasSensor: true,
      fill: Math.min(100, Math.max(0, Math.round(fill))),
      updatedAt: now,
      fillRatePerHour: 0,
      battery: Number.isFinite(battery) ? Math.min(100, Math.max(0, Math.round(battery))) : b.battery,
      lastDepositAt: body.deposit ? now : b.lastDepositAt,
    }))
    if (!bin) return NextResponse.json({ error: 'Unknown binId' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('POST /api/sensor/readings', error)
    return NextResponse.json({ error: 'Could not save reading' }, { status: 500 })
  }
}
