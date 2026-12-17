import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.ts';

export function createDb(url: string) {
	// Neon's pooler runs in transaction mode and can't hold prepared statements; keep each serverless
	// instance's share of the pool small.
	const client = postgres(url, { prepare: false, max: 3 });
	return drizzle(client, { schema });
}

export type Db = ReturnType<typeof createDb>;

/** The handle a `db.transaction` callback receives. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** True for the Postgres error raised when the named unique constraint or index is violated. */
export function isUniqueViolation(e: unknown, constraint: string): boolean {
	for (let error = e; error instanceof Error; error = error.cause) {
		const pg = error as Error & { code?: string; constraint_name?: string };
		if (pg.code === '23505' && pg.constraint_name === constraint) return true;
	}
	return false;
}
