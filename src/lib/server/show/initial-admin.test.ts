import { describe, expect, it } from 'vitest';
import { createAuth, type Auth } from '#lib/server/create-auth.ts';
import { deleteAccount, resolveActor } from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import { anAdmin } from '../../../test/factories.ts';

function authWithInitialAdmin(initialAdminEmail: string) {
	return createAuth({
		db,
		secret: 'test-secret-that-is-at-least-32-characters',
		baseURL: 'http://localhost:5173',
		initialAdminEmail
	});
}

async function signUp(auth: Auth, email: string) {
	const { user } = await auth.api.signUpEmail({
		body: { name: 'Sam Admin', email, password: 'correct-horse-battery' }
	});
	return resolveActor(db, user.id);
}

describe('INITIAL_ADMIN_EMAIL promotion', () => {
	it('makes the account that signs up with the initial admin email an Admin', async () => {
		const auth = authWithInitialAdmin('first-admin@example.org');

		const actor = await signUp(auth, 'first-admin@example.org');

		expect(actor).toMatchObject({ kind: 'user', role: 'admin' });
	});

	it('matches the email case-insensitively', async () => {
		const auth = authWithInitialAdmin('First-Admin@Example.ORG');

		const actor = await signUp(auth, 'FIRST-ADMIN@example.org');

		expect(actor).toMatchObject({ kind: 'user', role: 'admin' });
	});

	it('gives every other account no role', async () => {
		const auth = authWithInitialAdmin('first-admin@example.org');

		const actor = await signUp(auth, 'parent@example.org');

		expect(actor).toMatchObject({ kind: 'user', role: null });
	});

	it('promotes nobody when no initial admin email is configured', async () => {
		const auth = authWithInitialAdmin('');

		const actor = await signUp(auth, 'first-admin@example.org');

		expect(actor).toMatchObject({ kind: 'user', role: null });
	});

	it('gives no role once any Admin exists', async () => {
		await anAdmin();
		const auth = authWithInitialAdmin('first-admin@example.org');

		const actor = await signUp(auth, 'first-admin@example.org');

		expect(actor).toMatchObject({ kind: 'user', role: null });
	});

	it('gives no role after the original Admin is deleted while another Admin exists', async () => {
		const auth = authWithInitialAdmin('first-admin@example.org');
		const original = await signUp(auth, 'first-admin@example.org');
		const other = await anAdmin();
		if (original.kind !== 'user') throw new Error('expected a signed-in account');
		await deleteAccount(other, db, { userId: original.userId });

		const reclaimed = await signUp(auth, 'first-admin@example.org');

		expect(reclaimed).toMatchObject({ kind: 'user', role: null });
	});

	it('ignores a role supplied by the client at sign-up', async () => {
		const auth = authWithInitialAdmin('first-admin@example.org');

		const signUpWithRole = auth.api.signUpEmail({
			body: {
				name: 'Sneaky',
				email: 'sneaky@example.org',
				password: 'correct-horse-battery',
				// @ts-expect-error role is not an input field
				role: 'admin'
			}
		});

		await expect(signUpWithRole).rejects.toThrow(/role/);
	});
});
