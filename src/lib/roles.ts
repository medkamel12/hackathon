import { auth, clerkClient } from '@clerk/nextjs/server'
import type { User as ClerkUser } from '@clerk/nextjs/server'
import { UserRole, type User } from '@/types/database'

const ALL_ROLES = Object.values(UserRole) as string[]

/** Roles a person may pick for themselves. ADMIN can never be self-assigned. */
export const SELECTABLE_ROLES: UserRole[] = [UserRole.USER, UserRole.SANITATION_WORKER]

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && ALL_ROLES.includes(value)
}

function primaryEmail(user: ClerkUser) {
  const primary =
    user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId) ??
    user.emailAddresses[0]
  return primary
}

/**
 * Admins are the verified emails listed in ADMIN_EMAILS (comma separated),
 * or anyone whose Clerk publicMetadata.role is "ADMIN".
 */
export function getRole(user: ClerkUser): UserRole | null {
  const email = primaryEmail(user)
  const adminEmails = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

  if (
    email &&
    email.verification?.status === 'verified' &&
    adminEmails.includes(email.emailAddress.toLowerCase())
  ) {
    return UserRole.ADMIN
  }

  const stored = user.publicMetadata?.role
  return isUserRole(stored) ? stored : null
}

/** Same shape the pages already expect from /api/user/profile. */
export function toProfile(user: ClerkUser, role: UserRole): User {
  return {
    id: user.id,
    clerkId: user.id,
    email: primaryEmail(user)?.emailAddress ?? '',
    firstName: user.firstName,
    lastName: user.lastName,
    role,
    createdAt: new Date(user.createdAt),
    updatedAt: new Date(user.updatedAt),
  }
}

export async function getCurrentUser() {
  const { userId } = await auth()
  if (!userId) return null
  const client = await clerkClient()
  const user = await client.users.getUser(userId)
  return { client, user, role: getRole(user) }
}
