<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getMediaLinks } from '#lib/remote/media-links.remote.ts';

	await enterArea('staff');

	const links = $derived(await getMediaLinks());

	// Keep the list in sync with links Acts add or change.
	$effect(() => {
		const timer = setInterval(() => getMediaLinks().refresh(), 3000);
		return () => clearInterval(timer);
	});

	let sort = $state<'stage' | 'changed'>('stage');
	const rows = $derived(
		sort === 'stage'
			? links
			: links.toSorted((a, b) => b.changedAt.getTime() - a.changedAt.getTime())
	);

	const stage = (n: number) => String(n).padStart(3, '0');
	const changed = (date: Date) => date.toLocaleString();
</script>

<svelte:head>
	<title>Media Links · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/staff">Staff</a></p>
<h1>Media Links</h1>

<p>
	<a class="button" href="/staff/media-links/csv" download>Export CSV</a>
</p>

{#if links.length === 0}
	<p>No Acts have given a Media Link yet.</p>
{:else}
	<p>
		<label>
			Sort by
			<select bind:value={sort}>
				<option value="stage">Stage Number</option>
				<option value="changed">Changed, newest first</option>
			</select>
		</label>
	</p>
	<table>
		<thead>
			<tr>
				<th>#</th>
				<th>Lead Performer</th>
				<th>Unit</th>
				<th>Council</th>
				<th>Media Link</th>
				<th>Changed</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as row (row.actId)}
				<tr>
					<td>{stage(row.stageNumber)}</td>
					<td>{row.leadPerformer}</td>
					<td>{row.unit}</td>
					<td>{row.council}</td>
					<td>
						<a href={row.mediaLink} target="_blank" rel="noopener noreferrer">{row.mediaLink}</a>
					</td>
					<td>{changed(row.changedAt)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.button {
		display: inline-block;
		padding: 0.75rem 1rem;
		border-radius: 0.375rem;
		background: #10325c;
		color: white;
		text-decoration: none;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.5rem;
		border-bottom: 1px solid #d0d0cc;
		text-align: left;
		overflow-wrap: anywhere;
	}
</style>
