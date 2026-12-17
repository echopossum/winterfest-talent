<script lang="ts">
	import { statusLabels, unitLabel } from '#lib/act-display.ts';
	import { removeAudio, replaceAudio, withdraw } from '#lib/remote/act.remote.ts';
	import type { getMyAct } from '#lib/remote/act.remote.ts';

	type Act = NonNullable<Awaited<ReturnType<typeof getMyAct>>>;

	let { act }: { act: Act } = $props();
</script>

<section class="stage-number" aria-labelledby="stage-number-label">
	<p id="stage-number-label">Your Stage Number</p>
	<p class="number">#{act.stageNumber}</p>
	<p>This is the number you'll be called to the stage by. It never changes.</p>
</section>

<h2>Your Act</h2>

<dl>
	<dt>Lead Performer</dt>
	<dd>{act.firstName} {act.lastName}</dd>

	{#if act.performers.length > 0}
		<dt>Performers</dt>
		<dd>
			<ul>
				{#each act.performers as performer, index (index)}
					<li>{performer.firstName} {performer.lastName}</li>
				{/each}
			</ul>
		</dd>
	{/if}

	<dt>Unit</dt>
	<dd>{unitLabel(act) ?? 'Other'} · {act.council}</dd>

	<dt>Email</dt>
	<dd>{act.email}</dd>

	<dt>Phone</dt>
	<dd>{act.phone}</dd>

	{#if act.description}
		<dt>Description</dt>
		<dd class="description">{act.description}</dd>
	{/if}

	<dt>Media Link</dt>
	<dd>
		{#if act.mediaLink}
			<a href={act.mediaLink} target="_blank" rel="noopener noreferrer">{act.mediaLink}</a>
		{:else}
			None
		{/if}
	</dd>

	<dt>Audio Track</dt>
	<dd>{act.audioFilename ?? 'None'}</dd>
</dl>

{#if act.lock === null}
	<p><a class="button" href="/act/edit">Edit your Act</a></p>

	<details class="audio">
		<summary>{act.audioFilename ? 'Replace your Audio Track' : 'Add an Audio Track'}</summary>
		<form {...replaceAudio} enctype="multipart/form-data">
			{#each replaceAudio.fields.issues() ?? [] as issue (issue.message)}
				<p class="issue" role="alert">{issue.message}</p>
			{/each}
			<label>
				Audio file (mp3, m4a/aac, wav, ogg, or flac, up to 100 MB)
				<input
					{...replaceAudio.fields.audio.as('file')}
					accept=".mp3,.m4a,.aac,.wav,.ogg,.flac,audio/*"
					required
				/>
				{#each replaceAudio.fields.audio.issues() ?? [] as issue (issue.message)}
					<span class="issue">{issue.message}</span>
				{/each}
			</label>
			<button disabled={!!replaceAudio.pending}>{act.audioFilename ? 'Replace' : 'Upload'}</button>
		</form>
		{#if act.audioFilename}
			<form {...removeAudio}>
				{#each removeAudio.fields.issues() ?? [] as issue (issue.message)}
					<p class="issue" role="alert">{issue.message}</p>
				{/each}
				<button class="danger" disabled={!!removeAudio.pending}>Remove {act.audioFilename}</button>
			</form>
		{/if}
	</details>

	<details class="withdraw">
		<summary>Withdraw your Act</summary>
		<form {...withdraw}>
			{#each withdraw.fields.issues() ?? [] as issue (issue.message)}
				<p class="issue" role="alert">{issue.message}</p>
			{/each}
			<p>
				Withdrawing takes your Act out of the show, and Stage Number #{act.stageNumber} is never reused.
				You can register a new Act afterwards while registration is open.
			</p>
			<button class="danger" disabled={!!withdraw.pending}>Yes, withdraw my Act</button>
		</form>
	</details>
{:else if act.lock === 'act_locked'}
	<p class="notice" role="status">
		Your Act is {statusLabels[act.status]}, so it is locked. To change or withdraw it, ask an Admin.
	</p>
{:else}
	<p class="notice" role="status">
		Registration is closed right now, so your Act can't be changed. To change or withdraw it, ask an
		Admin.
	</p>
{/if}

<style>
	.notice {
		margin-top: 1.5rem;
		padding: 1rem;
		border-left: 4px solid #c8102e;
		background: white;
	}

	.button {
		display: inline-block;
		padding: 0.5rem 1rem;
		border: 2px solid #10325c;
		border-radius: 0.375rem;
		color: #10325c;
		font-weight: 700;
		text-decoration: none;
	}

	.audio,
	.withdraw {
		margin-top: 1.5rem;
	}

	.audio summary,
	.withdraw summary {
		cursor: pointer;
		font-weight: 700;
	}

	.danger {
		padding: 0.5rem 1rem;
		border: 0;
		border-radius: 0.375rem;
		background: #c8102e;
		color: white;
		font-weight: 700;
	}

	.stage-number {
		margin-bottom: 2rem;
		padding: 1.25rem;
		border-radius: 0.5rem;
		background: #10325c;
		color: white;
		text-align: center;
	}

	.stage-number p {
		margin: 0;
	}

	#stage-number-label {
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.number {
		font-size: 4rem;
		font-weight: 800;
		line-height: 1.1;
	}

	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.5rem 1.5rem;
	}

	dt {
		font-weight: 700;
	}

	dd {
		margin: 0;
	}

	ul {
		margin: 0;
		padding-left: 1.25rem;
	}

	.description {
		white-space: pre-line;
	}
</style>
