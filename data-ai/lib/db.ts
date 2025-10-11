import { PrismaClient } from "@prisma/client";
import { DatabasePerformance } from "./database/performance";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Create Prisma client with optimized configuration
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "info", "warn", "error"]
        : ["error"],
    errorFormat: "pretty",
  });

// Initialize performance monitoring
DatabasePerformance.initialize(prisma);

// Add query logging middleware for performance monitoring
prisma.$use(async (params, next) => {
  const start = Date.now();
  const result = await next(params);
  const end = Date.now();

  // Log slow queries in development
  if (process.env.NODE_ENV === "development" && end - start > 100) {
    console.log(
      `Slow query detected: ${params.model}.${params.action} took ${
        end - start
      }ms`
    );
  }

  return result;
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
