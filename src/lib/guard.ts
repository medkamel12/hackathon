import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/roles'
import { UserRole } from '@/types/database'

type Current = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>

export async function requireSignedIn(): Promise<{ current: Current } | { error: NextResponse }> {
  const current = await getCurrentUser()
  if (!current) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  return { current }
}

export async function requireRole(
  allowed: UserRole[]
): Promise<{ current: Current } | { error: NextResponse }> {
  const res = await requireSignedIn()
  if ('error' in res) return res
  if (!res.current.role || !allowed.includes(res.current.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return res
}
