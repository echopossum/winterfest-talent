import { describe, expect, it } from 'vitest';
import { isRegistrationOpen, setRegistrationOpen } from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

describe('Registration Open', () => {
	it('is off on a fresh deployment', async () => {
		expect(await isRegistrationOpen(db)).toBe(false);
	});

	it('can be turned on and off again by an Admin', async () => {
		const admin = await anAdmin();

		await setRegistrationOpen(admin, db, true);
		expect(await isRegistrationOpen(db)).toBe(true);

		await setRegistrationOpen(admin, db, false);
		expect(await isRegistrationOpen(db)).toBe(false);
	});

	it('can be set only by an Admin', async () => {
		const others = [
			anAnonymousVisitor(),
			await aUserWithNoRole(),
			await aStaffMember(),
			await aJudge()
		];

		for (const actor of others) {
			await expect(setRegistrationOpen(actor, db, true)).rejects.toMatchObject({
				code: 'not_permitted'
			});
		}
		expect(await isRegistrationOpen(db)).toBe(false);
	});
});
