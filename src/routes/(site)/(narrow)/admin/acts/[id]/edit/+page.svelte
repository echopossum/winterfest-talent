<script lang="ts">
	import { formatStageNumber } from '#lib/act-display.ts';
	import { page } from '$app/state';
	import ActForm from '#lib/components/ActForm.svelte';
	import { enterArea, getViewer } from '#lib/remote/account.remote.ts';
	import { adminEdit, getAdminAct } from '#lib/remote/admin-acts.remote.ts';

	await enterArea('admin');

	const viewer = $derived(await getViewer());
	const act = $derived(await getAdminAct(page.params.id ?? ''));
	const pageTitle = $derived(act ? `Edit #${act.stageNumber}` : 'Act not found');
</script>

<svelte:head>
	<title>{pageTitle} · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin/acts">← Acts</a></p>

{#if viewer && act}
	<h1>Edit Act {formatStageNumber(act.stageNumber)}</h1>
	<p>The Stage Number and state stay the same.</p>
	<ActForm remote={adminEdit} accountEmail={act.email} submitLabel="Save changes" initial={act}>
		<input {...adminEdit.fields.actId.as('hidden', act.id)} />
	</ActForm>
	<p><a href="/admin/acts/{act.id}">Cancel</a></p>
{:else}
	<h1>Act not found</h1>
{/if}
