<script lang="ts">
	import { getActJudgeScorecards } from '#lib/remote/results.remote.ts';

	let { actId }: { actId: string } = $props();

	const lines = $derived(await getActJudgeScorecards(actId));
</script>

{#if lines.length === 0}
	<p>The Judging Panel has no Judges.</p>
{:else}
	<ul class="space-y-1">
		{#each lines as line (line.judgeId)}
			<li>
				<strong>{line.judgeName}:</strong>
				{#if line.total === null}
					<span class="text-destructive font-bold">Scorecard missing</span>
				{:else}
					Scorecard Total {line.total}
				{/if}
			</li>
		{/each}
	</ul>
{/if}
