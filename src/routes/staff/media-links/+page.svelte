<script lang="ts">
	import { formatTimestamp, isRecentlyChanged } from '#lib/act-display.ts';
	import DataTable from '#lib/components/DataTable.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getMediaLinks } from '#lib/remote/media-links.remote.ts';
	import type { ColumnDef } from '@tanstack/table-core';

	await enterArea('staff');

	const links = $derived(await getMediaLinks());
	type MediaLinkRow = (typeof links)[number];

	// Keep the list in sync with links Acts add or change.
	let now = $state(new Date());
	$effect(() => {
		const timer = setInterval(() => {
			getMediaLinks().refresh();
			now = new Date();
		}, 3000);
		return () => clearInterval(timer);
	});

	const formatStageNumber = (n: number) => String(n).padStart(3, '0');

	const columns: ColumnDef<MediaLinkRow>[] = [
		{ id: 'stageNumber', header: '#', accessorFn: (row) => row.stageNumber },
		{ id: 'leadPerformer', header: 'Lead Performer', accessorFn: (row) => row.leadPerformer },
		{ id: 'unit', header: 'Unit', accessorFn: (row) => row.unit },
		{ id: 'council', header: 'Council', accessorFn: (row) => row.council },
		{
			id: 'mediaLink',
			header: 'Media Link',
			enableSorting: false,
			accessorFn: (row) => row.mediaLink
		},
		{
			id: 'changedAt',
			header: 'Changed (ET)',
			accessorFn: (row) => row.changedAt.getTime(),
			sortDescFirst: true
		}
	];
</script>

<svelte:head>
	<title>Media Links · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/staff">Staff</a></p>
<h1>Media Links</h1>

<p class="my-4">
	<a class={buttonVariants({ size: 'lg' })} href="/staff/media-links/csv" download>Export CSV</a>
</p>

{#if links.length === 0}
	<p>No Acts have given a Media Link yet.</p>
{:else}
	<DataTable
		stageNumberColumn="stageNumber"
		data={links}
		{columns}
		getRowId={(row) => row.actId}
		filterLabel="Filter"
		filterPlaceholder="Stage Number, name, unit or council"
		emptyMessage="No Media Links match."
	>
		{#snippet cell(row, columnId)}
			{#if columnId === 'stageNumber'}
				{formatStageNumber(row.stageNumber)}
			{:else if columnId === 'leadPerformer'}
				{row.leadPerformer}
			{:else if columnId === 'unit'}
				{row.unit}
			{:else if columnId === 'council'}
				{row.council}
			{:else if columnId === 'mediaLink'}
				<a
					class="inline-block max-w-64 truncate align-bottom"
					href={row.mediaLink}
					target="_blank"
					rel="noopener noreferrer"
				>
					{row.mediaLink}
				</a>
			{:else if columnId === 'changedAt'}
				{formatTimestamp(row.changedAt)}
				{#if isRecentlyChanged(row.changedAt, now)}
					<Badge variant="highlight" class="ml-2">Changed</Badge>
				{/if}
			{/if}
		{/snippet}
	</DataTable>
{/if}
