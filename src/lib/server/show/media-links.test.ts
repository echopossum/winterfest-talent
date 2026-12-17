import { beforeEach, describe, expect, it } from 'vitest';
import {
	editAct,
	listMediaLinks,
	mediaLinksCsv,
	moveAct,
	registerAct,
	setRegistrationOpen
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	actDetails,
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

beforeEach(async () => {
	await setRegistrationOpen(await anAdmin(), db, true);
});

const register = async (overrides: Parameters<typeof actDetails>[0]) =>
	registerAct(await aUserWithNoRole(), db, actDetails(overrides));

describe('the Media Links listing', () => {
	it('has one row per Act with a link, by Stage Number, leaving out Withdrawn and link-less Acts', async () => {
		const staff = await aStaffMember();
		const admin = await anAdmin();
		const first = await register({ mediaLink: 'https://youtu.be/one', firstName: 'Ada' });
		await register({});
		const withdrawn = await register({ mediaLink: 'https://youtu.be/gone' });
		const last = await register({ mediaLink: 'https://drive.google.com/two' });
		await moveAct(admin, db, withdrawn.id, 'withdraw');

		const rows = await listMediaLinks(staff, db);
		expect(rows.map((r) => r.stageNumber)).toEqual([first.stageNumber, last.stageNumber]);
		expect(rows[0]).toMatchObject({
			leadPerformer: expect.stringContaining('Ada'),
			mediaLink: 'https://youtu.be/one',
			council: first.council
		});
		expect(rows[0].changedAt).toBeInstanceOf(Date);
		expect((await listMediaLinks(admin, db)).length).toBe(2);
	});

	it('drops an Act whose link was cleared', async () => {
		const admin = await anAdmin();
		const act = await register({ mediaLink: 'https://youtu.be/one' });
		await editAct(admin, db, act.id, actDetails({ mediaLink: '' }));
		expect(await listMediaLinks(admin, db)).toEqual([]);
	});

	it('is refused to Judges, accounts with no role and visitors, for the CSV too', async () => {
		for (const actor of [await aJudge(), await aUserWithNoRole(), anAnonymousVisitor()]) {
			await expect(listMediaLinks(actor, db)).rejects.toMatchObject({ code: 'not_permitted' });
			await expect(mediaLinksCsv(actor, db)).rejects.toMatchObject({ code: 'not_permitted' });
		}
	});
});

describe('the Media Links CSV', () => {
	it('is just the header when there are no links', async () => {
		expect(await mediaLinksCsv(await aStaffMember(), db)).toBe(
			'Stage Number,Lead Performer,Unit,Council,Media Link,Changed At\r\n'
		);
	});

	it('quotes commas, quotes and newlines, and matches the listing row for row', async () => {
		const staff = await aStaffMember();
		await register({
			firstName: 'Ann, "Annie"',
			lastName: 'Lee\nSmith',
			council: 'Council, Inc.',
			mediaLink: 'https://youtu.be/a?x=1,2'
		});
		await register({ mediaLink: 'https://youtu.be/plain' });

		const rows = await listMediaLinks(staff, db);
		const csv = await mediaLinksCsv(staff, db);

		expect(csv).toContain('"Ann, ""Annie"" Lee\nSmith"');
		expect(csv).toContain('"Council, Inc."');
		expect(csv).toContain('"https://youtu.be/a?x=1,2"');
		const lines = csv.split('\r\n');
		expect(lines.at(-1)).toBe('');
		expect(lines.filter((l) => /^\d+,/.test(l) || /^\d+,"/.test(l)).length).toBeGreaterThanOrEqual(
			1
		);
		for (const row of rows) {
			expect(csv).toContain(row.changedAt.toISOString());
			expect(csv).toContain(`${row.stageNumber},`);
		}
	});
});
