import { describe, expect, it } from 'vitest';
import { judgeScorecardTotals } from './results-display.ts';

const panel = [
	{ id: 'j1', name: 'Ada' },
	{ id: 'j2', name: 'Ben' },
	{ id: 'j3', name: 'Cy' }
];

describe('judgeScorecardTotals', () => {
	it('lists each Judge on the panel with their Scorecard Total, or null when they have none', () => {
		const result = judgeScorecardTotals(panel, [
			{ judgeId: 'j3', total: 41 },
			{ judgeId: 'j1', total: 38 }
		]);
		expect(result).toEqual([
			{ judgeId: 'j1', judgeName: 'Ada', total: 38 },
			{ judgeId: 'j2', judgeName: 'Ben', total: null },
			{ judgeId: 'j3', judgeName: 'Cy', total: 41 }
		]);
	});

	it('keeps a Scorecard whose Judge has left the panel, after the panel', () => {
		const result = judgeScorecardTotals(panel.slice(0, 1), [
			{ judgeId: 'gone', judgeName: 'Dee', total: 20 }
		]);
		expect(result).toEqual([
			{ judgeId: 'j1', judgeName: 'Ada', total: null },
			{ judgeId: 'gone', judgeName: 'Dee', total: 20 }
		]);
	});
});
