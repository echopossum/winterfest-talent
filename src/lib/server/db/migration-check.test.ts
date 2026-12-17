import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { describe, expect, inject, it } from 'vitest';
import { checkMigrations, migrationCheckTarget } from './migration-check.ts';

const journalTags: string[] = JSON.parse(
	readFileSync('./drizzle/meta/_journal.json', 'utf8')
).entries.map((e: { tag: string }) => e.tag);

async function freshDatabase(): Promise<string> {
	const admin = postgres(inject('databaseUrl'), { max: 1 });
	const name = `check_${Math.random().toString(36).slice(2)}`;
	await admin.unsafe(`create database ${name}`);
	await admin.end();
	const url = new URL(inject('databaseUrl'));
	url.pathname = `/${name}`;
	return url.toString();
}

async function migrateWith(url: string, folder: string) {
	const client = postgres(url, { max: 1, onnotice: () => {} });
	await migrate(drizzle(client), { migrationsFolder: folder });
	await client.end();
}

/** A copy of the migrations folder without its latest migration. */
function foldersWithoutLatest(): string {
	const folder = mkdtempSync(join(tmpdir(), 'migrations-'));
	cpSync('./drizzle', folder, { recursive: true });
	const path = join(folder, 'meta/_journal.json');
	const journal = JSON.parse(readFileSync(path, 'utf8'));
	journal.entries.pop();
	writeFileSync(path, JSON.stringify(journal));
	return folder;
}

async function snapshot(url: string) {
	const client = postgres(url, { max: 1 });
	const rows = await client`select table_schema, table_name from information_schema.tables
		where table_schema in ('public', 'drizzle') order by 1, 2`;
	const applied = await client`select hash from drizzle.__drizzle_migrations order by id`.catch(
		() => []
	);
	await client.end();
	return { rows: [...rows], applied: [...applied] };
}

describe('checkMigrations', () => {
	it('reports up to date for a fully migrated database', async () => {
		const url = await freshDatabase();
		await migrateWith(url, './drizzle');
		expect(await checkMigrations(url)).toEqual({ upToDate: true });
	});

	it('names the latest migration when it is missing', async () => {
		const url = await freshDatabase();
		await migrateWith(url, foldersWithoutLatest());
		expect(await checkMigrations(url)).toEqual({
			upToDate: false,
			missing: [journalTags.at(-1)]
		});
	});

	it('reports every migration missing for an empty database', async () => {
		const url = await freshDatabase();
		expect(await checkMigrations(url)).toEqual({ upToDate: false, missing: journalTags });
	});

	it('never changes the database it checks', async () => {
		const empty = await freshDatabase();
		const partial = await freshDatabase();
		await migrateWith(partial, foldersWithoutLatest());
		const before = [await snapshot(empty), await snapshot(partial)];
		await checkMigrations(empty);
		await checkMigrations(partial);
		expect([await snapshot(empty), await snapshot(partial)]).toEqual(before);
	});
});

describe('migrationCheckTarget', () => {
	it('skips builds outside Vercel, such as local builds and verify', () => {
		expect(migrationCheckTarget({})).toEqual({ action: 'skip' });
		expect(migrationCheckTarget({ DATABASE_URL_UNPOOLED: 'postgres://x' })).toEqual({
			action: 'skip'
		});
	});

	it('checks production and preview deploys against the unpooled database', () => {
		for (const VERCEL_ENV of ['production', 'preview']) {
			expect(migrationCheckTarget({ VERCEL_ENV, DATABASE_URL_UNPOOLED: 'postgres://x' })).toEqual({
				action: 'check',
				environment: VERCEL_ENV,
				url: 'postgres://x'
			});
		}
	});

	it('fails a production or preview deploy that has no unpooled database URL', () => {
		for (const VERCEL_ENV of ['production', 'preview']) {
			const target = migrationCheckTarget({ VERCEL_ENV });
			expect(target).toMatchObject({ action: 'fail' });
			expect(target).toHaveProperty('message', expect.stringContaining('DATABASE_URL_UNPOOLED'));
		}
	});

	it('skips other Vercel environments such as development', () => {
		expect(migrationCheckTarget({ VERCEL_ENV: 'development' })).toEqual({ action: 'skip' });
	});
});
