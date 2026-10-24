import { beforeEach, describe, expect, it } from 'vitest';
import {
	moveAct,
	projectorView,
	registerAct,
	setRegistrationOpen,
	type ActDetailsInput
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

beforeEach(async () => {
	await setRegistrationOpen(await anAdmin(), db, true);
});

async function aCheckedInAct(overrides: Partial<ActDetailsInput> = {}) {
	const act = await registerAct(await aUserWithNoRole(), db, actDetails(overrides));
	await moveAct(await aStaffMember(), db, act.id, 'checkIn');
	return act;
}

describe('the Projector View', () => {
	it('is empty when nobody is Checked In', async () => {
		expect(await projectorView(anAnonymousVisitor(), db)).toEqual({
			onStage: null,
			next: [],
			more: 0
		});
	});

	it('shows only Stage Number, first name with last initial, and Unit, in Running Order', async () => {
		const first = await aCheckedInAct({
			firstName: 'Jamie',
			lastName: 'Rivera',
			unitType: 'Troop',
			unitNumber: '123',
			email: 'secret@example.test',
			description: 'private blurb',
			performers: [{ firstName: 'Pat', lastName: 'Hidden' }]
		});
		const second = await aCheckedInAct({ firstName: 'Alex', lastName: 'Zhang' });

		const view = await projectorView(anAnonymousVisitor(), db);

		expect(view.onStage).toStrictEqual({
			stageNumber: first.stageNumber,
			name: 'Jamie R.',
			unit: 'Troop 123'
		});
		expect(view.next).toStrictEqual([
			{ stageNumber: second.stageNumber, name: 'Alex Z.', unit: 'Post 224' }
		]);
		expect(view.more).toBe(0);
	});

	it('omits the Unit for unit type Other', async () => {
		await aCheckedInAct({ unitType: 'Other', unitNumber: '9' });

		expect((await projectorView(anAnonymousVisitor(), db)).onStage?.unit).toBeNull();
	});

	it('shows the next 10 Acts and counts the rest', async () => {
		for (let i = 0; i < 13; i++) await aCheckedInAct();

		const view = await projectorView(anAnonymousVisitor(), db);

		expect(view.onStage).not.toBeNull();
		expect(view.next).toHaveLength(10);
		expect(view.more).toBe(2);
	});
});
