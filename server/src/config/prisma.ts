import "dotenv/config"
import { PrismaClient } from "../generated/prisma/client"
// No extra imports
// No extra imports

import { Pool } from "pg"
import { PrismaPg } from "@prisma/adapter-pg"

// Ensure DATABASE_URL exists
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined in environment variables")
}

const connectionString = `${process.env.DATABASE_URL}`
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)

// Prevent multiple Prisma instances during hot reload
const globalForPrisma = global as unknown as {
  prisma: PrismaClient | undefined
}

// Create Prisma instance natively
const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: ["error", "warn"]
  } as any)

// Save instance during development to prevent multiple connections
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}

/**
 * Models that support soft delete
 * Only these tables have `deletedAt`
 */
const SOFT_DELETE_MODELS = [
  "Doctor",
  "Patient",
  "Department",
  "Appointment",
  "Schedule",
  "Slot"
]

// Extend Prisma client
const extendedPrisma = prisma.$extends({
  query: {
    $allModels: {

      async findMany({ model, args, query }) {
        if (SOFT_DELETE_MODELS.includes(model)) {
          args.where = {
            deletedAt: null,
            ...args.where
          }
        }
        return query(args)
      },

      async findFirst({ model, args, query }) {
        if (SOFT_DELETE_MODELS.includes(model)) {
          args.where = {
            deletedAt: null,
            ...args.where
          }
        }
        return query(args)
      },

      async count({ model, args, query }) {
        if (SOFT_DELETE_MODELS.includes(model)) {
          args.where = {
            deletedAt: null,
            ...args.where
          }
        }
        return query(args)
      }

    }
  }
})

export default extendedPrisma