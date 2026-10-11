import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
	export interface ProvidedContext {
		databaseUrl: string;
	}
}

/** Starts one Postgres 17 for the whole run and builds the schema with the real migrations. */
export default async function setup(project: TestProject) {
	const container = await new PostgreSqlContainer('postgres:17-alpine').start();
	const databaseUrl = container.getConnectionUri();

	const client = postgres(databaseUrl, { max: 1, onnotice: () => {} });
	await migrate(drizzle(client), { migrationsFolder: './drizzle' });
	await client.end();

	project.provide('databaseUrl', databaseUrl);

	return async () => {
		await container.stop();
	};
}
