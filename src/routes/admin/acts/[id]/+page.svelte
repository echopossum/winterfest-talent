<script lang="ts">
	import { page } from '$app/state';
	import { statusLabels, unitLabel } from '#lib/act-display.ts';
	import ActScorecards from '#lib/components/ActScorecards.svelte';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		adminRemoveAudio,
		adminReplaceAudio,
		adminRestore,
		adminWithdraw,
		getAdminAct
	} from '#lib/remote/admin-acts.remote.ts';

	await enterArea('admin');

	const actId = $derived(page.params.id ?? '');
	const act = $derived(await getAdminAct(actId));
</script>

<p><a href="/admin/acts">Back to Acts</a></p>

{#if !act}
	<h1>Act not found</h1>
{:else}
	<h1>Act #{act.stageNumber}</h1>
	<p>State: <strong>{statusLabels[act.status]}</strong></p>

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
			<dd>{act.description}</dd>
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

	<p><a href="/admin/acts/{act.id}/edit">Edit this Act</a></p>

	<h2>Audio Track</h2>
	<form {...adminReplaceAudio} enctype="multipart/form-data">
		{#each adminReplaceAudio.fields.issues() ?? [] as issue (issue.message)}
			<p class="issue" role="alert">{issue.message}</p>
		{/each}
		<input {...adminReplaceAudio.fields.actId.as('hidden', act.id)} />
		<label>
			Audio file (mp3, m4a/aac, wav, ogg, or flac, up to 100 MB)
			<input
				{...adminReplaceAudio.fields.audio.as('file')}
				accept=".mp3,.m4a,.aac,.wav,.ogg,.flac,audio/*"
				required
			/>
			{#each adminReplaceAudio.fields.audio.issues() ?? [] as issue (issue.message)}
				<span class="issue">{issue.message}</span>
			{/each}
		</label>
		<button disabled={!!adminReplaceAudio.pending}>
			{act.audioFilename ? 'Replace' : 'Upload'}
		</button>
	</form>
	{#if act.audioFilename}
		<form {...adminRemoveAudio}>
			{#each adminRemoveAudio.fields.issues() ?? [] as issue (issue.message)}
				<p class="issue" role="alert">{issue.message}</p>
			{/each}
			<input {...adminRemoveAudio.fields.actId.as('hidden', act.id)} />
			<button disabled={!!adminRemoveAudio.pending}>Remove {act.audioFilename}</button>
		</form>
	{/if}

	{#if act.status === 'withdrawn'}
		<h2>Restore</h2>
		<form {...adminRestore}>
			{#each adminRestore.fields.issues() ?? [] as issue (issue.message)}
				<p class="issue" role="alert">{issue.message}</p>
			{/each}
			<input {...adminRestore.fields.actId.as('hidden', act.id)} />
			{#if act.performedAt}
				<p>
					This Act had Performed. Restoring returns it to Performed with its Scorecards and Stage
					Number #{act.stageNumber}.
				</p>
			{:else}
				<p>
					Restoring returns this Act to Registered with Stage Number #{act.stageNumber}. It will
					need to check in again.
				</p>
			{/if}
			<button disabled={!!adminRestore.pending}>Restore Act</button>
		</form>
	{:else}
		<h2>Withdraw</h2>
		<details>
			<summary>Withdraw this Act</summary>
			<form {...adminWithdraw}>
				{#each adminWithdraw.fields.issues() ?? [] as issue (issue.message)}
					<p class="issue" role="alert">{issue.message}</p>
				{/each}
				<input {...adminWithdraw.fields.actId.as('hidden', act.id)} />
				<p>Stage Number #{act.stageNumber} stays reserved. You can restore the Act later.</p>
				<button disabled={!!adminWithdraw.pending}>Yes, withdraw this Act</button>
			</form>
		</details>
	{/if}

	<section id="scorecards">
		<h2>Scorecards</h2>
		<ActScorecards actId={act.id} />
	</section>
{/if}
