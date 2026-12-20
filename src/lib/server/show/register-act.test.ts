import { beforeEach, describe, expect, it } from 'vitest';
import {
	formatPhone,
	getMyAct,
	moveAct,
	registerAct,
	setRegistrationOpen
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aUserWithNoRole,
	actDetails,
	anAdmin,
	anAnonymousVisitor,
	longestEmail
} from '../../../test/factories.ts';

async function openRegistration() {
	await setRegistrationOpen(await anAdmin(), db, true);
}

describe('registering an Act', () => {
	beforeEach(openRegistration);

	it("creates the Act, with its Performers, as the account holder's Act", async () => {
		const parent = await aUserWithNoRole();

		await registerAct(
			parent,
			db,
			actDetails({
				firstName: 'Jamie',
				lastName: 'Rivera',
				email: 'jamie@example.org',
				phone: '555-123-4567',
				unitType: 'Troop',
				unitNumber: '123',
				council: 'Golden Empire',
				description: 'A juggling act with flaming pins.',
				performers: [
					{ firstName: 'Ava', lastName: 'Chen' },
					{ firstName: 'Ben', lastName: 'Ortiz' }
				]
			})
		);

		expect(await getMyAct(parent, db)).toMatchObject({
			firstName: 'Jamie',
			lastName: 'Rivera',
			email: 'jamie@example.org',
			phone: '5551234567',
			unitType: 'Troop',
			unitNumber: '123',
			council: 'Golden Empire',
			description: 'A juggling act with flaming pins.',
			status: 'registered',
			performers: [
				{ firstName: 'Ava', lastName: 'Chen' },
				{ firstName: 'Ben', lastName: 'Ortiz' }
			]
		});
	});

	it('gives the Act a Stage Number straight away', async () => {
		const performer = await aUserWithNoRole();

		const act = await registerAct(performer, db, actDetails());

		expect(act.stageNumber).toEqual(expect.any(Number));
		expect(await getMyAct(performer, db)).toMatchObject({ stageNumber: act.stageNumber });
	});

	it('shows no Act for an account that has not registered', async () => {
		expect(await getMyAct(await aUserWithNoRole(), db)).toBeNull();
	});

	it('assigns Stage Numbers sequentially', async () => {
		const first = await registerAct(await aUserWithNoRole(), db, actDetails());
		const second = await registerAct(await aUserWithNoRole(), db, actDetails());
		const third = await registerAct(await aUserWithNoRole(), db, actDetails());

		expect([second.stageNumber, third.stageNumber]).toEqual([
			first.stageNumber + 1,
			first.stageNumber + 2
		]);
	});

	it('never reuses a Stage Number, even after the Act withdraws', async () => {
		const owner = await aUserWithNoRole();
		const first = await registerAct(owner, db, actDetails());

		await moveAct(owner, db, first.id, 'withdraw');
		const second = await registerAct(owner, db, actDetails());
		const third = await registerAct(await aUserWithNoRole(), db, actDetails());

		expect([second.stageNumber, third.stageNumber]).toEqual([
			first.stageNumber + 1,
			first.stageNumber + 2
		]);
	});

	it('rejects a second active Act on the same account with "already has an Act"', async () => {
		const performer = await aUserWithNoRole();
		const act = await registerAct(performer, db, actDetails({ firstName: 'First' }));

		await expect(
			registerAct(performer, db, actDetails({ firstName: 'Second' }))
		).rejects.toMatchObject({
			code: 'already_has_act',
			message: expect.stringMatching(/already has an Act/)
		});

		expect(await getMyAct(performer, db)).toMatchObject({
			firstName: 'First',
			stageNumber: act.stageNumber
		});
	});

	it('does not let anonymous visitors register', async () => {
		await expect(registerAct(anAnonymousVisitor(), db, actDetails())).rejects.toMatchObject({
			code: 'not_permitted'
		});
	});
});

describe('registering while Registration Open is off', () => {
	it('is refused as "registration closed"', async () => {
		const performer = await aUserWithNoRole();

		await expect(registerAct(performer, db, actDetails())).rejects.toMatchObject({
			code: 'registration_closed'
		});
		expect(await getMyAct(performer, db)).toBeNull();
	});

	it('works again once an Admin turns Registration Open back on', async () => {
		const performer = await aUserWithNoRole();
		await openRegistration();

		await expect(registerAct(performer, db, actDetails())).resolves.toMatchObject({
			status: 'registered'
		});
	});
});

