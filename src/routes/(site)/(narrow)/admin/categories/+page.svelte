<script lang="ts">
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Field from '#lib/components/Field.svelte';
	import FormIssues from '#lib/components/FormIssues.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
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

	// One form per Category's Remove button, so the confirmation can submit the right one.
	let removeForms = $state<Record<number, HTMLFormElement | undefined>>({});
</script>

<svelte:head>
	<title>Categories · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">← Admin</a></p>
<h1>Categories</h1>

{#if locked}
	<p class="border-l-4 border-destructive bg-card p-4" role="status">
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

<ol class="mb-6 grid list-none gap-3 p-0">
	{#each categories as category, index (category.id)}
		{const update = $derived(updateCategory.for(category.id))}
		{const move = $derived(moveCategory.for(category.id))}
		{const remove = $derived(deleteCategory.for(category.id))}
		<li>
			<Card.Card>
				<form {...update} class="flex flex-wrap items-end gap-x-4 gap-y-3">
					<input {...update.fields.id.as('hidden', category.id)} />
					<div class="basis-full empty:hidden">
						<FormIssues issues={update.fields.issues()} />
					</div>

					<Field label="Name" issues={update.fields.name.issues()} class="flex-1 basis-56">
						{#snippet children(control)}
							<Input
								{...control}
								{...update.fields.name.as('text', category.name)}
								required
								disabled={locked}
							/>
						{/snippet}
					</Field>

					<Field label="Maximum" issues={update.fields.maximum.issues()} class="w-24">
						{#snippet children(control)}
							<Input
								{...control}
								{...update.fields.maximum.as('number', category.maximum)}
								min="1"
								step="1"
								required
								disabled={locked}
							/>
						{/snippet}
					</Field>

					<Label class="mb-0 h-10 gap-2">
						<input
							{...update.fields.bonus.as('checkbox', category.bonus)}
							class="size-5 accent-primary"
							disabled={locked}
						/>
						Bonus
					</Label>

					<Button type="submit" disabled={locked || !!update.pending}>Save</Button>
				</form>

				<div class="flex flex-wrap gap-x-4 gap-y-2">
					<form {...move} class="flex gap-2">
						<input {...move.fields.id.as('hidden', category.id)} />
						<FormIssues issues={move.fields.allIssues()} />
						<Button
							{...move.fields.direction.as('submit', 'up')}
							variant="outline"
							size="icon"
							disabled={locked || index === 0 || !!move.pending}
							aria-label="Move {category.name} up"
						>
							↑
						</Button>
						<Button
							{...move.fields.direction.as('submit', 'down')}
							variant="outline"
							size="icon"
							disabled={locked || index === categories.length - 1 || !!move.pending}
							aria-label="Move {category.name} down"
						>
							↓
						</Button>
					</form>

					<form {...remove} bind:this={removeForms[category.id]}>
						<input {...remove.fields.id.as('hidden', category.id)} />
						<FormIssues issues={remove.fields.allIssues()} />
						{#if locked}
							<Button variant="destructive" disabled>Remove {category.name}</Button>
						{:else}
							<ConfirmDialog
								triggerLabel="Remove {category.name}"
								title="Remove {category.name}?"
								description="This removes the Category. It can't be undone."
								confirmLabel="Remove"
								onconfirm={() => removeForms[category.id]?.requestSubmit()}
							/>
						{/if}
					</form>
				</div>
			</Card.Card>
		</li>
	{/each}
</ol>

{#if !locked}
	<h2>Add a Category</h2>

	<Card.Card>
		<form {...createCategory} class="flex flex-wrap items-end gap-x-4 gap-y-3">
			<div class="basis-full empty:hidden">
				<FormIssues issues={createCategory.fields.issues()} />
			</div>

			<Field label="Name" issues={createCategory.fields.name.issues()} class="flex-1 basis-56">
				{#snippet children(control)}
					<Input {...control} {...createCategory.fields.name.as('text')} required />
				{/snippet}
			</Field>

			<Field label="Maximum" issues={createCategory.fields.maximum.issues()} class="w-24">
				{#snippet children(control)}
					<Input
						{...control}
						{...createCategory.fields.maximum.as('number', 10)}
						min="1"
						step="1"
						required
					/>
				{/snippet}
			</Field>

			<Label class="mb-0 h-10 gap-2">
				<input {...createCategory.fields.bonus.as('checkbox')} class="size-5 accent-primary" />
				Bonus
			</Label>

			<Button type="submit" disabled={!!createCategory.pending}>Add</Button>
		</form>
	</Card.Card>
{/if}
