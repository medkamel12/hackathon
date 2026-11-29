import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, getRole, isUserRole, toProfile } from '@/lib/roles'
import { UserRole } from '@/types/database'

async function requireAdmin() {
  const current = await getCurrentUser()
  if (!current) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  if (current.role !== UserRole.ADMIN) {
    return {
      error: NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      ),
    }
  }
  return { client: current.client }
}

export async function GET() {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { data } = await admin.client.users.getUserList({
      limit: 100,
      orderBy: '-created_at',
    })

    const users = data.map((u) => toProfile(u, getRole(u) ?? UserRole.USER))
    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { userId: targetUserId, role } = await request.json()

    if (!targetUserId || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    if (!isUserRole(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    const updated = await admin.client.users.updateUserMetadata(targetUserId, {
      publicMetadata: { role },
    })

    return NextResponse.json(toProfile(updated, getRole(updated) ?? (role as UserRole)))
  } catch (error) {
    console.error('Error updating user role:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
