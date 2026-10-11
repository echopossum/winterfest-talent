import { afterAll, beforeEach } from 'vitest';
import { db, resetDatabase } from './db.ts';

beforeEach(async () => {
	await resetDatabase();
});

afterAll(async () => {
	await db.$client.end();
});
