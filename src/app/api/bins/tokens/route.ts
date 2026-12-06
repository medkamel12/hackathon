import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/guard'
import { binToken, getBins } from '@/lib/bins'
import { UserRole } from '@/types/database'

// QR codes: one signed token per bin (admin only).
export async function GET() {
  try {
    const auth = await requireRole([UserRole.ADMIN])
    if ('error' in auth) return auth.error

    const bins = await getBins()
    return NextResponse.json(bins.map((b) => ({ id: b.id, token: binToken(b.id) })))
  } catch (error) {
    console.error('GET /api/bins/tokens', error)
    return NextResponse.json({ error: 'Could not create tokens' }, { status: 500 })
  }
}
