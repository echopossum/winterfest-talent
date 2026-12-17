// Build step: fail when the target database is missing a migration. Read-only; never migrates.
import { checkMigrations, migrationCheckTarget } from '../src/lib/server/db/migration-check.ts';

const target = migrationCheckTarget(process.env);

// Only Vercel deploys are checked; local builds and verify skip it.
if (target.action === 'skip') {
	console.log('Migration check skipped: not a production or preview deploy.');
	process.exit(0);
}
if (target.action === 'fail') {
	console.error(target.message);
	process.exit(1);
}

const result = await checkMigrations(target.url);
if (result.upToDate) {
	console.log(`Migration check: ${target.environment} database is up to date.`);
} else {
	console.error(
		`Missing migrations: ${result.missing.join(', ')}\nRun \`npm run db:migrate\` against the ${target.environment} database first.`
	);
	process.exit(1);
}
