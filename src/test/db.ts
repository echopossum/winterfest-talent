import { sql } from 'drizzle-orm';
import { inject } from 'vitest';
import { createDb } from '#lib/server/db/client.ts';

export const db = createDb(inject('databaseUrl'));

/** Empties every application table, leaving the migrated schema in place. */
export async function resetDatabase() {
	const tables = await db.execute<{ tablename: string }>(
		sql`select tablename from pg_tables where schemaname = 'public'`
	);
	if (tables.length === 0) return;

	const names = tables.map(({ tablename }) => `"public"."${tablename}"`).join(', ');
	await db.execute(sql.raw(`truncate table ${names} restart identity cascade`));
}
