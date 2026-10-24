<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getResultsPage } from '#lib/remote/results.remote.ts';

	await enterArea('admin');

	const { panelSize, shortCount, rows } = $derived(await getResultsPage());
</script>

<svelte:head>
	<title>Results · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">Admin</a></p>
<h1>Results</h1>

{#if shortCount > 0}
	<p class="alert" role="alert">
		{shortCount}
		{shortCount === 1 ? 'Act is' : 'Acts are'} missing Scorecards. Check these before choosing Finalists.
	</p>
{:else if rows.length > 0}
	<p class="ok" role="status">Every Act has a Scorecard from every Judge.</p>
{/if}

<p>
	The Judging Panel has {panelSize}
	{panelSize === 1 ? 'Judge' : 'Judges'}. The top 5 Acts are the Finalists; Acts tied at the cut-off
	are all shown with contact details, and the team settles the tie.
</p>

{#if rows.length === 0}
	<p>There are no Acts yet.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Rank</th>
				<th>Stage Number</th>
				<th>Lead Performer</th>
				<th>Act Score</th>
				<th>Scorecards</th>
				<th>Contact</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as row (row.id)}
				<tr class:short={row.short}>
					<td>
						{row.rank}
						{#if row.tied}<strong>(tie)</strong>{/if}
					</td>
					<td>{row.stageNumber}</td>
					<td>{row.firstName} {row.lastName}</td>
					<td>{row.actScore}</td>
					<td>
						{row.scorecardCount} of {panelSize}
						{#if row.short}<strong>(short)</strong>{/if}
					</td>
					<td>
						{#if row.contact}
							<a href="mailto:{row.contact.email}">{row.contact.email}</a>, {row.contact.phone}
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.alert {
		padding: 0.75rem 1rem;
		border: 2px solid #b00020;
		background: #fdecea;
		color: #7a0016;
		font-weight: bold;
	}

	.ok {
		padding: 0.75rem 1rem;
		border: 2px solid #1b7f3b;
		background: #e8f5ec;
	}

	table {
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.4rem 0.75rem;
		text-align: left;
		border-bottom: 1px solid #ccc;
	}

	tr.short {
		background: #fdecea;
	}
</style>
