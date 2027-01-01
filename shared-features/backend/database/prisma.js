import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis

export const prisma =
  globalForPrisma.__austrcPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__austrcPrisma = prisma
}

export function toNumberOrNull(value) {
  if (value === null || value === undefined) return null
  return typeof value === 'bigint' ? Number(value) : Number(value)
}

export default prisma
