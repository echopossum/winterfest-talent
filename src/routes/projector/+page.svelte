<script lang="ts">
	import { getProjectorView } from '#lib/remote/projector.remote.ts';

	const view = $derived(await getProjectorView());

	// Pick up check-ins and backstage changes within a few seconds.
	$effect(() => {
		const timer = setInterval(() => getProjectorView().refresh(), 3000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<title>Running Order · Winterfest Talent Show</title>
</svelte:head>

<main class="board">
	{#if view.onStage}
		<section aria-labelledby="on-stage">
			<h1 id="on-stage">On Stage</h1>
			<p class="on-stage">
				<span class="stage">#{view.onStage.stageNumber}</span>
				<span>{view.onStage.name}</span>
				{#if view.onStage.unit}<span class="unit">{view.onStage.unit}</span>{/if}
			</p>
		</section>

		{#if view.next.length > 0}
			<section aria-labelledby="up-next">
				<h2 id="up-next">Up next</h2>
				<ol class="next">
					{#each view.next as act (act.stageNumber)}
						<li>
							<span class="stage">#{act.stageNumber}</span>
							<span>{act.name}</span>
							{#if act.unit}<span class="unit">{act.unit}</span>{/if}
						</li>
					{/each}
				</ol>
				{#if view.more > 0}
					<p class="more">+{view.more} more</p>
				{/if}
			</section>
		{/if}
	{:else}
		<h1>Running Order</h1>
		<p class="empty">No Acts are waiting to perform yet. Check back soon.</p>
	{/if}
</main>

<style>
	.board {
		font-size: clamp(1.25rem, 2.5vw, 2.25rem);
		line-height: 1.3;
	}

	h1 {
		font-size: 1.25em;
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}

	h2 {
		font-size: 1em;
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}

	.on-stage {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 1rem;
		margin: 0 0 2rem;
		font-size: 2.5em;
		font-weight: 700;
	}

	.next {
		display: grid;
		gap: 0.5rem;
		padding: 0;
		list-style: none;
	}

	.next li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 1rem;
	}

	.stage {
		color: #10325c;
		font-weight: 700;
	}

	.unit {
		color: #444;
	}

	.more,
	.empty {
		color: #444;
		font-size: 1.1em;
	}
</style>
