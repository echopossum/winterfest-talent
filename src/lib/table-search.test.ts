import { describe, expect, it } from 'vitest';
import { matchesSearch } from './table-search.ts';

const act = (stageNumber: number, text = 'Jamie Rivera Post 224') => ({ stageNumber, text });

describe('matchesSearch', () => {
	it('matches everything when the search is empty', () => {
		expect(matchesSearch('  ', act(7))).toBe(true);
	});

	it('"#7" matches Stage Number 7 only, not 17 or 70', () => {
		expect(matchesSearch('#7', act(7))).toBe(true);
		expect(matchesSearch('#7', act(17))).toBe(false);
		expect(matchesSearch('#7', act(70))).toBe(false);
	});

	it('"#7" does not match text that merely contains 7', () => {
		expect(matchesSearch('#7', act(3, 'Post 7'))).toBe(false);
	});

	it('a bare "7" still matches anywhere', () => {
		expect(matchesSearch('7', act(17))).toBe(true);
		expect(matchesSearch('7', act(70))).toBe(true);
		expect(matchesSearch('7', act(3, 'Post 7'))).toBe(true);
		expect(matchesSearch('7', act(3))).toBe(false);
	});

	it('requires every word to match', () => {
		expect(matchesSearch('jamie riv', act(3))).toBe(true);
		expect(matchesSearch('jamie nobody', act(3))).toBe(false);
		expect(matchesSearch('#3 jamie', act(3))).toBe(true);
		expect(matchesSearch('#4 jamie', act(3))).toBe(false);
	});

	it('ignores case', () => {
		expect(matchesSearch('JAMIE', act(3))).toBe(true);
	});

	it('treats a row without a Stage Number as matching on text only', () => {
		expect(matchesSearch('#7', { stageNumber: null, text: 'Admin 7' })).toBe(false);
		expect(matchesSearch('adm', { stageNumber: null, text: 'Admin 7' })).toBe(true);
	});
});
