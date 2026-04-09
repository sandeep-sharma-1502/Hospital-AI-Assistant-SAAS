"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("../generated/prisma/client");
// No extra imports
// No extra imports
// Ensure DATABASE_URL exists
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not defined in environment variables");
}
// Prevent multiple Prisma instances during hot reload
const globalForPrisma = global;
// Create Prisma instance natively
const prisma = globalForPrisma.prisma ??
    new client_1.PrismaClient({
        log: ["error", "warn"]
    });
// Save instance during development to prevent multiple connections
if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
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
];
// Extend Prisma client
const extendedPrisma = prisma.$extends({
    query: {
        $allModels: {
            async findMany({ model, args, query }) {
                if (SOFT_DELETE_MODELS.includes(model)) {
                    args.where = {
                        deletedAt: null,
                        ...args.where
                    };
                }
                return query(args);
            },
            async findFirst({ model, args, query }) {
                if (SOFT_DELETE_MODELS.includes(model)) {
                    args.where = {
                        deletedAt: null,
                        ...args.where
                    };
                }
                return query(args);
            },
            async count({ model, args, query }) {
                if (SOFT_DELETE_MODELS.includes(model)) {
                    args.where = {
                        deletedAt: null,
                        ...args.where
                    };
                }
                return query(args);
            }
        }
    }
});
exports.default = extendedPrisma;
