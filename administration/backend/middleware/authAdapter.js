import prisma from '../../../shared-features/backend/database/prisma.js'

/**
 * Shared/Core Auth & Permission Integration Adapter
 *
 * Uses existing `core_users`, `core_user_roles`, `core_role_permissions`,
 * and `core_permissions` tables — NEVER creates duplicate auth tables.
 *
 * When Shared/Core Auth middleware sets `req.user`, this adapter reuses it.
 * In local development (when Shared/Core Auth is not yet mounted), it supports
 * an optional `x-user-id` header or falls back to the first active `core_users` record.
 */
export async function authenticateReviewer(req, res, next) {
  try {
    // 1. Reuse Shared/Core Auth identity if already attached
    if (req.user?.user_id || req.user?.userId) {
      req.reviewerUserId = Number(req.user.user_id ?? req.user.userId)
      return next()
    }

    // 2. Optional developer header for testing
    const headerUserId = req.headers['x-user-id']
    if (headerUserId) {
      const parsedId = Number(headerUserId)
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid x-user-id header' })
      }
      req.reviewerUserId = parsedId
      return next()
    }

    // 3. Fallback: Resolve first active user from core_users
    let user = await prisma.coreUser.findFirst({
      where: { status: 'ACTIVE' },
      select: { userId: true },
      orderBy: { userId: 'asc' },
    })

    if (!user) {
      user = await prisma.coreUser.create({
        data: {
          email: 'reviewer@austrc.edu',
          authProvider: 'LOCAL',
          status: 'ACTIVE',
        },
        select: { userId: true },
      })
    }

    req.reviewerUserId = Number(user.userId)
    next()
  } catch (err) {
    console.error('[AuthAdapter.authenticateReviewer Error]:', err)
    next(err)
  }
}

/**
 * Permission hook/middleware integration point.
 *
 * Checks whether the resolved user holds `permissionKey` via Shared/Core RBAC
 * (`core_user_roles` -> `core_role_permissions` -> `core_permissions`).
 *
 * Enforcement mode:
 * - Set `ENFORCE_RBAC=true` in env to strictly block unauthorized requests (403).
 * - While Shared/Core RBAC seeding is pending, requests pass through with
 *   `req.permissionContext` populated so controllers/audits know which hook ran.
 */
export function requirePermission(permissionKey) {
  return async (req, res, next) => {
    try {
      const enforce = process.env.ENFORCE_RBAC === 'true'
      req.permissionContext = {
        permissionKey,
        enforced: enforce,
        granted: false,
      }

      if (!req.reviewerUserId) {
        if (enforce) {
          return res.status(401).json({ success: false, error: 'Authentication required' })
        }
        return next()
      }

      // If Shared/Core Auth already resolved permissions array on req.user, reuse it
      if (Array.isArray(req.user?.permissions)) {
        const hasPerm = req.user.permissions.includes(permissionKey)
        req.permissionContext.granted = hasPerm
        if (!hasPerm && enforce) {
          return res.status(403).json({
            success: false,
            error: `Missing required permission: ${permissionKey}`,
          })
        }
        return next()
      }

      // Otherwise check Shared/Core RBAC tables via Prisma
      const match = await prisma.coreUserRole.findFirst({
        where: {
          userId: BigInt(req.reviewerUserId),
          status: 'ACTIVE',
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          role: {
            status: 'ACTIVE',
            rolePermissions: {
              some: {
                permission: {
                  permissionKey,
                },
              },
            },
          },
        },
        select: { userRoleId: true },
      })

      req.permissionContext.granted = Boolean(match)

      if (!match && enforce) {
        return res.status(403).json({
          success: false,
          error: `Missing required permission: ${permissionKey}`,
        })
      }

      next()
    } catch (err) {
      console.error(`[AuthAdapter.requirePermission(${permissionKey}) Error]:`, err)
      next(err)
    }
  }
}
