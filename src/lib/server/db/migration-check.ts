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

export type MigrationCheckTarget =
	| { action: 'skip' }
	| { action: 'fail'; message: string }
	| { action: 'check'; environment: string; url: string };

/**
 * What the build should do about migrations. Local builds and verify (no `VERCEL_ENV`) skip the
 * check; a production or preview deploy must be checked, so a missing database URL fails the build
 * instead of silently skipping.
 */
export function migrationCheckTarget(env: {
	VERCEL_ENV?: string;
	DATABASE_URL_UNPOOLED?: string;
}): MigrationCheckTarget {
	const environment = env.VERCEL_ENV;
	if (environment !== 'production' && environment !== 'preview') return { action: 'skip' };
	if (!env.DATABASE_URL_UNPOOLED) {
		return {
			action: 'fail',
			message: `Migration check failed: DATABASE_URL_UNPOOLED is not set for this ${environment} deploy, so migrations can't be verified. Set it in the Vercel project settings.`
		};
	}
	return { action: 'check', environment, url: env.DATABASE_URL_UNPOOLED };
}
