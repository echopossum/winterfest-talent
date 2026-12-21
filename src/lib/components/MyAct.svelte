<script lang="ts">
	import { formatPhone, formatStageNumber, statusLabels, unitOrOther } from '#lib/act-display.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import FormIssues from '#lib/components/FormIssues.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { withdraw } from '#lib/remote/act.remote.ts';
	import type { getMyAct } from '#lib/remote/act.remote.ts';

	type Act = NonNullable<Awaited<ReturnType<typeof getMyAct>>>;

	let { act }: { act: Act } = $props();

	let withdrawForm = $state<HTMLFormElement>();
</script>

<section
	class="mb-8 rounded-xl bg-roundel-deep p-5 text-center text-white"
	aria-labelledby="stage-number-label"
>
	<p id="stage-number-label" class="mb-0 font-bold tracking-widest uppercase">Your Stage Number</p>
	<p class="mb-0 text-6xl leading-tight font-extrabold">{formatStageNumber(act.stageNumber)}</p>
	<p class="mb-0">This is the number you'll be called to the stage by. It never changes.</p>
</section>

<Card.Card class="mb-6">
	<h2 class="mb-0">Your Act</h2>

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
			<dd class="m-0 whitespace-pre-line">{act.description}</dd>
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

{#if act.lock === null}
	<div class="flex flex-wrap gap-3">
		<a class={buttonVariants({ variant: 'outline', size: 'lg' })} href="/act/edit">
			Edit your Act
		</a>

		<form {...withdraw} bind:this={withdrawForm}>
			<FormIssues issues={withdraw.fields.issues()} />
			<ConfirmDialog
				triggerLabel="Withdraw your Act"
				title="Withdraw your Act?"
				description="Withdrawing takes your Act out of the show, and Stage Number {formatStageNumber(
					act.stageNumber
				)} is never reused. You can register a new Act afterwards while registration is open."
				confirmLabel="Yes, withdraw my Act"
				onconfirm={() => withdrawForm?.requestSubmit()}
			/>
		</form>
	</div>
{:else if act.lock === 'act_locked'}
	<p class="border-l-4 border-destructive bg-card p-4" role="status">
		Your Act is {statusLabels[act.status]}, so it is locked. To change or withdraw it, ask an Admin.
	</p>
{:else}
	<p class="border-l-4 border-destructive bg-card p-4" role="status">
		Registration is closed right now, so your Act can't be changed. To change or withdraw it, ask an
		Admin.
	</p>
{/if}
