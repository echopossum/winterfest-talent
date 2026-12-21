<script lang="ts" generics="T">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import {
		createTable,
		getCoreRowModel,
		getFilteredRowModel,
		getSortedRowModel,
		type ColumnDef,
		type ExpandedState,
		type SortingState,
		type Updater
	} from '@tanstack/table-core';
	import type { Snippet } from 'svelte';
	import { matchesSearch } from '#lib/table-search.ts';

	// Shared by the Admin lists: sortable columns, a text filter, optional expandable rows. The
	// table scrolls sideways inside its own box, so a phone-width page never does.
	let {
		data,
		columns,
		getRowId,
		cell,
		expanded,
		stageNumberColumn,
		filterLabel = 'Filter',
		filterPlaceholder = 'Type to filter',
		emptyMessage = 'Nothing matches.',
		tall = false
	}: {
		data: T[];
		/** Columns with `meta: { hidden: true }` take part in the filter but aren't shown. */
		columns: ColumnDef<T, any>[];
		getRowId: (row: T) => string;
		/** Custom content for a cell; without it the cell shows its value. */
		cell?: Snippet<[row: T, columnId: string]>;
		/** Rows expand to show this when given. */
		expanded?: Snippet<[row: T]>;
		/** The column holding the Stage Number; "#7" in the filter matches only that Act. */
		stageNumberColumn?: string;
		filterLabel?: string;
		filterPlaceholder?: string;
		emptyMessage?: string;
		/** Makes the expand and sort controls at least 44 px tall, for touch use. */
		tall?: boolean;
	} = $props();

	let sorting = $state<SortingState>([]);
	let globalFilter = $state('');
	let expandedRows = $state<ExpandedState>({});

	function apply<S>(updater: Updater<S>, current: S): S {
		return typeof updater === 'function' ? (updater as (old: S) => S)(current) : updater;
	}

	const table = $derived(
		createTable<T>({
			data,
			columns,
			getRowId,
			state: { sorting, globalFilter, expanded: expandedRows },
			onStateChange: () => {},
			onSortingChange: (updater) => (sorting = apply(updater, sorting)),
			onGlobalFilterChange: (updater) => (globalFilter = apply(updater, globalFilter)),
			onExpandedChange: (updater) => (expandedRows = apply(updater, expandedRows)),
			getRowCanExpand: () => !!expanded,
			globalFilterFn: (row, _columnId, search: string) =>
				matchesSearch(search, {
					stageNumber: stageNumberColumn ? Number(row.getValue(stageNumberColumn)) : null,
					text: row
						.getAllCells()
						.map((c) => String(c.getValue() ?? ''))
						.join(' ')
				}),
			getCoreRowModel: getCoreRowModel(),
			getSortedRowModel: getSortedRowModel(),
			getFilteredRowModel: getFilteredRowModel(),
			renderFallbackValue: null
		})
	);

	const shown = $derived(
		table.getVisibleLeafColumns().filter((column) => !column.columnDef.meta?.hidden)
	);
	const rows = $derived(table.getRowModel().rows);

	function headerText(column: (typeof shown)[number]): string {
		const header = column.columnDef.header;
		return typeof header === 'string' ? header : column.id;
	}
</script>

<label class="mb-4 block text-sm font-bold">
	{filterLabel}
	<Input
		type="search"
		class="mt-1 max-w-sm"
		placeholder={filterPlaceholder}
		value={globalFilter}
		oninput={(event) => table.setGlobalFilter(event.currentTarget.value)}
	/>
</label>

<div class="rounded-lg border">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				{#if expanded}
					<Table.Head class="w-10"><span class="sr-only">Details</span></Table.Head>
				{/if}
				{#each shown as column (column.id)}
					<Table.Head
						class={[
							column.columnDef.meta?.wrap ? 'whitespace-normal' : 'whitespace-nowrap',
							column.columnDef.meta?.hiddenBelowSm && 'hidden sm:table-cell'
						]}
						aria-sort={column.getIsSorted() === 'asc'
							? 'ascending'
							: column.getIsSorted() === 'desc'
								? 'descending'
								: undefined}
					>
						{#if column.getCanSort()}
							<button
								type="button"
								class={[
									'inline-flex items-center gap-1 font-bold uppercase',
									tall ? 'min-h-11' : 'min-h-8'
								]}
								onclick={column.getToggleSortingHandler()}
							>
								{headerText(column)}
								<span aria-hidden="true">
									{column.getIsSorted() === 'asc'
										? '▲'
										: column.getIsSorted() === 'desc'
											? '▼'
											: '↕'}
								</span>
							</button>
						{:else}
							{headerText(column)}
						{/if}
					</Table.Head>
				{/each}
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each rows as row (row.id)}
				<Table.Row>
					{#if expanded}
						<Table.Cell class="w-10">
							<button
								type="button"
								class={['inline-flex items-center justify-center', tall ? 'size-11' : 'size-8']}
								aria-expanded={row.getIsExpanded()}
								aria-label={row.getIsExpanded() ? 'Hide details' : 'Show details'}
								onclick={row.getToggleExpandedHandler()}
							>
								<span aria-hidden="true">{row.getIsExpanded() ? '▾' : '▸'}</span>
							</button>
						</Table.Cell>
					{/if}
					{#each shown as column (column.id)}
						<Table.Cell
							class={[
								column.columnDef.meta?.wrap ? 'whitespace-normal' : 'whitespace-nowrap',
								column.columnDef.meta?.hiddenBelowSm && 'hidden sm:table-cell'
							]}
						>
							{#if cell}
								{@render cell(row.original, column.id)}
							{:else}
								{row.getValue(column.id)}
							{/if}
						</Table.Cell>
					{/each}
				</Table.Row>
				{#if expanded && row.getIsExpanded()}
					<Table.Row>
						<Table.Cell colspan={shown.length + 1} class="bg-muted/30 whitespace-normal">
							{@render expanded(row.original)}
						</Table.Cell>
					</Table.Row>
				{/if}
			{:else}
				<Table.Row>
					<Table.Cell colspan={shown.length + (expanded ? 1 : 0)}>{emptyMessage}</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
