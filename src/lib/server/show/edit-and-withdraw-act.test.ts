import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { acts } from '#lib/server/db/schema.ts';
import {
	editAct,
	getMyAct,
	getMyActView,
	moveAct,
	registerAct,
	setRegistrationOpen
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anActInState,
	anAdmin
} from '../../../test/factories.ts';

async function setOpen(open: boolean) {
	await setRegistrationOpen(await anAdmin(), db, open);
}

async function storedAct(id: string) {
	const [act] = await db.select().from(acts).where(eq(acts.id, id));
	return act;
}

describe('a Lead Performer editing their Act', () => {
	beforeEach(() => setOpen(true));

	it('replaces any part of the Act, including its Performers', async () => {
		const owner = await aUserWithNoRole();
		const act = await registerAct(
			owner,
			db,
			actDetails({ performers: [{ firstName: 'Ava', lastName: 'Chen' }] })
		);

		await editAct(
			owner,
			db,
			act.id,
			actDetails({
				firstName: 'Jamie',
				council: 'Other Council',
				phone: '555 987 6543',
				performers: [
					{ firstName: 'Ben', lastName: 'Ortiz' },
					{ firstName: 'Cy', lastName: 'Diaz' }
				]
			})
		);

		expect(await getMyAct(owner, db)).toMatchObject({
			stageNumber: act.stageNumber,
			firstName: 'Jamie',
			council: 'Other Council',
			phone: '5559876543',
			status: 'registered',
			performers: [
				{ firstName: 'Ben', lastName: 'Ortiz' },
				{ firstName: 'Cy', lastName: 'Diaz' }
			]
		});
	});

	it('applies the same validation as registration', async () => {
		const owner = await aUserWithNoRole();
		const act = await registerAct(owner, db, actDetails());

		await expect(editAct(owner, db, act.id, actDetails({ phone: '123' }))).rejects.toMatchObject({
			code: 'validation_failure'
		});
	});

	it("can't edit another user's Act", async () => {
		const { act } = await anActInState('registered');
		const stranger = await aUserWithNoRole();

		await expect(
			editAct(stranger, db, act.id, actDetails({ firstName: 'Mallory' }))
		).rejects.toMatchObject({ code: 'not_permitted' });
		expect((await storedAct(act.id)).firstName).toBe('Sam');
	});

	it.each(['checked_in', 'performed', 'withdrawn'] as const)(
		'is blocked as "Act locked" once the Act is %s',
		async (status) => {
			const { act, owner } = await anActInState(status);

			await expect(editAct(owner, db, act.id, actDetails())).rejects.toMatchObject({
				code: 'act_locked'
			});
		}
	);

	it('still works while Registration Open is off', async () => {
		const { act, owner } = await anActInState('registered');
		await setOpen(false);

		await editAct(owner, db, act.id, actDetails({ firstName: 'Fixed' }));

		expect((await getMyActView(owner, db))?.firstName).toBe('Fixed');
	});

	it('is still blocked as "Act locked" after Check-In while Registration Open is off', async () => {
		const { act, owner } = await anActInState('checked_in');
		await setOpen(false);

		await expect(editAct(owner, db, act.id, actDetails())).rejects.toMatchObject({
			code: 'act_locked'
		});
	});
});

