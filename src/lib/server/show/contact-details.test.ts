import { describe, expect, it } from 'vitest';
import {
	getBackstage,
	listRunningOrder,
	listScorableActs,
	moveAct,
	registerAct,
	searchCheckIn,
	setRegistrationOpen
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anAdmin
} from '../../../test/factories.ts';

const staffActFields = [
	'checkedInAt',
	'council',
	'description',
	'firstName',
	'id',
	'lastName',
	'performedAt',
	'performers',
	'queuedAt',
	'stageNumber',
	'status',
	'unitNumber',
	'unitType'
];

/** Fields an Act view may carry beyond the allowlist because the page needs them. */
function expectStaffJudgeView(act: object, extra: string[] = []) {
	expect(Object.keys(act).sort()).toEqual([...staffActFields, ...extra].sort());
}

async function aPerformedAndCheckedInAct() {
	await setRegistrationOpen(await anAdmin(), db, true);
	const staff = await aStaffMember();
	const register = async (firstName: string) =>
		registerAct(
			await aUserWithNoRole(),
			db,
			actDetails({
				firstName,
				description: 'Juggling',
				performers: [{ firstName: 'Pat', lastName: 'Pal' }]
			})
		);
	const performed = await register('Done');
	const onStage = await register('Now');
	const waiting = await register('Wait');
	const registered = await register('Reg');
	await moveAct(staff, db, performed.id, 'checkIn');
	await moveAct(staff, db, performed.id, 'markPerformed');
	await moveAct(staff, db, onStage.id, 'checkIn');
	await moveAct(staff, db, waiting.id, 'checkIn');
	return { staff, performed, onStage, waiting, registered };
}

describe('Contact Details stay Admin-only', () => {
	it('Check-In search returns only the Staff/Judge Act fields', async () => {
		const { staff, registered } = await aPerformedAndCheckedInAct();

		const results = await searchCheckIn(staff, db, { query: 'Reg' });

		expect(results).toHaveLength(1);
		expectStaffJudgeView(results[0]);
		expect(results[0]).toMatchObject({
			id: registered.id,
			stageNumber: registered.stageNumber,
			status: 'registered',
			firstName: 'Reg',
			lastName: 'Scout',
			unitType: 'Post',
			unitNumber: '224',
			council: 'Golden Empire',
			description: 'Juggling',
			performers: [{ firstName: 'Pat', lastName: 'Pal' }]
		});
	});

	it('the Running Order returns only the Staff/Judge Act fields and the position', async () => {
		const { staff } = await aPerformedAndCheckedInAct();

		const order = await listRunningOrder(staff, db);

		expect(order.map((a) => a.position)).toEqual([1, 2]);
		for (const act of order) expectStaffJudgeView(act, ['position']);
		expect(order[0].checkedInAt).toBeInstanceOf(Date);
		expect(order[0].queuedAt).toBeInstanceOf(Date);
	});

	it('Backstage returns only the Staff/Judge Act fields for every Act it shows', async () => {
		const { staff, onStage, performed } = await aPerformedAndCheckedInAct();

		const backstage = await getBackstage(staff, db);

		expect(backstage.onStage?.id).toBe(onStage.id);
		expect(backstage.recentlyPerformed.map((a) => a.id)).toEqual([performed.id]);
		expectStaffJudgeView(backstage.onStage!, ['position']);
		for (const act of backstage.next) expectStaffJudgeView(act, ['position']);
		for (const act of backstage.recentlyPerformed) expectStaffJudgeView(act);
		expect(backstage.recentlyPerformed[0].performedAt).toBeInstanceOf(Date);
	});

	it("a Judge's scorable Acts return only the Staff/Judge Act fields", async () => {
		const { onStage } = await aPerformedAndCheckedInAct();

		const { acts } = await listScorableActs(await aJudge(), db);

		expect(acts.map((a) => a.id)).toContain(onStage.id);
		for (const act of acts) expectStaffJudgeView(act);
	});
});
