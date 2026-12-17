import { beforeEach, describe, expect, it } from 'vitest';
import {
	DomainError,
	editAct,
	editMyAct,
	getAdminActView,
	getMyActView,
	listAllActs,
	listScorableActs,
	moveAct,
	projectorView,
	registerAct,
	setRegistrationOpen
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

const message = 'Enter a full web address starting with https://';

beforeEach(async () => {
	await setRegistrationOpen(await anAdmin(), db, true);
});

const register = async (mediaLink?: string) => {
	const owner = await aUserWithNoRole();
	const act = await registerAct(owner, db, actDetails({ mediaLink }));
	return { owner, act };
};

describe('registering with a Media Link', () => {
	it('saves a YouTube or Drive address, trimmed, and shows it on My Act', async () => {
		const { owner } = await register('  https://youtu.be/abc123  ');
		expect(await getMyActView(owner, db)).toMatchObject({
			mediaLink: 'https://youtu.be/abc123'
		});
	});

	it('is optional', async () => {
		const { owner } = await register();
		expect(await getMyActView(owner, db)).toMatchObject({
			mediaLink: null,
			mediaLinkChangedAt: null
		});
	});

	it('treats blank as no Media Link', async () => {
		const { owner } = await register('   ');
		expect(await getMyActView(owner, db)).toMatchObject({ mediaLink: null });
	});

	it.each([
		'ftp://example.test/a.mp3',
		'/relative/path',
		'example.test/no-scheme',
		'javascript:alert(1)',
		'https://example.test/' + 'a'.repeat(2048)
	])('refuses %s', async (link) => {
		await expect(register(link)).rejects.toMatchObject({
			code: 'validation_failure',
			message
		});
		await expect(register(link)).rejects.toBeInstanceOf(DomainError);
	});

	it('accepts a link of exactly 2048 characters', async () => {
		const link = 'https://example.test/' + 'a'.repeat(2048 - 21);
		const { owner } = await register(link);
		expect((await getMyActView(owner, db))?.mediaLink).toBe(link);
	});

	it('records when the link was first set', async () => {
		const before = new Date();
		const { owner } = await register('https://example.test/a');
		const view = await getMyActView(owner, db);
		expect(view?.mediaLinkChangedAt?.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);
	});
});

describe('editing the Media Link', () => {
	it('moves the changed-at time when set, replaced and cleared', async () => {
		const { owner, act } = await register();
		const seen: (Date | null)[] = [];
		for (const link of ['https://example.test/1', 'https://example.test/2', '']) {
			await new Promise((r) => setTimeout(r, 15));
			await editAct(owner, db, act.id, actDetails({ mediaLink: link }));
			const view = await getMyActView(owner, db);
			expect(view?.mediaLink).toBe(link || null);
			seen.push(view!.mediaLinkChangedAt);
		}
		expect(seen[0]).not.toBeNull();
		expect(seen[1]!.getTime()).toBeGreaterThan(seen[0]!.getTime());
		expect(seen[2]!.getTime()).toBeGreaterThan(seen[1]!.getTime());
	});

	it('leaves the changed-at time alone when the link is unchanged', async () => {
		const { owner, act } = await register('https://example.test/1');
		const first = (await getMyActView(owner, db))!.mediaLinkChangedAt;
		await new Promise((r) => setTimeout(r, 15));
		await editMyAct(
			owner,
			db,
			actDetails({ mediaLink: ' https://example.test/1 ', council: 'New' })
		);
		const view = await getMyActView(owner, db);
		expect(view?.council).toBe('New');
		expect(view?.mediaLinkChangedAt).toEqual(first);
		void act;
	});

	it('leaves a never-set time null on an unrelated edit', async () => {
		const { owner } = await register();
		await editMyAct(owner, db, actDetails({ council: 'New' }));
		expect((await getMyActView(owner, db))?.mediaLinkChangedAt).toBeNull();
	});

	it('refuses an invalid link', async () => {
		const { owner } = await register();
		await expect(
			editMyAct(owner, db, actDetails({ mediaLink: 'ftp://x.test/a' }))
		).rejects.toMatchObject({ code: 'validation_failure', message });
	});

	it('is refused to the owner after Check-In, but an Admin may change it any time', async () => {
		const { owner, act } = await register('https://example.test/1');
		await moveAct(await aStaffMember(), db, act.id, 'checkIn');

		await expect(
			editMyAct(owner, db, actDetails({ mediaLink: 'https://example.test/2' }))
		).rejects.toMatchObject({ code: 'act_locked' });

		const admin = await anAdmin();
		await editAct(admin, db, act.id, actDetails({ mediaLink: 'https://example.test/2' }));
		expect((await getAdminActView(admin, db, act.id))?.mediaLink).toBe('https://example.test/2');
	});
});

describe('who sees the Media Link', () => {
	it('shows it to Admins in the list and on the detail view', async () => {
		const { act } = await register('https://example.test/1');
		const admin = await anAdmin();
		const listed = (await listAllActs(admin, db, { query: '' })).find((a) => a.id === act.id);
		expect(listed?.mediaLink).toBe('https://example.test/1');
		expect((await getAdminActView(admin, db, act.id))?.mediaLink).toBe('https://example.test/1');
	});

	it('never puts it in the Projector View or the Judging data', async () => {
		const link = 'https://secret.example.test/media';
		const { act } = await register(link);
		await moveAct(await aStaffMember(), db, act.id, 'checkIn');

		expect(
			JSON.stringify(await projectorView(anAnonymousVisitor(), db, 'https://talent.example.test'))
		).not.toContain('secret');

		await moveAct(await aStaffMember(), db, act.id, 'markPerformed');
		const scorable = await listScorableActs(await aJudge(), db);
		expect(scorable.some((a) => a.id === act.id)).toBe(true);
		expect(JSON.stringify(scorable)).not.toContain('secret');
	});
});
