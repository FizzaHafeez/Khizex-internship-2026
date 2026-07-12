import { PrismaClient } from "@prisma/client";

// Singleton PrismaClient. In serverless, each warm instance reuses one client;
// the pgbouncer'd DATABASE_URL (connection_limit=5) keeps total Postgres
// connections bounded under load. See README "Connection pooling".
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["warn", "error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