describe('a Lead Performer withdrawing their Act', () => {
	beforeEach(() => setOpen(true));

	it('marks it Withdrawn with the time, and the account then has no current Act', async () => {
		const { act, owner } = await anActInState('registered');

		await moveAct(owner, db, act.id, 'withdraw');

		const stored = await storedAct(act.id);
		expect(stored.status).toBe('withdrawn');
		expect(stored.withdrawnAt).toBeInstanceOf(Date);
		expect(await getMyAct(owner, db)).toBeNull();
	});

	it("can't withdraw another user's Act", async () => {
		const { act } = await anActInState('registered');

		await expect(moveAct(await aUserWithNoRole(), db, act.id, 'withdraw')).rejects.toMatchObject({
			code: 'not_permitted'
		});
		expect((await storedAct(act.id)).status).toBe('registered');
	});

	it.each(['checked_in', 'performed', 'withdrawn'] as const)(
		'is blocked as "Act locked" once the Act is %s',
		async (status) => {
			const { act, owner } = await anActInState(status);

			await expect(moveAct(owner, db, act.id, 'withdraw')).rejects.toMatchObject({
				code: 'act_locked'
			});
			expect((await storedAct(act.id)).status).toBe(status);
		}
	);

	it('still works while Registration Open is off', async () => {
		const { act, owner } = await anActInState('registered');
		await setOpen(false);

		await moveAct(owner, db, act.id, 'withdraw');

		expect(await getMyActView(owner, db)).toBeNull();
	});

	it('is still blocked as "Act locked" after Check-In while Registration Open is off', async () => {
		const { act, owner } = await anActInState('checked_in');
		await setOpen(false);

		await expect(moveAct(owner, db, act.id, 'withdraw')).rejects.toMatchObject({
			code: 'act_locked'
		});
	});

	it('lets the account register a new Act with a new, higher Stage Number', async () => {
		const owner = await aUserWithNoRole();
		const first = await registerAct(owner, db, actDetails());
		await moveAct(owner, db, first.id, 'withdraw');

		const second = await registerAct(owner, db, actDetails());

		expect(second.stageNumber).toBeGreaterThan(first.stageNumber);
		expect((await storedAct(first.id)).stageNumber).toBe(first.stageNumber);
	});
});

describe('an Admin editing and withdrawing any Act', () => {
	it.each(['registered', 'checked_in', 'performed', 'withdrawn'] as const)(
		'can edit a %s Act even with Registration Open off',
		async (status) => {
			await setOpen(false);
			const { act } = await anActInState(status);

			await editAct(await anAdmin(), db, act.id, actDetails({ firstName: 'Fixed' }));

			const stored = await storedAct(act.id);
			expect(stored.firstName).toBe('Fixed');
			expect(stored.status).toBe(status);
		}
	);

	it.each(['registered', 'checked_in', 'performed'] as const)(
		'can withdraw a %s Act even with Registration Open off',
		async (status) => {
			await setOpen(false);
			const { act } = await anActInState(status);

			await moveAct(await anAdmin(), db, act.id, 'withdraw');

			const stored = await storedAct(act.id);
			expect(stored.status).toBe('withdrawn');
			expect(stored.withdrawnAt).toBeInstanceOf(Date);
		}
	);

	it('leaves an already Withdrawn Act as it was when withdrawing again', async () => {
		const { act } = await anActInState('withdrawn');
		const before = await storedAct(act.id);

		await moveAct(await anAdmin(), db, act.id, 'withdraw');

		expect((await storedAct(act.id)).withdrawnAt).toEqual(before.withdrawnAt);
	});
});

describe('Staff', () => {
	it("can't edit or withdraw an Act they don't own", async () => {
		await setOpen(true);
		const { act } = await anActInState('registered');
		const staff = await aStaffMember();

		await expect(editAct(staff, db, act.id, actDetails())).rejects.toMatchObject({
			code: 'not_permitted'
		});
		await expect(moveAct(staff, db, act.id, 'withdraw')).rejects.toMatchObject({
			code: 'not_permitted'
		});
	});
});

describe('input limits when editing an Act', () => {
	beforeEach(() => setOpen(true));

	it('rejects an over-limit field and a 31st Performer, and accepts values at the limits', async () => {
		const owner = await aUserWithNoRole();
		const act = await registerAct(owner, db, actDetails());
		const performers = (n: number) =>
			Array.from({ length: n }, (_, i) => ({ firstName: `P${i}`, lastName: 'Chen' }));

		await editAct(
			await anAdmin(),
			db,
			act.id,
			actDetails({
				council: 'a'.repeat(50),
				description: 'a'.repeat(150),
				performers: performers(30)
			})
		);
		for (const over of [
			{ council: 'a'.repeat(51) },
			{ description: 'a'.repeat(151) },
			{ performers: performers(31) }
		]) {
			await expect(editAct(await anAdmin(), db, act.id, actDetails(over))).rejects.toMatchObject({
				code: 'validation_failure'
			});
		}
	});
});
