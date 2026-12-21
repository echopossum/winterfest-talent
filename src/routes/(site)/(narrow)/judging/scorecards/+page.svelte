<script lang="ts">
	import { formatStageNumber } from '#lib/act-display.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getMyScorecards } from '#lib/remote/judging.remote.ts';

	await enterArea('judging');

	const scorecards = $derived(await getMyScorecards());
</script>

<svelte:head>
	<title>My Scorecards · Winterfest Talent Show</title>
</svelte:head>

<h1>My Scorecards</h1>
<p><a href="/judging">← Judging</a></p>

{#if scorecards.length === 0}
	<p>You haven't submitted any Scorecards yet.</p>
{:else}
	<div class="grid gap-4">
		{#each scorecards as card (card.id)}
			<section aria-label="Scorecard for Act {formatStageNumber(card.stageNumber)}">
				<Card.Card>
					<h2 class="mb-0">
						{formatStageNumber(card.stageNumber)}
						{card.firstName}
						{card.lastName}
					</h2>
					<table class="w-full">
						<tbody>
							{#each card.scores as s (s.categoryId)}
								<tr>
									<th scope="row" class="py-1 text-left font-semibold">{s.name}</th>
									<td class="py-1">{s.score} / {s.maximum}</td>
								</tr>
							{/each}
						</tbody>
						<tfoot>
							<tr class="border-t font-bold">
								<th scope="row" class="py-1 text-left">Total</th>
								<td class="py-1">{card.total}</td>
							</tr>
						</tfoot>
					</table>
				</Card.Card>
			</section>
		{/each}
	</div>
{/if}
