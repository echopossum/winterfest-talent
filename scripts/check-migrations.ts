// Build step: fail when the target database is missing a migration. Read-only; never migrates.
import { checkMigrations } from '../src/lib/server/db/migration-check.ts';

const url = process.env.DATABASE_URL_UNPOOLED;
const environment = process.env.VERCEL_ENV;

// Only deploys with a target database configured are checked; local builds and verify skip it.
if (!url || (environment !== 'production' && environment !== 'preview')) {
	console.log('Migration check skipped: no target database configured.');
	process.exit(0);
}

const result = await checkMigrations(url);
if (result.upToDate) {
	console.log(`Migration check: ${environment} database is up to date.`);
} else {
	console.error(
		`Missing migrations: ${result.missing.join(', ')}\nRun \`npm run db:migrate\` against the ${environment} database first.`
	);
	process.exit(1);
}
