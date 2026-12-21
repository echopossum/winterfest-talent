import { describe, expect, it } from 'vitest';
import {
	actStatuses,
	adminStatusLabel,
	adminStatusRank,
	actTitle,
	contactSearchText,
	formatPhone,
	formatShortTime,
	formatStageNumber,
	formatTimestamp,
	SHOW_TIME_ZONE,
	isRecentlyChanged,
	leadName,
	shortName,
	statusHistory,
	statusLabels,
	unitLabel,
	unitOrOther
} from './act-display.ts';

describe('unitLabel', () => {
	it.each(['Post', 'Crew', 'Ship', 'Troop'] as const)('reads %s with its number', (unitType) => {
		expect(unitLabel({ unitType, unitNumber: '224' })).toBe(`${unitType} 224`);
	});

	it('is null for unit type Other, whatever its number', () => {
		expect(unitLabel({ unitType: 'Other', unitNumber: null })).toBeNull();
		expect(unitLabel({ unitType: 'Other', unitNumber: '9' })).toBeNull();
	});
});

describe('unitOrOther', () => {
	it('reads a Unit with its number, and unit type Other as "Other"', () => {
		expect(unitOrOther({ unitType: 'Post', unitNumber: '224' })).toBe('Post 224');
		expect(unitOrOther({ unitType: 'Other', unitNumber: null })).toBe('Other');
	});
});

describe('statusLabels', () => {
	it('names every status as CONTEXT.md does', () => {
		expect(actStatuses.map((status) => statusLabels[status])).toEqual([
			'Registered',
			'Checked In',
			'Performed',
			'Withdrawn'
		]);
	});
});

describe('leadName and actTitle', () => {
	const act = { stageNumber: 12, firstName: 'Jane', lastName: 'Doe' };

	it("reads the Lead Performer's full name", () => {
		expect(leadName(act)).toBe('Jane Doe');
	});

	it('titles the Act by Stage Number and Lead Performer', () => {
		expect(actTitle(act)).toBe('#12 Jane Doe');
	});
});

describe('show time zone', () => {
	it('is America/New_York', () => {
		expect(SHOW_TIME_ZONE).toBe('America/New_York');
	});

	it('formats a timestamp as Eastern time whatever zone the process runs in', () => {
		expect(formatTimestamp(new Date('2027-02-26T19:05:00Z'))).toBe('Feb 26, 2027, 2:05 PM');
		expect(formatTimestamp(new Date('2027-07-01T19:05:00Z'))).toBe('Jul 1, 2027, 3:05 PM');
	});

	it('formats a short time as Eastern time', () => {
		expect(formatShortTime(new Date('2027-02-26T23:05:00Z'))).toBe('6:05 PM');
	});
});

describe('statusHistory', () => {
	const created = new Date('2027-01-10T15:00:00Z');
	const base = {
		createdAt: created,
		checkedInAt: null,
		performedAt: null,
		withdrawnAt: null
	};

	it('starts with Registered at creation', () => {
		expect(statusHistory(base)).toEqual([{ label: 'Registered', at: created }]);
	});

	it('adds each later step that has happened, in order', () => {
		const checkedInAt = new Date('2027-02-26T18:00:00Z');
		const performedAt = new Date('2027-02-26T19:00:00Z');
		expect(statusHistory({ ...base, checkedInAt, performedAt })).toEqual([
			{ label: 'Registered', at: created },
			{ label: 'Checked In', at: checkedInAt },
			{ label: 'Performed', at: performedAt }
		]);
	});

	it('lists Withdrawn last', () => {
		const withdrawnAt = new Date('2027-02-01T12:00:00Z');
		expect(statusHistory({ ...base, withdrawnAt }).at(-1)).toEqual({
			label: 'Withdrawn',
			at: withdrawnAt
		});
	});
});

describe('isRecentlyChanged', () => {
	const now = new Date('2027-02-26T19:00:00Z');

	it('is true for a Media Link changed within the last day', () => {
		expect(isRecentlyChanged(new Date('2027-02-26T18:59:00Z'), now)).toBe(true);
		expect(isRecentlyChanged(new Date('2027-02-25T19:00:01Z'), now)).toBe(true);
	});

	it('is false once the change is a day old or more', () => {
		expect(isRecentlyChanged(new Date('2027-02-25T19:00:00Z'), now)).toBe(false);
		expect(isRecentlyChanged(new Date('2027-02-20T19:00:00Z'), now)).toBe(false);
	});
});

describe('formatPhone', () => {
	it('reads 10 stored digits as (555) 123-4567', () => {
		expect(formatPhone('5551234567')).toBe('(555) 123-4567');
	});
});

describe('shortName', () => {
	it('reads first name and the last initial', () => {
		expect(shortName({ firstName: 'Jamie', lastName: 'Rivera' })).toBe('Jamie R.');
	});

	it('trims the last name and capitalises the initial', () => {
		expect(shortName({ firstName: 'Alex', lastName: '  zhang ' })).toBe('Alex Z.');
	});
});

describe('contactSearchText', () => {
	it('carries the email and the phone both formatted and as raw digits, so either way matches', () => {
		const text = contactSearchText({ email: 'sam@example.test', phone: '5551234567' });
		expect(text).toContain('sam@example.test');
		expect(text).toContain('(555) 123-4567');
		expect(text).toContain('5551234567');
	});
});

describe('the Admin status', () => {
	it('reads On Stage for the On Stage Act and the status label for any other', () => {
		expect(adminStatusLabel({ status: 'checked_in', onStage: true })).toBe('On Stage');
		expect(adminStatusLabel({ status: 'checked_in', onStage: false })).toBe('Checked In');
		expect(adminStatusLabel({ status: 'performed', onStage: false })).toBe('Performed');
	});

	it('sorts in show order: Registered, Checked In, On Stage, Performed, Withdrawn', () => {
		const acts = [
			{ status: 'withdrawn', onStage: false },
			{ status: 'performed', onStage: false },
			{ status: 'checked_in', onStage: true },
			{ status: 'checked_in', onStage: false },
			{ status: 'registered', onStage: false }
		] as const;
		const sorted = [...acts].sort((a, b) => adminStatusRank(a) - adminStatusRank(b));
		expect(sorted.map(adminStatusLabel)).toEqual([
			'Registered',
			'Checked In',
			'On Stage',
			'Performed',
			'Withdrawn'
		]);
	});
});

describe('formatStageNumber', () => {
	it('shows the Stage Number with a hash and no padding', () => {
		expect(formatStageNumber(1)).toBe('#1');
		expect(formatStageNumber(14)).toBe('#14');
	});
});
