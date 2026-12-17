<script lang="ts">
	import type { Snippet } from 'svelte';
	import { unitTypes, type UnitType } from '#lib/act-display.ts';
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
		audioFilename?: string | null;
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
		performers,
		audio
	} = $derived(remote.fields);

	// Prefill once, when editing.
	function prefill() {
		if (!initial) return;
		remote.fields.set({
			firstName: initial.firstName,
			lastName: initial.lastName,
			email: initial.email,
			phone: initial.phone,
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

{#snippet fieldIssues(issues: { message: string }[] | undefined)}
	{#each issues ?? [] as issue (issue.message)}
		<span class="issue">{issue.message}</span>
	{/each}
{/snippet}

<form {...remote} enctype="multipart/form-data">
	{#each remote.fields.issues() ?? [] as issue (issue.message)}
		<p class="issue" role="alert">{issue.message}</p>
	{/each}

	{@render children?.()}

	<fieldset>
		<legend>Lead Performer</legend>
		<p class="hint">The person on stage who represents the Act.</p>

		<div class="pair">
			<label>
				First name
				<input {...firstName.as('text')} autocomplete="given-name" required />
				{@render fieldIssues(firstName.issues())}
			</label>

			<label>
				Last name
				<input {...lastName.as('text')} autocomplete="family-name" required />
				{@render fieldIssues(lastName.issues())}
			</label>
		</div>

		<label>
			Email
			<input {...email.as('email', accountEmail)} autocomplete="email" required />
			{@render fieldIssues(email.issues())}
		</label>

		<label>
			Phone
			<input {...phone.as('tel')} autocomplete="tel" placeholder="(555) 123-4567" required />
			{@render fieldIssues(phone.issues())}
		</label>
	</fieldset>

	<fieldset>
		<legend>Unit</legend>

		<div class="pair">
			<label>
				Unit type
				<select {...unitType.as('select')} required>
					<option value="" disabled>Choose…</option>
					{#each unitTypes as type (type)}
						<option value={type}>{type}</option>
					{/each}
				</select>
				{@render fieldIssues(unitType.issues())}
			</label>

			<label>
				Unit number {#if !unitNumberRequired}<span class="hint">(not needed for Other)</span>{/if}
				<input {...unitNumber.as('text')} required={unitNumberRequired} />
				{@render fieldIssues(unitNumber.issues())}
			</label>
		</div>

		<label>
			Council
			<input {...council.as('text')} required />
			{@render fieldIssues(council.issues())}
		</label>
	</fieldset>

	<fieldset>
		<legend>Performers</legend>
		<p class="hint">Anyone else on stage with the Lead Performer. Leave empty for a solo Act.</p>

		{#each performerRows as _row, index (index)}
			{@const performer = performers[index]}
			<div class="pair performer">
				<label>
					First name
					<input {...performer.firstName.as('text')} required />
					{@render fieldIssues(performer.firstName.issues())}
				</label>

				<label>
					Last name
					<input {...performer.lastName.as('text')} required />
					{@render fieldIssues(performer.lastName.issues())}
				</label>

				<button
					type="button"
					class="remove"
					aria-label="Remove performer {index + 1}"
					onclick={() => removePerformer(index)}
				>
					Remove
				</button>
			</div>
		{/each}

		<button type="button" class="secondary" onclick={addPerformer}>+ Add performer</button>
	</fieldset>

	<label>
		Description (optional)
		<span class="hint">Tell us about your Act. This may be read aloud when you're introduced.</span>
		<textarea {...description.as('text')} rows="4"></textarea>
		{@render fieldIssues(description.issues())}
	</label>

	<label>
		Media Link (optional)
		<span class="hint">
			A link to the music or video for your Act, like a YouTube or Google Drive address.
		</span>
		<input {...mediaLink.as('text')} inputmode="url" placeholder="https://" />
		{@render fieldIssues(mediaLink.issues())}
	</label>

	<label>
		Audio Track (optional)
		<span class="hint">
			Music for your Act: mp3, m4a/aac, wav, ogg, or flac, up to 100 MB.
			{#if initial?.audioFilename}Choosing a file replaces {initial.audioFilename}.{/if}
		</span>
		<input {...audio.as('file')} accept=".mp3,.m4a,.aac,.wav,.ogg,.flac,audio/*" />
		{@render fieldIssues(audio.issues())}
	</label>

	<button class="primary" disabled={!!remote.pending}>{submitLabel}</button>
</form>

<style>
	fieldset {
		margin: 0 0 1.5rem;
		padding: 1rem;
		border: 1px solid #c4c4c4;
		border-radius: 0.5rem;
	}

	legend {
		padding: 0 0.25rem;
		font-weight: 700;
	}

	.hint {
		margin: 0 0 0.75rem;
		color: #555;
		font-weight: 400;
	}

	label .hint {
		margin: 0;
	}

	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0 1rem;
	}

	.performer {
		grid-template-columns: 1fr 1fr auto;
		align-items: start;
	}

	.remove {
		margin-top: 1.75rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid #8a8a8a;
		border-radius: 0.375rem;
		background: white;
	}

	.secondary {
		padding: 0.5rem 1rem;
		border: 2px solid #10325c;
		border-radius: 0.375rem;
		background: white;
		color: #10325c;
		font-weight: 700;
	}
</style>
