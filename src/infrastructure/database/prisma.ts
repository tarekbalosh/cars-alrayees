import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPool(): Pool {
  const connectionString =
    process.env.DATABASE_URL || process.env.ALRAYEES_CARS_DATABASE_URL;
  const nextPool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    // Keep connection count bounded for Neon pooled serverless environments
    max: process.env.NODE_ENV === 'production' ? 5 : 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
    allowExitOnIdle: true,
  });

  // Prevent unhandled idle client errors when Neon suspends/rotates pooled sockets
  nextPool.on('error', (err) => {
    console.warn('[pg-pool] Idle client connection error:', err.message);
  });

  return nextPool;
}

const pool = globalForPrisma.pgPool ?? createPool();
if (!globalForPrisma.pgPool) {
  globalForPrisma.pgPool = pool;
}

const adapter = new PrismaPg(pool);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter });

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
}

export default prisma;
