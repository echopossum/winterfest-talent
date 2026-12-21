<script lang="ts">
	import { page } from '$app/state';
	import {
		adminStatusLabel,
		formatPhone,
		formatStageNumber,
		shortName,
		unitOrOther
	} from '#lib/act-display.ts';
	import ActScorecards from '#lib/components/ActScorecards.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import FormIssues from '#lib/components/FormIssues.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { createPending } from '#lib/pending.svelte.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { adminRestore, adminWithdraw, getAdminAct } from '#lib/remote/admin-acts.remote.ts';

	await enterArea('admin');

	const actId = $derived(page.params.id ?? '');
	const act = $derived(await getAdminAct(actId));

	const pageTitle = $derived(
		act ? `${formatStageNumber(act.stageNumber)} ${shortName(act)}` : 'Act not found'
	);
	const pending = createPending();
	// Any action on this page in flight, whether a command or a form, locks them all.
	const locked = $derived(pending.busy || adminWithdraw.pending > 0 || adminRestore.pending > 0);

	let withdrawForm = $state<HTMLFormElement>();
	let restoreForm = $state<HTMLFormElement>();
</script>

<svelte:head>
	<title>{pageTitle} · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin/acts">← Acts</a></p>

{#if !act}
	<h1>Act not found</h1>
{:else}
	<h1>Act {formatStageNumber(act.stageNumber)}</h1>
	<p>
		State:
		<Badge variant={act.status === 'withdrawn' ? 'destructive' : 'secondary'}>
			{adminStatusLabel(act)}
		</Badge>
	</p>

	<Card.Card class="mb-4">
		<dl class="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
			<dt class="font-bold">Lead Performer</dt>
			<dd class="m-0">{act.firstName} {act.lastName}</dd>

			{#if act.performers.length > 0}
				<dt class="font-bold">Performers</dt>
				<dd class="m-0">
					<ul class="mb-0">
						{#each act.performers as performer, index (index)}
							<li>{performer.firstName} {performer.lastName}</li>
						{/each}
					</ul>
				</dd>
			{/if}

			<dt class="font-bold">Unit</dt>
			<dd class="m-0">{unitOrOther(act)} · {act.council}</dd>

			<dt class="font-bold">Email</dt>
			<dd class="m-0 break-all">{act.email}</dd>

			<dt class="font-bold">Phone</dt>
			<dd class="m-0">{formatPhone(act.phone)}</dd>

			{#if act.description}
				<dt class="font-bold">Description</dt>
				<dd class="m-0">{act.description}</dd>
			{/if}

			<dt class="font-bold">Media Link</dt>
			<dd class="m-0 break-all">
				{#if act.mediaLink}
					<a href={act.mediaLink} target="_blank" rel="noopener noreferrer">{act.mediaLink}</a>
				{:else}
					None
				{/if}
			</dd>
		</dl>
	</Card.Card>

	<div class="mb-6 flex flex-wrap gap-3">
		<a class={buttonVariants({ variant: 'outline', size: 'lg' })} href="/admin/acts/{act.id}/edit">
			Edit this Act
		</a>

		{#if act.status === 'withdrawn'}
			<form {...adminRestore} bind:this={restoreForm}>
				<FormIssues issues={adminRestore.fields.issues()} />
				<input {...adminRestore.fields.actId.as('hidden', act.id)} />
				<ConfirmDialog
					triggerLabel="Restore Act"
					triggerSize="lg"
					disabled={locked}
					busy={adminRestore.pending > 0}
					title="Restore this Act?"
					description={act.restoreOutcome === 'performed'
						? `This Act had Performed. Restoring returns it to Performed with its Scorecards and Stage Number #${act.stageNumber}.`
						: `Restoring returns this Act to Registered with Stage Number #${act.stageNumber}. It will need to check in again.`}
					confirmLabel="Restore Act"
					variant="default"
					onconfirm={() => restoreForm?.requestSubmit()}
				/>
			</form>
		{:else}
			<form {...adminWithdraw} bind:this={withdrawForm}>
				<FormIssues issues={adminWithdraw.fields.issues()} />
				<input {...adminWithdraw.fields.actId.as('hidden', act.id)} />
				<ConfirmDialog
					triggerLabel="Withdraw this Act"
					disabled={locked}
					busy={adminWithdraw.pending > 0}
					title="Withdraw this Act?"
					description="Stage Number {formatStageNumber(
						act.stageNumber
					)} stays reserved. You can restore the Act later."
					confirmLabel="Yes, withdraw this Act"
					onconfirm={() => withdrawForm?.requestSubmit()}
				/>
			</form>
		{/if}
	</div>

	<section id="scorecards">
		<h2>Scorecards</h2>
		<ActScorecards actId={act.id} {pending} {locked} />
	</section>
{/if}