describe('the Lead Performer’s phone number', () => {
	beforeEach(openRegistration);

	it.each([
		'5551234567',
		'555-123-4567',
		'555.123.4567',
		'(555) 123-4567',
		'555 123 4567',
		'+1 555 123 4567',
		'+1 (555) 123-4567',
		'1-555-123-4567',
		'15551234567',
		'  555 123 4567  '
	])('accepts %j and stores it as 10 digits', async (phone) => {
		const act = await registerAct(await aUserWithNoRole(), db, actDetails({ phone }));

		expect(act.phone).toBe('5551234567');
	});

	it.each(['', '555-1234', '555 123 45678', '+44 20 7946 0958', '2-555-123-4567', '555-CALL-NOW'])(
		'rejects %j as a validation failure',
		async (phone) => {
			await expect(
				registerAct(await aUserWithNoRole(), db, actDetails({ phone }))
			).rejects.toMatchObject({ code: 'validation_failure' });
		}
	);

	it('is displayed as (555) 123-4567', () => {
		expect(formatPhone('5551234567')).toBe('(555) 123-4567');
	});
});

describe('the unit number', () => {
	beforeEach(openRegistration);

	it.each(['Post', 'Crew', 'Ship', 'Troop'] as const)('is required for a %s', async (unitType) => {
		await expect(
			registerAct(await aUserWithNoRole(), db, actDetails({ unitType, unitNumber: '  ' }))
		).rejects.toMatchObject({ code: 'validation_failure', message: 'Enter your unit number.' });
	});

	it('is not needed for Other', async () => {
		const act = await registerAct(
			await aUserWithNoRole(),
			db,
			actDetails({ unitType: 'Other', unitNumber: '' })
		);

		expect(act).toMatchObject({ unitType: 'Other', unitNumber: null });
	});

	it('is kept as text, so unusual unit numbers fit', async () => {
		const act = await registerAct(
			await aUserWithNoRole(),
			db,
			actDetails({ unitType: 'Ship', unitNumber: '0042-B' })
		);

		expect(act.unitNumber).toBe('0042-B');
	});
});

describe('input limits on Act details', () => {
	beforeEach(openRegistration);

	const performer = (n: number) => ({ firstName: `P${n}`, lastName: 'Chen' });
	const limited: [string, (n: number) => Parameters<typeof actDetails>[0], number][] = [
		['Lead Performer first name', (n) => ({ firstName: 'a'.repeat(n) }), 100],
		['Lead Performer last name', (n) => ({ lastName: 'a'.repeat(n) }), 100],
		['Council', (n) => ({ council: 'a'.repeat(n) }), 50],
		['unit number', (n) => ({ unitNumber: '1'.repeat(n) }), 10],
		['description', (n) => ({ description: 'a'.repeat(n) }), 150],
		[
			'Performer first name',
			(n) => ({ performers: [{ firstName: 'a'.repeat(n), lastName: 'Chen' }] }),
			100
		],
		[
			'Performer last name',
			(n) => ({ performers: [{ firstName: 'Ava', lastName: 'a'.repeat(n) }] }),
			100
		]
	];

	it.each(limited)(
		'accepts a %s exactly at its limit and rejects one over',
		async (_, make, max) => {
			await registerAct(await aUserWithNoRole(), db, actDetails(make(max)));
			await expect(
				registerAct(await aUserWithNoRole(), db, actDetails(make(max + 1)))
			).rejects.toMatchObject({ code: 'validation_failure' });
		}
	);

	it('counts length after trimming', async () => {
		const owner = await aUserWithNoRole();
		await registerAct(owner, db, actDetails({ description: `  ${'a'.repeat(150)}  ` }));
		expect((await getMyAct(owner, db))?.description).toBe('a'.repeat(150));
	});

	it('accepts an email of 254 characters and rejects a longer one', async () => {
		await registerAct(await aUserWithNoRole(), db, actDetails({ email: longestEmail }));
		await expect(
			registerAct(await aUserWithNoRole(), db, actDetails({ email: `a${longestEmail}` }))
		).rejects.toMatchObject({ code: 'validation_failure' });
	});

	it('accepts 30 Performers and rejects a 31st', async () => {
		const thirty = Array.from({ length: 30 }, (_, i) => performer(i));
		await registerAct(await aUserWithNoRole(), db, actDetails({ performers: thirty }));
		await expect(
			registerAct(
				await aUserWithNoRole(),
				db,
				actDetails({ performers: [...thirty, performer(30)] })
			)
		).rejects.toMatchObject({ code: 'validation_failure' });
	});
});
