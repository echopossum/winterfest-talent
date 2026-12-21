// The one search rule for the shared data table. Pure and browser-safe.

/**
 * Whether a row matches the search. Every space-separated word must match. A word of "#" and
 * digits matches only the row with that Stage Number; any other word matches anywhere in the
 * row's text, ignoring case.
 */
export function matchesSearch(
	search: string,
	row: { stageNumber: number | null; text: string }
): boolean {
	const text = `${row.stageNumber ?? ''} ${row.text}`.toLowerCase();
	return search
		.split(/\s+/)
		.filter(Boolean)
		.every((word) => {
			const stage = /^#(\d+)$/.exec(word);
			return stage ? row.stageNumber === Number(stage[1]) : text.includes(word.toLowerCase());
		});
}
