<script lang="ts">
	import { judgeScorecardTotals } from '#lib/results-display.ts';
	import { getActScorecards } from '#lib/remote/admin-scorecards.remote.ts';
	import { getJudgingPanel } from '#lib/remote/judging.remote.ts';

	let { actId }: { actId: string } = $props();

	const lines = $derived(
		judgeScorecardTotals(await getJudgingPanel(), await getActScorecards(actId))
	);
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
