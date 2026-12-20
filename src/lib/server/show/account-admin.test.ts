import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { createAuth } from '#lib/server/create-auth.ts';
import { acts, user } from '#lib/server/db/schema.ts';
import {
	createAccount,
	deleteAccount,
	registerAct,
	resetPassword,
	setRegistrationOpen
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';

const auth = createAuth({
	db,
	secret: 'test-secret-that-is-at-least-32-characters',
	baseURL: 'http://localhost:5173',
	initialAdminEmail: ''
});

async function signIn(email: string, password: string) {
	return auth.api.signInEmail({ body: { email, password } });
}

async function roleOf(userId: string) {
	const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId));
	return row.role;
}

describe('Admin creates accounts', () => {
	it('creates an account that can sign in with the temporary password and holds the chosen role', async () => {
		const { anAdmin } = await import('../../../test/factories.ts');
		const admin = await anAdmin();

		const created = await createAccount(admin, db, {
			name: 'Sub Stitute',
			email: 'sub@example.test',
			password: 'temp-pass-123',
			role: 'staff'
		});

		const session = await signIn('sub@example.test', 'temp-pass-123');
		expect(session.user.id).toBe(created.id);
		expect(await roleOf(created.id)).toBe('staff');
	});

	it('gives no role when none is chosen', async () => {
		const { anAdmin } = await import('../../../test/factories.ts');
		const created = await createAccount(await anAdmin(), db, {
			name: 'Plain',
			email: 'plain@example.test',
			password: 'temp-pass-123'
		});
		expect(await roleOf(created.id)).toBeNull();
	});

	it('rejects a duplicate email and a too-short password', async () => {
		const { anAdmin } = await import('../../../test/factories.ts');
		const admin = await anAdmin();
		const details = { name: 'A', email: 'dup@example.test', password: 'temp-pass-123' };
		await createAccount(admin, db, details);

		await expect(
			createAccount(admin, db, { ...details, email: 'DUP@example.test' })
		).rejects.toMatchObject({ code: 'validation_failure' });
		await expect(
			createAccount(admin, db, { ...details, email: 'c@example.test', password: 'short' })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});

	it('refuses anyone but an Admin', async () => {
		const f = await import('../../../test/factories.ts');
		for (const actor of [
			f.anAnonymousVisitor(),
			await f.aUserWithNoRole(),
			await f.aStaffMember(),
			await f.aJudge()
		]) {
			await expect(
				createAccount(actor, db, { name: 'X', email: 'x@example.test', password: 'temp-pass-123' })
			).rejects.toMatchObject({ code: 'not_permitted' });
		}
	});
});

describe('Admin resets a password', () => {
	it('replaces the password so only the temporary one signs in', async () => {
		const { anAdmin } = await import('../../../test/factories.ts');
		const admin = await anAdmin();
		const { id } = await createAccount(admin, db, {
			name: 'Forgetful',
			email: 'forgetful@example.test',
			password: 'old-password-1'
		});

		await resetPassword(admin, db, { userId: id, password: 'temp-reset-456' });

		await signIn('forgetful@example.test', 'temp-reset-456');
		await expect(signIn('forgetful@example.test', 'old-password-1')).rejects.toThrow();
	});

	it('rejects short passwords, unknown accounts, and non-Admins', async () => {
		const f = await import('../../../test/factories.ts');
		const admin = await f.anAdmin();
		const target = await f.aUserWithNoRole();

		await expect(
			resetPassword(admin, db, { userId: target.userId, password: 'short' })
		).rejects.toMatchObject({ code: 'validation_failure' });
		await expect(
			resetPassword(admin, db, { userId: 'nobody', password: 'temp-reset-456' })
		).rejects.toMatchObject({ code: 'validation_failure' });
		await expect(
			resetPassword(await f.aStaffMember(), db, {
				userId: target.userId,
				password: 'temp-reset-456'
			})
		).rejects.toMatchObject({ code: 'not_permitted' });
	});
});

describe('Admin deletes an account', () => {
	it('withdraws and detaches the owned Act, and its Stage Number is never reused', async () => {
		const f = await import('../../../test/factories.ts');
		const admin = await f.anAdmin();
		await setRegistrationOpen(admin, db, true);
		const owner = await f.aUserWithNoRole();
		const act = await registerAct(owner, db, f.actDetails());

		await deleteAccount(admin, db, { userId: owner.userId });

		const [kept] = await db.select().from(acts).where(eq(acts.id, act.id));
		expect(kept).toMatchObject({
			status: 'withdrawn',
			ownerId: null,
			stageNumber: act.stageNumber
		});
		expect(kept.withdrawnAt).not.toBeNull();
		const [gone] = await db.select().from(user).where(eq(user.id, owner.userId));
		expect(gone).toBeUndefined();

		const next = await registerAct(await f.aUserWithNoRole(), db, f.actDetails());
		expect(next.stageNumber).not.toBe(act.stageNumber);
	});

	it('keeps a Performed Act in the show, detached', async () => {
		const f = await import('../../../test/factories.ts');
		const { act, owner } = await f.anActInState('performed');

		await deleteAccount(await f.anAdmin(), db, { userId: owner.userId });

		const [kept] = await db.select().from(acts).where(eq(acts.id, act.id));
		expect(kept).toMatchObject({ status: 'performed', ownerId: null, withdrawnAt: null });
	});

	it('deletes an account with no Act, and the account can no longer sign in', async () => {
		const f = await import('../../../test/factories.ts');
		const admin = await f.anAdmin();
		const { id } = await createAccount(admin, db, {
			name: 'Gone',
			email: 'gone@example.test',
			password: 'temp-pass-123'
		});

		await deleteAccount(admin, db, { userId: id });

		await expect(signIn('gone@example.test', 'temp-pass-123')).rejects.toThrow();
	});

	it('rejects deleting the last Admin, but allows it when another Admin exists', async () => {
		const f = await import('../../../test/factories.ts');
		const admin = await f.anAdmin();

		await expect(deleteAccount(admin, db, { userId: admin.userId })).rejects.toMatchObject({
			code: 'last_admin'
		});
		expect(await roleOf(admin.userId)).toBe('admin');

		const second = await f.anAdmin();
		await deleteAccount(admin, db, { userId: second.userId });
		await expect(deleteAccount(admin, db, { userId: admin.userId })).rejects.toMatchObject({
			code: 'last_admin'
		});
	});

	it('rejects unknown accounts and non-Admins', async () => {
		const f = await import('../../../test/factories.ts');
		const target = await f.aUserWithNoRole();

		await expect(deleteAccount(await f.anAdmin(), db, { userId: 'nobody' })).rejects.toMatchObject({
			code: 'validation_failure'
		});
		for (const actor of [
			f.anAnonymousVisitor(),
			await f.aUserWithNoRole(),
			await f.aStaffMember(),
			await f.aJudge()
		]) {
			await expect(deleteAccount(actor, db, { userId: target.userId })).rejects.toMatchObject({
				code: 'not_permitted'
			});
		}
		expect(await roleOf(target.userId)).toBeNull();
	});
});

describe('Admin password reset and the sign-in lock', () => {
	it('clears a locked email so the next sign-in with the new password succeeds', async () => {
		const { anAdmin } = await import('../../../test/factories.ts');
		const admin = await anAdmin();
		const { id } = await createAccount(admin, db, {
			name: 'Locked Judge',
			email: 'locked@example.test',
			password: 'temp-pass-123',
			role: 'judge'
		});
		for (let i = 0; i < 5; i++) {
			await expect(signIn('locked@example.test', 'wrong-password-1')).rejects.toThrow();
		}
		await expect(signIn('locked@example.test', 'temp-pass-123')).rejects.toThrow();

		await resetPassword(admin, db, { userId: id, password: 'temp-reset-456' });

		await expect(signIn('locked@example.test', 'temp-reset-456')).resolves.toBeTruthy();
	});
});

describe('account input limits', () => {
	it('accepts name 100, email 254 and password 128, and rejects one more of each', async () => {
		const { anAdmin, longestEmail } = await import('../../../test/factories.ts');
		const admin = await anAdmin();
		const ok = { name: 'n'.repeat(100), email: longestEmail, password: 'p'.repeat(128) };

		const created = await createAccount(admin, db, ok);
		await signIn(longestEmail, ok.password);

		for (const bad of [
			{ name: 'n'.repeat(101) },
			{ email: `x${longestEmail}` },
			{ password: 'p'.repeat(129) }
		]) {
			await expect(
				createAccount(admin, db, { ...ok, email: 'other@example.test', ...bad })
			).rejects.toMatchObject({ code: 'validation_failure' });
		}

		await resetPassword(admin, db, { userId: created.id, password: 'q'.repeat(128) });
		await expect(
			resetPassword(admin, db, { userId: created.id, password: 'q'.repeat(129) })
		).rejects.toMatchObject({ code: 'validation_failure' });
	});
});
