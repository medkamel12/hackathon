import { NextRequest, NextResponse } from 'next/server'
import { requireRole, requireSignedIn } from '@/lib/guard'
import { getBins, isPersistent, newBinId, saveBins } from '@/lib/bins'
import { toView } from '@/lib/bin-utils'
import { UserRole } from '@/types/database'

export async function GET() {
  try {
    const auth = await requireSignedIn()
    if ('error' in auth) return auth.error

    const now = Date.now()
    const bins = (await getBins()).map((b) => toView(b, now))
    return NextResponse.json({ bins, persistent: isPersistent, now })
  } catch (error) {
    console.error('GET /api/bins', error)
    return NextResponse.json({ error: 'Could not load bins' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole([UserRole.ADMIN])
    if ('error' in auth) return auth.error

    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : ''
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 120) : ''
    const lat = Number(body.lat)
    const lng = Number(body.lng)

    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return NextResponse.json({ error: 'Name, latitude and longitude are required' }, { status: 400 })
    }

    const bins = await getBins()
    const hasSensor = Boolean(body.hasSensor)
    const bin = {
      id: newBinId(bins),
      name,
      address: address || undefined,
      lat,
      lng,
      fill: 0,
      updatedAt: Date.now(),
      // A bin with a real sensor waits for its readings; others simulate a slow fill for demos.
      fillRatePerHour: hasSensor ? 0 : 2,
      hasSensor,
    }
    await saveBins([...bins, bin])
    return NextResponse.json(toView(bin), { status: 201 })
  } catch (error) {
    console.error('POST /api/bins', error)
    return NextResponse.json({ error: 'Could not create bin' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireRole([UserRole.ADMIN])
    if ('error' in auth) return auth.error

    const id = request.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

    const bins = await getBins()
    await saveBins(bins.filter((b) => b.id !== id))
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('DELETE /api/bins', error)
    return NextResponse.json({ error: 'Could not delete bin' }, { status: 500 })
  }
}
