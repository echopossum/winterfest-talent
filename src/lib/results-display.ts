// How an Act's Scorecards read in the Results: one line per Judge, with missing Scorecards visible.

export type JudgeScorecardTotal = { judgeId: string; judgeName: string; total: number | null };

/**
 * Each Judge on the panel with their Scorecard Total for the Act, or `null` total when they have
 * no Scorecard (a missing Scorecard). A Scorecard from someone no longer on the panel follows.
 */
export function judgeScorecardTotals(
	panel: { id: string; name: string }[],
	cards: { judgeId: string; judgeName?: string; total: number }[]
): JudgeScorecardTotal[] {
	const totals = new Map(cards.map((card) => [card.judgeId, card]));
	const onPanel = panel.map(({ id, name }) => ({
		judgeId: id,
		judgeName: name,
		total: totals.get(id)?.total ?? null
	}));
	const panelIds = new Set(panel.map((judge) => judge.id));
	const others = cards
		.filter((card) => !panelIds.has(card.judgeId))
		.map((card) => ({
			judgeId: card.judgeId,
			judgeName: card.judgeName ?? 'Former Judge',
			total: card.total
		}));
	return [...onPanel, ...others];
}
