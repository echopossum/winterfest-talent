import { describe, expect, it } from 'vitest';
import {
	getAdminActView,
	getBackstage,
	getMyActView,
	getResults,
	listAllActs,
	listMediaLinks,
	listRunningOrder,
	listScorableActs,
	moveAct,
	projectorView,
	registerAct,
	searchCheckIn,
	setRegistrationOpen,
	type Actor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	actDetails,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

const showDayFields = [
	'checkedInAt',
	'council',
	'description',
	'firstName',
	'id',
	'lastName',
	'performers',
	'stageNumber',
	'status',
	'unitNumber',
	'unitType'
];

const ownerFields = [
	'council',
	'description',
	'email',
	'firstName',
	'id',
	'lastName',
	'lock',
	'mediaLink',
	'mediaLinkChangedAt',
	'performers',
	'phone',
	'stageNumber',
	'status',
	'unitNumber',
	'unitType'
];

// Every Act field except the owning account's id (`ownerId`), plus Performers and the Restore outcome.
const adminFields = [
	'checkedInAt',
	'council',
	'createdAt',
	'description',
	'email',
	'firstName',
	'id',
	'lastName',
	'mediaLink',
	'mediaLinkChangedAt',
	'onStage',
	'performedAt',
	'performers',
	'phone',
	'queuedAt',
	'restoreOutcome',
	'stageNumber',
	'status',
	'unitNumber',
	'unitType',
	'updatedAt',
	'withdrawnAt'
];

const mediaLinkFields = [
	'actId',
	'changedAt',
	'council',
	'leadPerformer',
	'mediaLink',
	'stageNumber',
	'unit'
];

const resultFields = [
	'actScore',
	'contact',
	'firstName',
	'id',
	'lastName',
	'rank',
	'scorecardCount',
	'short',
	'stageNumber',
	'tied'
];

/** An owner with a Registered Act, plus a Performed Act, an On Stage Act and a waiting Act, all with a Media Link. */
async function aShow() {
	await setRegistrationOpen(await anAdmin(), db, true);
	const staff = await aStaffMember();
	const owner = await aUserWithNoRole();
	const register = async (who: Actor, firstName: string) =>
		registerAct(
			who,
			db,
			actDetails({
				firstName,
				description: 'Juggling',
				mediaLink: 'https://example.test/song',
				performers: [{ firstName: 'Pat', lastName: 'Pal' }]
			})
		);
	const registered = await register(owner, 'Reg');
	const performed = await register(await aUserWithNoRole(), 'Done');
	const onStage = await register(await aUserWithNoRole(), 'Now');
	const waiting = await register(await aUserWithNoRole(), 'Wait');
	await moveAct(staff, db, performed.id, 'checkIn');
	await moveAct(staff, db, performed.id, 'markPerformed');
	await moveAct(staff, db, onStage.id, 'checkIn');
	await moveAct(staff, db, waiting.id, 'checkIn');
	return { staff, owner, registered };
}

const single = <T extends object>(x: T | null) => [x!];

describe('what each audience sees of an Act', () => {
	// One row per operation that returns an Act: the exact field set it returns per Act.
	// Contact Details, the owning account and the Media Link appear only where allowed.
	const table: {
		operation: string;
		fields: string[];
		read: (show: Awaited<ReturnType<typeof aShow>>) => Promise<object[]>;
	}[] = [
		{
			operation: "the Owner's Act (Contact Details and Media Link, no owning account)",
			fields: ownerFields,
			read: async ({ owner }) => single(await getMyActView(owner, db))
		},
		{
			operation: 'the Admin Acts list (Contact Details and Media Link, no owning account)',
			fields: adminFields,
			read: async () => listAllActs(await anAdmin(), db, { query: '' })
		},
		{
			operation: 'the Admin single-Act read (Contact Details and Media Link, no owning account)',
			fields: adminFields,
			read: async ({ registered }) =>
				single(await getAdminActView(await anAdmin(), db, registered.id))
		},
		{
			operation: 'Check-In search (no Contact Details, owning account or Media Link)',
			fields: showDayFields,
			read: async ({ staff }) => searchCheckIn(staff, db, { query: 'Reg' })
		},
		{
			operation: 'the Running Order (no Contact Details, owning account or Media Link)',
			fields: [...showDayFields, 'position'],
			read: async ({ staff }) => listRunningOrder(staff, db)
		},
		{
			operation: 'Backstage (no Contact Details, owning account or Media Link)',
			fields: [...showDayFields, 'position'],
			read: async ({ staff }) => {
				const { onStage, next } = await getBackstage(staff, db);
				return [onStage!, ...next];
			}
		},
		{
			operation: 'Backstage recently Performed (no Contact Details, owning account or Media Link)',
			fields: showDayFields,
			read: async ({ staff }) => (await getBackstage(staff, db)).recentlyPerformed
		},
		{
			operation: "a Judge's scorable Acts (no Contact Details, owning account or Media Link)",
			fields: showDayFields,
			read: async () => (await listScorableActs(await aJudge(), db)).acts
		},
		{
			operation: 'the Projector View (Stage Number, name and Unit only)',
			fields: ['name', 'stageNumber', 'unit'],
			read: async () => {
				const view = await projectorView(anAnonymousVisitor(), db, 'https://talent.example.test');
				return [view.onStage!, ...view.next];
			}
		},
		{
			operation: 'the Media Links list (Media Link, but no Contact Details or owning account)',
			fields: mediaLinkFields,
			read: async ({ staff }) => listMediaLinks(staff, db)
		},
		{
			operation: 'Results (Contact Details for every Act, but no owning account or Media Link)',
			fields: resultFields,
			read: async () => (await getResults(await anAdmin(), db)).rows
		}
	];

	it.each(table)('$operation', async ({ read, fields }) => {
		const rows = await read(await aShow());

		expect(rows.length).toBeGreaterThan(0);
		for (const row of rows) expect(Object.keys(row).sort()).toEqual([...fields].sort());
	});
});
