import { describe, expect, it } from 'vitest';
import { actStatuses, actTitle, leadName, statusLabels, unitLabel } from './act-display.ts';

describe('unitLabel', () => {
	it.each(['Post', 'Crew', 'Ship', 'Troop'] as const)('reads %s with its number', (unitType) => {
		expect(unitLabel({ unitType, unitNumber: '224' })).toBe(`${unitType} 224`);
	});

	it('is null for unit type Other, whatever its number', () => {
		expect(unitLabel({ unitType: 'Other', unitNumber: null })).toBeNull();
		expect(unitLabel({ unitType: 'Other', unitNumber: '9' })).toBeNull();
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
