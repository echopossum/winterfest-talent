<script lang="ts">
	import Alert from '#lib/components/Alert.svelte';
	import { categoryOfScoreError } from '#lib/scorecard-review.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { errorMessage } from '#lib/remote-error.ts';
	import { formatTimestamp } from '#lib/act-display.ts';
	import Field from '#lib/components/Field.svelte';
	import type { createPending } from '#lib/pending.svelte.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import {
		deleteScorecard,
		editScorecard,
		getActScorecards
	} from '#lib/remote/admin-scorecards.remote.ts';

	let {
		actId,
		pending,
		locked
	}: { actId: string; pending: ReturnType<typeof createPending>; locked: boolean } = $props();

	const cards = $derived(await getActScorecards(actId));

	let editingId = $state<string | null>(null);
	let drafts = $state<Record<number, string>>({});
	let error = $state('');
	// A failed edit: the Scorecard it was for and, when it names one, the score it is about.
	let scoreError = $state<{
		scorecardId: string;
		categoryId: number | null;
		message: string;
	} | null>(null);

	function startEditing(card: (typeof cards)[number]) {
		editingId = card.id;
		drafts = Object.fromEntries(card.scores.map((s) => [s.categoryId, String(s.score)]));
		error = '';
		scoreError = null;
	}

	function save(card: (typeof cards)[number]) {
		return pending.run(`save:${card.id}`, () => saveScores(card));
	}

	async function saveScores(card: (typeof cards)[number]) {
		error = '';
		scoreError = null;
		try {
			await editScorecard({
				actId,
				scorecardId: card.id,
				scores: card.scores.map((s) => {
					const text = String(drafts[s.categoryId] ?? '').trim();
					return { categoryId: s.categoryId, score: text === '' ? null : Number(text) };
				})
			});
			editingId = null;
		} catch (e) {
			const message = errorMessage(e, 'Could not save the Scorecard.');
			const category = categoryOfScoreError(message, card.scores);
			scoreError = { scorecardId: card.id, categoryId: category?.categoryId ?? null, message };
		}
	}

	function remove(scorecardId: string) {
		return pending.run(`delete:${scorecardId}`, () => removeScorecard(scorecardId));
	}

	async function removeScorecard(scorecardId: string) {
		error = '';
		try {
			await deleteScorecard({ actId, scorecardId });
		} catch (e) {
			error = errorMessage(e, 'Could not delete the Scorecard.');
		}
	}
</script>

{#if error}
	<Alert>{error}</Alert>
{/if}

{#if cards.length === 0}
	<p>No Scorecards for this Act yet.</p>
{:else}
	<p class="text-sm text-muted-foreground">Times are in ET.</p>
	<ul class="grid list-none gap-3 p-0">
		{#each cards as card (card.id)}
			<li>
				<Card.Card>
					<h3 class="mb-0">{card.judgeName}: {card.total}</h3>
					<p class="mb-0 text-sm text-muted-foreground">
						Entered by {card.enteredByName}.
						{#if card.lastEditedAt}
							Last edited by {card.lastEditedByName ?? 'a deleted account'} at {formatTimestamp(
								card.lastEditedAt
							)}.
						{:else}
							Not edited since.
						{/if}
					</p>

					{#if editingId === card.id}
						<form
							class="grid gap-4"
							novalidate
							onsubmit={(event) => {
								event.preventDefault();
								void save(card);
							}}
						>
							{#if scoreError?.scorecardId === card.id && scoreError.categoryId === null}
								<Alert>{scoreError.message}</Alert>
							{/if}
							{#each card.scores as score (score.categoryId)}
								<Field
									label="{score.categoryName} (0 to {score.maximum})"
									issues={scoreError?.scorecardId === card.id &&
									scoreError.categoryId === score.categoryId
										? [{ message: scoreError.message }]
										: []}
								>
									<Input
										type="number"
										min={0}
										max={score.maximum}
										step={1}
										bind:value={drafts[score.categoryId]}
									/>
								</Field>
							{/each}
							<div class="flex gap-3">
								<Button type="submit" disabled={locked} aria-busy={pending.is(`save:${card.id}`)}>
									Save{#if pending.is(`save:${card.id}`)}<span class="sr-only"> (saving)</span>{/if}
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={locked}
									onclick={() => (editingId = null)}
								>
									Cancel
								</Button>
							</div>
						</form>
					{:else}
						<table class="w-full">
							<tbody>
								{#each card.scores as score (score.categoryId)}
									<tr>
										<th scope="row" class="py-1 text-left font-semibold">{score.categoryName}</th>
										<td class="py-1">{score.score} / {score.maximum}</td>
									</tr>
								{/each}
							</tbody>
						</table>
						<div class="flex flex-wrap gap-3">
							<Button
								type="button"
								variant="outline"
								disabled={locked}
								onclick={() => startEditing(card)}
							>
								Edit scores
							</Button>
							<ConfirmDialog
								triggerLabel="Delete this Scorecard"
								title="Delete this Scorecard?"
								description="This frees {card.judgeName} to score this Act again. Deleting every Scorecard unlocks Categories."
								confirmLabel="Yes, delete this Scorecard"
								disabled={locked}
								busy={pending.is(`delete:${card.id}`)}
								onconfirm={() => remove(card.id)}
							/>
						</div>
					{/if}
				</Card.Card>
			</li>
		{/each}
	</ul>
{/if}
