<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getAllActs } from '#lib/remote/admin-acts.remote.ts';

	await enterArea('admin');

	let search = $state('');
	const acts = $derived(await getAllActs(search));

	const statusLabels = {
		registered: 'Registered',
		checked_in: 'Checked In',
		performed: 'Performed',
		withdrawn: 'Withdrawn'
	} as const;

	const unitLabel = (act: { unitType: string; unitNumber: string | null }) =>
		act.unitType === 'Other' ? 'Other' : `${act.unitType} ${act.unitNumber ?? ''}`.trim();
</script>

<h1>Acts</h1>
<p><a href="/admin">Back to Admin</a></p>

<label>
	Search
	<input
		type="search"
		bind:value={search}
		placeholder="Stage Number, performer name, or unit number"
	/>
</label>

{#if acts.length === 0}
	<p>No Acts match.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Stage Number</th>
				<th>Lead Performer</th>
				<th>Unit</th>
				<th>Council</th>
				<th>State</th>
				<th>Audio Track</th>
			</tr>
		</thead>
		<tbody>
			{#each acts as act (act.id)}
				<tr>
					<td><a href="/admin/acts/{act.id}">#{act.stageNumber}</a></td>
					<td>{act.firstName} {act.lastName}</td>
					<td>{unitLabel(act)}</td>
					<td>{act.council}</td>
					<td>{statusLabels[act.status]}</td>
					<td>{act.audioFilename ? 'Yes' : 'No'}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	table {
		width: 100%;
		margin-top: 1rem;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.5rem;
		border-bottom: 1px solid #c4c4c4;
		text-align: left;
	}
</style>
