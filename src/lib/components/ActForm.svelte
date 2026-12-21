<script lang="ts">
	import type { Snippet } from 'svelte';
	import Field from '#lib/components/Field.svelte';
	import FormIssues from '#lib/components/FormIssues.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import { Textarea } from '#lib/components/ui/textarea/index.ts';
	import { formatPhone, maxPerformers, unitTypes, type UnitType } from '#lib/act-display.ts';
	import type { adminEdit } from '#lib/remote/admin-acts.remote.ts';
	import type { edit, register } from '#lib/remote/act.remote.ts';

	type Initial = {
		firstName: string;
		lastName: string;
		email: string;
		phone: string;
		unitType: UnitType;
		unitNumber: string | null;
		council: string;
		description: string | null;
		mediaLink?: string | null;
		performers: { firstName: string; lastName: string }[];
	};

	// Registering and editing share the form: same fields, same validation.
	let {
		remote,
		accountEmail,
		submitLabel,
		initial,
		children
	}: {
		remote: typeof register | typeof edit | typeof adminEdit;
		accountEmail: string;
		submitLabel: string;
		initial?: Initial;
		/** Extra content at the top of the form, e.g. a hidden field. */
		children?: Snippet;
	} = $props();

	const {
		firstName,
		lastName,
		email,
		phone,
		unitType,
		unitNumber,
		council,
		description,
		mediaLink,
		performers
	} = $derived(remote.fields);

	// Prefill once, when editing.
	function prefill() {
		if (!initial) return;
		remote.fields.set({
			firstName: initial.firstName,
			lastName: initial.lastName,
			email: initial.email,
			phone: formatPhone(initial.phone),
			unitType: initial.unitType,
			unitNumber: initial.unitNumber ?? '',
			council: initial.council,
			description: initial.description ?? '',
			mediaLink: initial.mediaLink ?? '',
			performers: initial.performers
		});
	}
	prefill();

	type PerformerRow = { firstName?: string; lastName?: string };
	const performerRows: PerformerRow[] = $derived(
		(performers.value() ?? []).map((row) => row ?? {})
	);
	const unitNumberRequired = $derived(unitType.value() !== 'Other');

	function addPerformer() {
		performers.set([...performerRows, { firstName: '', lastName: '' }]);
	}

	function removePerformer(index: number) {
		performers.set(performerRows.filter((_, i) => i !== index));
	}
</script>

<form {...remote} enctype="multipart/form-data" class="grid gap-4">
	<FormIssues issues={remote.fields.issues()} />

	{@render children?.()}

	<Card.Card>
		<h2 class="mb-0">Lead Performer</h2>
		<p class="mb-0 text-sm text-muted-foreground">The person on stage who represents the Act.</p>

		<div class="grid gap-4 sm:grid-cols-2">
			<Field label="First name" issues={firstName.issues()}>
				{#snippet children(control)}
					<Input {...control} {...firstName.as('text')} autocomplete="given-name" required />
				{/snippet}
			</Field>

			<Field label="Last name" issues={lastName.issues()}>
				{#snippet children(control)}
					<Input {...control} {...lastName.as('text')} autocomplete="family-name" required />
				{/snippet}
			</Field>
		</div>

		<Field label="Email" issues={email.issues()}>
			{#snippet children(control)}
				<Input {...control} {...email.as('email', accountEmail)} autocomplete="email" required />
			{/snippet}
		</Field>

		<Field label="Phone" issues={phone.issues()}>
			{#snippet children(control)}
				<Input
					{...control}
					{...phone.as('tel')}
					autocomplete="tel"
					placeholder="(555) 123-4567"
					required
				/>
			{/snippet}
		</Field>
	</Card.Card>

	<Card.Card>
		<h2 class="mb-0">Unit</h2>

		<div class="grid gap-4 sm:grid-cols-2">
			<Field label="Unit type" issues={unitType.issues()}>
				{#snippet children(control)}
					<NativeSelect.Root {...control} class="w-full" {...unitType.as('select')} required>
						<NativeSelect.Option value="" disabled>Choose…</NativeSelect.Option>
						{#each unitTypes as type (type)}
							<NativeSelect.Option value={type}>{type}</NativeSelect.Option>
						{/each}
					</NativeSelect.Root>
				{/snippet}
			</Field>

			{#if unitNumberRequired}
				<Field label="Unit number" issues={unitNumber.issues()}>
					{#snippet children(control)}
						<Input {...control} {...unitNumber.as('text')} required />
					{/snippet}
				</Field>
			{/if}
		</div>

		<Field label="Council" issues={council.issues()}>
			{#snippet children(control)}
				<Input {...control} {...council.as('text')} required />
			{/snippet}
		</Field>
	</Card.Card>

	<Card.Card>
		<h2 class="mb-0">Performers</h2>
		<p class="mb-0 text-sm text-muted-foreground">
			Anyone else on stage with the Lead Performer. Leave empty for a solo Act.
		</p>

		<FormIssues issues={performers.issues()} />

		{#each performerRows as _row, index (index)}
			{const performer = $derived(performers[index])}
			<div class="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]">
				<Field label="First name" issues={performer.firstName.issues()}>
					{#snippet children(control)}
						<Input {...control} {...performer.firstName.as('text')} required />
					{/snippet}
				</Field>

				<Field label="Last name" issues={performer.lastName.issues()}>
					{#snippet children(control)}
						<Input {...control} {...performer.lastName.as('text')} required />
					{/snippet}
				</Field>

				<Button
					type="button"
					variant="outline"
					class="sm:mt-6"
					aria-label="Remove performer {index + 1}"
					onclick={() => removePerformer(index)}
				>
					Remove
				</Button>
			</div>
		{/each}

		{#if performerRows.length < maxPerformers}
			<Button type="button" variant="outline" class="self-start" onclick={addPerformer}>
				+ Add performer
			</Button>
		{/if}
	</Card.Card>

	<Field
		label="Description (optional)"
		hint="Tell us about your Act. This may be read aloud when you're introduced."
		issues={description.issues()}
	>
		{#snippet children(control)}
			<Textarea {...control} {...description.as('text')} rows={4} />
		{/snippet}
	</Field>

	<Field
		label="Media Link (optional)"
		hint="A link to the audio or video for your Act, like a YouTube or Google Drive address."
		issues={mediaLink.issues()}
	>
		{#snippet children(control)}
			<Input {...control} {...mediaLink.as('text')} inputmode="url" placeholder="https://" />
		{/snippet}
	</Field>

	<Button type="submit" size="lg" disabled={!!remote.pending}>{submitLabel}</Button>
</form>
