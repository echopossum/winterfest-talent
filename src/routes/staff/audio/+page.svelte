<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getAudioList } from '#lib/remote/audio.remote.ts';

	await enterArea('staff');

	const tracks = $derived(await getAudioList());

	// Keep the list in sync with new uploads.
	$effect(() => {
		const timer = setInterval(() => getAudioList().refresh(), 3000);
		return () => clearInterval(timer);
	});

	let since = $state('');
	const changedHref = $derived(
		since
			? `/staff/audio/download-changed?since=${encodeURIComponent(new Date(since).toISOString())}`
			: null
	);

	const stage = (n: number) => String(n).padStart(3, '0');
	const uploaded = (date: Date) => date.toLocaleString();
	const megabytes = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
</script>

<svelte:head>
	<title>Audio · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/staff">Staff</a></p>
<h1>Audio</h1>

<div class="downloads">
	<a class="button" href="/staff/audio/download-all" download>Download all (zip)</a>

	<div class="changed">
		<label>
			Changed since
			<input type="datetime-local" bind:value={since} />
		</label>
		{#if changedHref}
			<a class="button" href={changedHref} download>Download changed (zip)</a>
		{:else}
			<span class="hint">Choose a time to download only newer tracks.</span>
		{/if}
	</div>
</div>

{#if tracks.length === 0}
	<p>No Audio Tracks have been uploaded yet.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>#</th>
				<th>Lead Performer</th>
				<th>File</th>
				<th>Size</th>
				<th>Uploaded</th>
				<th><span class="visually-hidden">Download</span></th>
			</tr>
		</thead>
		<tbody>
			{#each tracks as track (track.actId)}
				<tr>
					<td>{stage(track.stageNumber)}</td>
					<td>{track.firstName} {track.lastName}</td>
					<td>{track.originalFilename}</td>
					<td>{megabytes(track.size)}</td>
					<td>{uploaded(track.uploadedAt)}</td>
					<td>
						<a href={`/staff/audio/download/${track.actId}`} download>
							Download<span class="visually-hidden"> {track.downloadName}</span>
						</a>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.downloads {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 1.5rem;
		margin-block: 1rem;
	}

	.changed {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.75rem;
	}

	.button {
		display: inline-block;
		padding: 0.75rem 1rem;
		border-radius: 0.375rem;
		background: #10325c;
		color: white;
		text-decoration: none;
	}

	.hint {
		color: #555;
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
