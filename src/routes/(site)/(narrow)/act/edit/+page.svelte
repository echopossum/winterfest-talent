<script lang="ts">
	import { formatStageNumber } from '#lib/act-display.ts';
	import { goto } from '$app/navigation';
	import ActForm from '#lib/components/ActForm.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import { getViewer } from '#lib/remote/account.remote.ts';
	import { edit, getMyAct } from '#lib/remote/act.remote.ts';

	const viewer = $derived(await getViewer());
	const act = $derived(viewer ? await getMyAct() : null);

	// Only an unlocked Act can be edited here; anything else goes back to the home page.
	$effect(() => {
		if (!viewer || !act || act.lock !== null) goto('/');
	});
</script>

<svelte:head>
	<title>Edit your Act · Winterfest Talent Show</title>
</svelte:head>

{#if viewer && act && act.lock === null}
	<p><a href="/">← Home</a></p>
	<h1>Edit your Act</h1>
	<p>Stage Number {formatStageNumber(act.stageNumber)} stays the same.</p>
	<ActForm remote={edit} accountEmail={viewer.email} submitLabel="Save changes" initial={act} />
	<p class="mt-4"><a class={buttonVariants({ variant: 'outline' })} href="/">Cancel</a></p>
{/if}
