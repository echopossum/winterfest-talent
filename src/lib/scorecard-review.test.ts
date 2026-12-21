import { describe, expect, it } from 'vitest';
import {
	categoriesToScore,
	categoryOfScoreError,
	confirmTitle,
	reviewScoreLabel
} from './scorecard-review.ts';

const category = (id: number, bonus = false) => ({ id, bonus, maximum: 5 });

describe('categoriesToScore', () => {
	it('lists the unscored Categories, leaving out Bonus Categories', () => {
		const categories = [category(1), category(2), category(3, true)];

		expect(categoriesToScore(categories, { 1: '4' }).map((c) => c.id)).toEqual([2]);
	});

	it('is empty once every non-bonus Category is scored, a zero counting as scored', () => {
		expect(categoriesToScore([category(1), category(2, true)], { 1: '0' })).toEqual([]);
	});
});

describe('confirmTitle', () => {
	it("names the Judge and the Act when scoring on a Judge's behalf", () => {
		expect(confirmTitle('#8 Jamie R.', 'Avery')).toBe(
			"Submit Judge Avery's Scorecard for #8 Jamie R.?"
		);
	});

	it('is unchanged for the Judge themselves', () => {
		expect(confirmTitle('#8 Jamie R.', undefined)).toBe('Submit this Scorecard?');
	});
});

describe('reviewScoreLabel', () => {
	it('shows a dash for a blank Bonus Category', () => {
		expect(reviewScoreLabel('', 5)).toBe('–');
	});

	it('shows the score out of the maximum, including zero', () => {
		expect(reviewScoreLabel('0', 5)).toBe('0 / 5');
		expect(reviewScoreLabel('3', 5)).toBe('3 / 5');
	});
});

describe('categoryOfScoreError', () => {
	const scores = [{ categoryName: 'Stage' }, { categoryName: 'Stage Presence' }];

	it('finds the Category a range error is about', () => {
		expect(categoryOfScoreError('Stage Presence must be a whole number from 0 to 5.', scores)).toBe(
			scores[1]
		);
	});

	it('finds the Category a missing score is about', () => {
		expect(categoryOfScoreError('Score Stage.', scores)).toBe(scores[0]);
	});

	it('finds none for an error about the whole Scorecard', () => {
		expect(categoryOfScoreError('That Scorecard no longer exists.', scores)).toBeUndefined();
	});
});
