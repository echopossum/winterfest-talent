/** The Categories a Scorecard still needs a score for. A Bonus Category may stay blank. */
export function categoriesToScore<C extends { id: number; bonus: boolean }>(
	categories: C[],
	scores: Record<number, string>
): C[] {
	return categories.filter((c) => !c.bonus && (scores[c.id] ?? '') === '');
}

/** The submit confirm's question. An Admin scoring on a Judge's behalf sees the Judge named. */
export function confirmTitle(actTitle: string, judgeName: string | undefined): string {
	return judgeName
		? `Submit Judge ${judgeName}'s Scorecard for ${actTitle}?`
		: 'Submit this Scorecard?';
}

/** A Category's score in the review. A blank Bonus Category reads as a dash. */
export function reviewScoreLabel(score: string, maximum: number): string {
	return score === '' ? '–' : `${score} / ${maximum}`;
}
