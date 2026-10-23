<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		createCategory,
		deleteCategory,
		getCategories,
		moveCategory,
		updateCategory
	} from '#lib/remote/categories.remote.ts';

	await enterArea('admin');

	const { categories, locked } = $derived(await getCategories());
</script>

<svelte:head>
	<title>Categories · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">Admin</a></p>
<h1>Categories</h1>

{#if locked}
	<p class="notice" role="status">
		Categories are locked because Scorecards exist. They can't be added, removed, or changed.
	</p>
{:else}
	<p>
		Every Category is scored on each Scorecard except Bonus Categories, which count as 0 if left
		blank.
	</p>
{/if}

{#if categories.length === 0}
	<p>There are no Categories yet.</p>
{/if}

<ol class="categories">
	{#each categories as category, index (category.id)}
		{@const update = updateCategory.for(category.id)}
		{@const move = moveCategory.for(category.id)}
		{@const remove = deleteCategory.for(category.id)}
		<li>
			<form {...update} class="details">
				<input {...update.fields.id.as('hidden', category.id)} />
				{#each update.fields.issues() ?? [] as issue (issue.message)}
					<p class="issue" role="alert">{issue.message}</p>
				{/each}

				<label class="name">
					Name
					<input {...update.fields.name.as('text', category.name)} required disabled={locked} />
					{#each update.fields.name.issues() ?? [] as issue (issue.message)}
						<span class="issue">{issue.message}</span>
					{/each}
				</label>

				<label class="maximum">
					Maximum
					<input
						{...update.fields.maximum.as('number', category.maximum)}
						min="1"
						step="1"
						required
						disabled={locked}
					/>
					{#each update.fields.maximum.issues() ?? [] as issue (issue.message)}
						<span class="issue">{issue.message}</span>
					{/each}
				</label>

				<label class="bonus">
					<input {...update.fields.bonus.as('checkbox', category.bonus)} disabled={locked} />
					Bonus
				</label>

				<button class="primary" disabled={locked || !!update.pending}>Save</button>
			</form>

			<div class="actions">
				<form {...move}>
					<input {...move.fields.id.as('hidden', category.id)} />
					{#each move.fields.allIssues() ?? [] as issue (issue.message)}
						<p class="issue" role="alert">{issue.message}</p>
					{/each}
					<button
						{...move.fields.direction.as('submit', 'up')}
						disabled={locked || index === 0 || !!move.pending}
						aria-label="Move {category.name} up">↑</button
					>
					<button
						{...move.fields.direction.as('submit', 'down')}
						disabled={locked || index === categories.length - 1 || !!move.pending}
						aria-label="Move {category.name} down">↓</button
					>
				</form>

				<form {...remove}>
					<input {...remove.fields.id.as('hidden', category.id)} />
					{#each remove.fields.allIssues() ?? [] as issue (issue.message)}
						<p class="issue" role="alert">{issue.message}</p>
					{/each}
					<button class="danger" disabled={locked || !!remove.pending}>
						Remove<span class="visually-hidden"> {category.name}</span>
					</button>
				</form>
			</div>
		</li>
	{/each}
</ol>

{#if !locked}
	<h2>Add a Category</h2>

	<form {...createCategory} class="details">
		{#each createCategory.fields.issues() ?? [] as issue (issue.message)}
			<p class="issue" role="alert">{issue.message}</p>
		{/each}

		<label class="name">
			Name
			<input {...createCategory.fields.name.as('text')} required />
			{#each createCategory.fields.name.issues() ?? [] as issue (issue.message)}
				<span class="issue">{issue.message}</span>
			{/each}
		</label>

		<label class="maximum">
			Maximum
			<input {...createCategory.fields.maximum.as('number', 10)} min="1" step="1" required />
			{#each createCategory.fields.maximum.issues() ?? [] as issue (issue.message)}
				<span class="issue">{issue.message}</span>
			{/each}
		</label>

		<label class="bonus">
			<input {...createCategory.fields.bonus.as('checkbox')} />
			Bonus
		</label>

		<button class="primary" disabled={!!createCategory.pending}>Add</button>
	</form>
{/if}

<style>
	.notice {
		padding: 0.75rem 1rem;
		border-left: 4px solid #c8102e;
		background: white;
	}

	.categories {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		list-style: none;
	}

	.categories li {
		padding: 0.75rem 1rem;
		border: 1px solid #d0d0cc;
		border-radius: 0.5rem;
		background: white;
	}

	.details {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.5rem 1rem;
	}

	.details label {
		margin-bottom: 0;
	}

	.name {
		flex: 1 1 14rem;
	}

	.maximum input {
		width: 5rem;
	}

	.bonus {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding-block: 0.5rem;
	}

	.details .issue {
		flex-basis: 100%;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		margin-top: 0.75rem;
	}

	.actions form {
		display: flex;
		gap: 0.5rem;
		margin: 0;
	}

	.actions button {
		min-width: 2.75rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid #8a8a8a;
		border-radius: 0.375rem;
		background: white;
	}

	.actions .danger {
		border-color: #c8102e;
		color: #c8102e;
	}

	button:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
