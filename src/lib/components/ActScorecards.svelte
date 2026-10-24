<script lang="ts">
	import {
		deleteScorecard,
		editScorecard,
		getActScorecards
	} from '#lib/remote/admin-scorecards.remote.ts';

	let { actId }: { actId: string } = $props();

	const cards = $derived(await getActScorecards(actId));

	let editingId = $state<string | null>(null);
	let drafts = $state<Record<number, string>>({});
	let error = $state('');

	const formatTime = (date: Date) => date.toLocaleString();

	function startEditing(card: (typeof cards)[number]) {
		editingId = card.id;
		drafts = Object.fromEntries(card.scores.map((s) => [s.categoryId, String(s.score)]));
		error = '';
	}

	async function save(card: (typeof cards)[number]) {
		error = '';
		try {
			await editScorecard({
				actId,
				scorecardId: card.id,
				scores: card.scores.map((s) => {
					const text = (drafts[s.categoryId] ?? '').trim();
					return { categoryId: s.categoryId, score: text === '' ? null : Number(text) };
				})
			});
			editingId = null;
		} catch (e) {
			error =
				(e as { body?: { message?: string } }).body?.message ?? 'Could not save the Scorecard.';
		}
	}

	async function remove(scorecardId: string) {
		error = '';
		try {
			await deleteScorecard({ actId, scorecardId });
		} catch (e) {
			error =
				(e as { body?: { message?: string } }).body?.message ?? 'Could not delete the Scorecard.';
		}
	}
</script>

{#if error}
	<p class="issue" role="alert">{error}</p>
{/if}

{#if cards.length === 0}
	<p>No Scorecards for this Act yet.</p>
{:else}
	<ul>
		{#each cards as card (card.id)}
			<li>
				<h3>{card.judgeName}: {card.total}</h3>
				<p>
					Entered by {card.enteredByName}.
					{#if card.lastEditedAt}
						Last edited by {card.lastEditedByName ?? 'a deleted account'} at {formatTime(
							card.lastEditedAt
						)}.
					{:else}
						Not edited since.
					{/if}
				</p>

				{#if editingId === card.id}
					<form
						onsubmit={(event) => {
							event.preventDefault();
							void save(card);
						}}
					>
						{#each card.scores as score (score.categoryId)}
							<label>
								{score.categoryName} (0 to {score.maximum})
								<input
									type="number"
									min="0"
									max={score.maximum}
									step="1"
									bind:value={drafts[score.categoryId]}
								/>
							</label>
						{/each}
						<button type="submit">Save</button>
						<button type="button" onclick={() => (editingId = null)}>Cancel</button>
					</form>
				{:else}
					<table>
						<tbody>
							{#each card.scores as score (score.categoryId)}
								<tr>
									<th scope="row">{score.categoryName}</th>
									<td>{score.score} / {score.maximum}</td>
								</tr>
							{/each}
						</tbody>
					</table>
					<button type="button" onclick={() => startEditing(card)}>Edit scores</button>
					<details>
						<summary>Delete this Scorecard</summary>
						<p>
							This frees {card.judgeName} to score this Act again. Deleting every Scorecard unlocks Categories.
						</p>
						<button type="button" onclick={() => remove(card.id)}>Yes, delete this Scorecard</button
						>
					</details>
				{/if}
			</li>
		{/each}
	</ul>
{/if}
