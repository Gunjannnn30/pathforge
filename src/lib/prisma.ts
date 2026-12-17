import { PrismaClient } from "@prisma/client";
import { hasDatabaseUrl } from "@/lib/env";

/**
 * Raised when a caller needs Postgres but no connection is available. Route
 * handlers translate it into a 503, and pages render the "database
 * unavailable" state instead of failing.
 */
export class DatabaseUnavailableError extends Error {
  readonly reason: "not_configured" | "unreachable";

  constructor(reason: "not_configured" | "unreachable", message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "DatabaseUnavailableError";
    this.reason = reason;
  }
}

export const DATABASE_NOT_CONFIGURED_MESSAGE =
  "DATABASE_URL is not set. Pathforge runs without a database, but accounts, roadmaps, quests and progress need one.";

function createClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/**
 * The Prisma client is created on first real use, never at import time, so a
 * build or a boot without DATABASE_URL neither connects nor fails.
 */
function client(): PrismaClient {
  if (!hasDatabaseUrl()) {
    throw new DatabaseUnavailableError("not_configured", DATABASE_NOT_CONFIGURED_MESSAGE);
  }
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createClient();
  }
  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const target = client();
    const value = Reflect.get(target, prop, target);
    return typeof value === "function" ? value.bind(target) : value;
  },
  has(_target, prop) {
    return prop in client();
  },
});

export type DatabaseStatus = {
  /** DATABASE_URL is present. */
  configured: boolean;
  /** A connection was established recently. */
  reachable: boolean;
  /** Human-readable state for the UI. */
  state: "ok" | "not_configured" | "unreachable";
  message: string;
};

const REACHABILITY_TTL_MS = 5_000;
let reachability: { reachable: boolean; at: number } | null = null;

/**
 * Check whether the database can serve queries. Cheap: with no DATABASE_URL it
 * returns immediately without touching Prisma, and a reachable result is reused
 * for a few seconds so a page render does not ping on every request.
 */
export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  if (!hasDatabaseUrl()) {
    return {
      configured: false,
      reachable: false,
      state: "not_configured",
      message: DATABASE_NOT_CONFIGURED_MESSAGE,
    };
  }

  const now = Date.now();
  if (reachability && now - reachability.at < REACHABILITY_TTL_MS) {
    return reachability.reachable ? okStatus() : unreachableStatus();
  }

  let reachable = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    reachable = true;
  } catch {
    reachable = false;
  }
  reachability = { reachable, at: Date.now() };
  return reachable ? okStatus() : unreachableStatus();
}

function okStatus(): DatabaseStatus {
  return { configured: true, reachable: true, state: "ok", message: "Database connected." };
}

function unreachableStatus(): DatabaseStatus {
  return {
    configured: true,
    reachable: false,
    state: "unreachable",
    message:
      "The database is configured but not reachable. Check that PostgreSQL is running and DATABASE_URL is correct.",
  };
}

/** True when the error means "Postgres is missing or down", not a query bug. */
export function isDatabaseUnavailable(error: unknown): boolean {
  if (error instanceof DatabaseUnavailableError) return true;
  if (!error || typeof error !== "object") return false;
  const name = (error as { name?: string }).name;
  if (name === "PrismaClientInitializationError") return true;
  const code = (error as { code?: string }).code;
  if (code === "P1000" || code === "P1001" || code === "P1002" || code === "P1003" || code === "P1010") {
    return true;
  }
  return false;
}

/** Wrap a Prisma call so a missing or down database becomes one typed error. */
export async function withDatabase<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      if (error instanceof DatabaseUnavailableError) throw error;
      throw new DatabaseUnavailableError(
        hasDatabaseUrl() ? "unreachable" : "not_configured",
        hasDatabaseUrl()
          ? "The database is configured but not reachable."
          : DATABASE_NOT_CONFIGURED_MESSAGE,
        { cause: error },
      );
    }
    throw error;
  }
}
