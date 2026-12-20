import { beforeEach, describe, expect, it } from 'vitest';
import { createAuth } from '#lib/server/create-auth.ts';
import { db } from '../../test/db.ts';

const MINUTE = 60_000;
const PASSWORD = 'correct-horse-battery';

let clock = new Date('2027-03-01T12:00:00Z');
const auth = createAuth({
	db,
	secret: 'test-secret-that-is-at-least-32-characters',
	baseURL: 'http://localhost:5173',
	initialAdminEmail: '',
	now: () => clock
});

function advance(ms: number) {
	clock = new Date(clock.getTime() + ms);
}

function signIn(email: string, password: string) {
	return auth.api.signInEmail({ body: { email, password } });
}

async function failTimes(email: string, times: number) {
	for (let i = 0; i < times; i++) {
		await expect(signIn(email, 'wrong-password-1')).rejects.toThrow();
	}
}

async function signUp(email: string) {
	await auth.api.signUpEmail({ body: { name: 'Pat Judge', email, password: PASSWORD } });
}

async function errorOf(promise: Promise<unknown>) {
	try {
		await promise;
	} catch (error) {
		return error as { message: string; status: string };
	}
	throw new Error('expected a rejection');
}

beforeEach(() => {
	clock = new Date('2027-03-01T12:00:00Z');
});

describe('sign-in lock', () => {
	it('locks the email after five wrong passwords, with the same error as a wrong password', async () => {
		await signUp('pat@example.test');
		const wrong = await errorOf(signIn('pat@example.test', 'wrong-password-1'));
		await failTimes('pat@example.test', 4);

		const locked = await errorOf(signIn('pat@example.test', PASSWORD));

		expect(locked.message).toBe(wrong.message);
		expect(locked.status).toBe(wrong.status);
	});

	it('clears the count on a successful sign-in', async () => {
		await signUp('pat@example.test');
		await failTimes('pat@example.test', 4);
		await signIn('pat@example.test', PASSWORD);

		await failTimes('pat@example.test', 4);

		await expect(signIn('pat@example.test', PASSWORD)).resolves.toBeTruthy();
	});

	it('unlocks 15 minutes after the fifth failure', async () => {
		await signUp('pat@example.test');
		await failTimes('pat@example.test', 5);

		advance(15 * MINUTE - 1);
		await expect(signIn('pat@example.test', PASSWORD)).rejects.toThrow();

		advance(1);
		await expect(signIn('pat@example.test', PASSWORD)).resolves.toBeTruthy();
	});

	it("doesn't count failures older than the 15-minute window", async () => {
		await signUp('pat@example.test');
		await failTimes('pat@example.test', 4);

		advance(15 * MINUTE);
		await failTimes('pat@example.test', 4);

		await expect(signIn('pat@example.test', PASSWORD)).resolves.toBeTruthy();
	});

	it("doesn't create separate counts for email case and surrounding spaces", async () => {
		await signUp('pat@example.test');
		await failTimes('pat@example.test', 2);
		await failTimes('PAT@Example.test', 2);
		await failTimes('pat@example.test', 1);

		await expect(signIn('pat@example.test', PASSWORD)).rejects.toThrow();
	});

	it("doesn't lock other emails", async () => {
		await signUp('pat@example.test');
		await signUp('sam@example.test');
		await failTimes('pat@example.test', 5);

		await expect(signIn('sam@example.test', PASSWORD)).resolves.toBeTruthy();
	});

	it('locks an email that has no account, so the lock reveals nothing', async () => {
		await failTimes('nobody@example.test', 5);
		await signUp('nobody@example.test');

		await expect(signIn('nobody@example.test', PASSWORD)).rejects.toThrow();
	});
});
