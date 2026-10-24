<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getMyScorecards } from '#lib/remote/judging.remote.ts';

	await enterArea('judging');

	const scorecards = $derived(await getMyScorecards());
</script>

<svelte:head>
	<title>My Scorecards · Winterfest Talent Show</title>
</svelte:head>

<h1>My Scorecards</h1>
<p><a href="/judging">Back to Judging</a></p>

{#if scorecards.length === 0}
	<p>You haven't submitted any Scorecards yet.</p>
{:else}
	{#each scorecards as card (card.id)}
		<section aria-label="Scorecard for Act #{card.stageNumber}">
			<h2>#{card.stageNumber} {card.firstName} {card.lastName}</h2>
			<table>
				<tbody>
					{#each card.scores as s (s.categoryId)}
						<tr>
							<th scope="row">{s.name}</th>
							<td>{s.score} / {s.maximum}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr>
						<th scope="row">Total</th>
						<td>{card.total}</td>
					</tr>
				</tfoot>
			</table>
		</section>
	{/each}
{/if}

<style>
	section {
		margin-bottom: 1.5rem;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.25rem 0;
		text-align: left;
	}

	tfoot th,
	tfoot td {
		border-top: 1px solid currentColor;
		font-weight: bold;
	}
</style>
