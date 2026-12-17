import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postgres from 'postgres';

export type MigrationCheck = { upToDate: true } | { upToDate: false; missing: string[] };

/**
 * Reports whether every migration in the Drizzle journal is recorded as applied in the database.
 * Read-only: it only selects from Drizzle's bookkeeping table and never applies anything.
 */
export async function checkMigrations(
	databaseUrl: string,
	migrationsFolder = './drizzle'
): Promise<MigrationCheck> {
	const journal = JSON.parse(
		readFileSync(join(migrationsFolder, 'meta/_journal.json'), 'utf8')
	) as {
		entries: { tag: string }[];
	};
	const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });
	try {
		// Drizzle records each applied migration by the SHA-256 of its SQL file.
		const [{ exists }] = await sql<{ exists: boolean }[]>`
			select to_regclass('drizzle.__drizzle_migrations') is not null as exists`;
		const applied = new Set<string>(
			exists
				? (await sql<{ hash: string }[]>`select hash from drizzle.__drizzle_migrations`).map(
						(row) => row.hash
					)
				: []
		);
		const missing = journal.entries
			.filter((entry) => {
				const text = readFileSync(join(migrationsFolder, `${entry.tag}.sql`), 'utf8');
				return !applied.has(createHash('sha256').update(text).digest('hex'));
			})
			.map((entry) => entry.tag);
		return missing.length === 0 ? { upToDate: true } : { upToDate: false, missing };
	} finally {
		await sql.end();
	}
}
