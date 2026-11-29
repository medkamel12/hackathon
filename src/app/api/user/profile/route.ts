import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, isUserRole, SELECTABLE_ROLES, toProfile } from '@/lib/roles'
import { UserRole } from '@/types/database'

export async function GET() {
  try {
    const current = await getCurrentUser()
    if (!current) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // No role yet -> the dashboard sends the person to /role-selection
    if (!current.role) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json(toProfile(current.user, current.role))
  } catch (error) {
    console.error('Error fetching user profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const current = await getCurrentUser()
    if (!current) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (current.role) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 })
    }

    const body = await request.json()
    const { role } = body

    if (!isUserRole(role) || !SELECTABLE_ROLES.includes(role as UserRole)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    const updated = await current.client.users.updateUserMetadata(current.user.id, {
      publicMetadata: { role },
    })

    return NextResponse.json(toProfile(updated, role as UserRole), { status: 201 })
  } catch (error) {
    console.error('Error creating user profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
