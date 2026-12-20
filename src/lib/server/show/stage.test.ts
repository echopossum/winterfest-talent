import { beforeEach, describe, expect, it } from 'vitest';
import { moveAct, registerAct, setRegistrationOpen } from '#lib/server/show/index.ts';
import { readStage } from '#lib/server/show/stage.ts';
import { db } from '../../../test/db.ts';
import { aStaffMember, aUserWithNoRole, actDetails, anAdmin } from '../../../test/factories.ts';

beforeEach(async () => {
	await setRegistrationOpen(await anAdmin(), db, true);
});

async function aCheckedInAct(at: string) {
	const act = await registerAct(await aUserWithNoRole(), db, actDetails());
	await moveAct(await aStaffMember(), db, act.id, 'checkIn', { now: new Date(at) });
	return act;
}

describe('the stage', () => {
	it('is empty when nobody has been Checked In', async () => {
		expect(await readStage(db)).toEqual({
			onStage: null,
			runningOrder: [],
			justPerformed: null,
			performed: []
		});
	});

	it('reads the whole Running Order with the On Stage Act at its top', async () => {
		const first = await aCheckedInAct('2026-11-01T10:00:00Z');
		const second = await aCheckedInAct('2026-11-01T10:05:00Z');
		const third = await aCheckedInAct('2026-11-01T10:10:00Z');

		const stage = await readStage(db);

		expect(stage.onStage?.id).toBe(first.id);
		expect(stage.runningOrder.map((a) => a.id)).toEqual([first.id, second.id, third.id]);
	});
});
