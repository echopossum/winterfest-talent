import { describe, expect, it } from 'vitest';
import {
	areasFor,
	assertCanEnter,
	DomainError,
	landingPathFor,
	resolveActor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

describe('areas each actor can use', () => {
	it('gives anonymous visitors and accounts with no role no areas', async () => {
		expect(areasFor(anAnonymousVisitor())).toEqual([]);
		expect(areasFor(await aUserWithNoRole())).toEqual([]);
	});

	it('gives Staff the staff area only', async () => {
		expect(areasFor(await aStaffMember())).toEqual(['staff']);
	});

	it('gives Judges judging only', async () => {
		expect(areasFor(await aJudge())).toEqual(['judging']);
	});

	it('gives Admins every area', async () => {
		expect(areasFor(await anAdmin())).toEqual(['staff', 'judging', 'admin']);
	});

	it('refuses an area outside the actor role with "not permitted"', async () => {
		const staff = await aStaffMember();

		expect(() => assertCanEnter(staff, 'admin')).toThrow(DomainError);
		expect(() => assertCanEnter(staff, 'admin')).toThrow(
			expect.objectContaining({ code: 'not_permitted' })
		);
		expect(() => assertCanEnter(staff, 'staff')).not.toThrow();
	});
});

describe('where each actor lands after signing in', () => {
	it('sends Admins to Admin, Staff to Staff and Judges to Judging', async () => {
		expect(landingPathFor(await anAdmin())).toBe('/admin');
		expect(landingPathFor(await aStaffMember())).toBe('/staff');
		expect(landingPathFor(await aJudge())).toBe('/judging');
	});

	it('sends an account with no role, and anonymous visitors, to Home', async () => {
		expect(landingPathFor(await aUserWithNoRole())).toBe('/');
		expect(landingPathFor(anAnonymousVisitor())).toBe('/');
	});
});

describe('resolving the actor for a session', () => {
	it('reads the account role from the database', async () => {
		const judge = await aJudge();

		expect(await resolveActor(db, judge.userId)).toEqual(judge);
	});

	it('treats a missing or unknown account as anonymous', async () => {
		expect(await resolveActor(db, undefined)).toEqual({ kind: 'anonymous' });
		expect(await resolveActor(db, 'no-such-account')).toEqual({ kind: 'anonymous' });
	});
});
