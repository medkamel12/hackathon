import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/guard'
import { updateBin } from '@/lib/bins'
import { toView } from '@/lib/bin-utils'
import { UserRole } from '@/types/database'

// A worker marks a bin as emptied.
export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole([UserRole.SANITATION_WORKER, UserRole.ADMIN])
    if ('error' in auth) return auth.error

    const { id } = await request.json()
    const now = Date.now()
    const bin = await updateBin(String(id), (b) => ({
      ...b,
      fill: 0,
      updatedAt: now,
      lastCollectedAt: now,
    }))
    if (!bin) return NextResponse.json({ error: 'Bin not found' }, { status: 404 })
    return NextResponse.json(toView(bin, now))
  } catch (error) {
    console.error('POST /api/bins/collect', error)
    return NextResponse.json({ error: 'Could not update bin' }, { status: 500 })
  }
}
