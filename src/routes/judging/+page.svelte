<script lang="ts">
	import { enterArea, getViewer } from '#lib/remote/account.remote.ts';
	import {
		getJudgingPanel,
		getScorableActs,
		getScoringCategories,
		submitScorecard
	} from '#lib/remote/judging.remote.ts';

	await enterArea('judging');
	const isAdmin = (await getViewer())?.role === 'admin';

	// An Admin scores on behalf of a chosen Judge; '' means nobody chosen yet.
	const panel = isAdmin ? await getJudgingPanel() : [];
	let judgeId = $state('');
	const judgeParam = $derived(isAdmin ? judgeId : undefined);

	const categories = $derived(await getScoringCategories());
	const acts = $derived(isAdmin && !judgeId ? [] : await getScorableActs(judgeParam));

	// Only the options list polls. Everything the Judge has typed lives in this component's state,
	// so a refresh never touches it.
	$effect(() => {
		if (isAdmin && !judgeId) return;
		const timer = setInterval(() => getScorableActs(judgeParam).refresh(), 3000);
		return () => clearInterval(timer);
	});

	// null means "follow the On Stage Act" until the Judge picks an Act or starts scoring.
	let pickedId = $state<string | null>(null);
	// '' is blank, which only a Bonus Category allows.
	let scores = $state<Record<number, string>>({});
	let failure = $state<string | null>(null);
	let submitting = $state(false);
	let dialog = $state<HTMLDialogElement>();

	const selectedId = $derived(pickedId ?? acts[0]?.id ?? '');
	// The Act stays shown while it is being scored, even if a refresh no longer lists it.
	let lastSeen = $state<(typeof acts)[number] | null>(null);
	const selected = $derived(
		acts.find((a) => a.id === selectedId) ?? (lastSeen?.id === selectedId ? lastSeen : null)
	);
	$effect(() => {
		if (selected) lastSeen = selected;
	});
	const options = $derived(selected && !acts.includes(selected) ? [selected, ...acts] : acts);

	const scoreOf = (id: number) => scores[id] ?? '';
	const complete = $derived(categories.every((c) => c.bonus || scoreOf(c.id) !== ''));
	const total = $derived(categories.reduce((sum, c) => sum + Number(scoreOf(c.id) || 0), 0));
	const maximumTotal = $derived(categories.reduce((sum, c) => sum + c.maximum, 0));

	const name = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;
	const label = (a: { stageNumber: number; firstName: string; lastName: string }) =>
		`#${a.stageNumber} ${name(a)}`;

	// A different Judge means a different Scorecard, so nothing typed carries over.
	function chooseJudge(id: string) {
		judgeId = id;
		pickedId = null;
		scores = {};
		failure = null;
		lastSeen = null;
	}

	function pick(id: string) {
		pickedId = id;
		scores = {};
		failure = null;
	}

	function score(id: number, value: string) {
		// Lock in the selection so a new On Stage Act never swaps it out mid-Scorecard.
		pickedId = selectedId;
		scores[id] = value;
	}

	async function submit() {
		if (!selected) return;
		submitting = true;
		failure = null;
		try {
			await submitScorecard({
				judgeId: judgeParam,
				actId: selected.id,
				scores: categories.map((c) => ({
					categoryId: c.id,
					score: scoreOf(c.id) === '' ? null : Number(scoreOf(c.id))
				}))
			});
			dialog?.close();
			pickedId = null;
			scores = {};
			lastSeen = null;
		} catch (e) {
			dialog?.close();
			failure = (e as { body?: { message?: string } })?.body?.message ?? 'Something went wrong.';
			getScorableActs(judgeParam).refresh();
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Judging · Winterfest Talent Show</title>
</svelte:head>

<h1>Judging</h1>
<p><a href="/judging/scorecards">My Scorecards</a></p>

{#if failure}
	<p class="issue" role="alert">{failure}</p>
{/if}

{#if isAdmin}
	<label>
		Scoring for
		<select value={judgeId} onchange={(e) => chooseJudge(e.currentTarget.value)}>
			<option value="" disabled>Choose a Judge</option>
			{#each panel as judge (judge.id)}
				<option value={judge.id}>{judge.name}</option>
			{/each}
		</select>
	</label>
{/if}

{#if isAdmin && !judgeId}
	<p>Choose the Judge you are entering a Scorecard for.</p>
{:else if options.length === 0}
	<p>There are no Acts to score right now. New Acts appear here when they go on stage.</p>
{:else}
	<label>
		Act
		<select value={selectedId} onchange={(e) => pick(e.currentTarget.value)}>
			{#each options as act, index (act.id)}
				<option value={act.id}>
					{label(act)}{index === 0 && act.status === 'checked_in' ? ' (On Stage)' : ''}
				</option>
			{/each}
		</select>
	</label>

	{#if selected}
		<section class="act" aria-label="About this Act">
			<h2>{label(selected)}</h2>
			{#if selected.performers.length > 0}
				<p>Performers: {selected.performers.map(name).join(', ')}</p>
			{/if}
			<p>{selected.description || 'No description.'}</p>
		</section>

		<form
			onsubmit={(e) => {
				e.preventDefault();
				dialog?.showModal();
			}}
		>
			{#each categories as c (c.id)}
				<fieldset>
					<legend>
						{c.name} (0 to {c.maximum}){c.bonus ? ', optional' : ''}
					</legend>
					<div class="choices">
						{#if c.bonus}
							<label class="choice">
								<input
									type="radio"
									name="category-{c.id}"
									value=""
									checked={scoreOf(c.id) === ''}
									onchange={() => score(c.id, '')}
								/>
								Blank
							</label>
						{/if}
						{#each { length: c.maximum + 1 }, value (value)}
							<label class="choice">
								<input
									type="radio"
									name="category-{c.id}"
									value={String(value)}
									checked={scoreOf(c.id) === String(value)}
									onchange={() => score(c.id, String(value))}
								/>
								{value}
							</label>
						{/each}
					</div>
				</fieldset>
			{/each}

			<button class="primary" disabled={!complete || submitting}>Review Scorecard</button>
		</form>

		<dialog bind:this={dialog} aria-labelledby="confirm-title">
			<h2 id="confirm-title">Submit this Scorecard?</h2>
			<p><strong>{label(selected)}</strong></p>
			<table>
				<tbody>
					{#each categories as c (c.id)}
						<tr>
							<th scope="row">{c.name}</th>
							<td>{scoreOf(c.id) || '0'} / {c.maximum}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr>
						<th scope="row">Scorecard Total</th>
						<td>{total} / {maximumTotal}</td>
					</tr>
				</tfoot>
			</table>
			<p>
				You can't change a Scorecard after you submit it. Only an Admin can change it afterwards.
			</p>
			<div class="buttons">
				<button type="button" onclick={() => dialog?.close()}>Go back</button>
				<button type="button" class="primary" disabled={submitting} onclick={submit}>
					Submit Scorecard
				</button>
			</div>
		</dialog>
	{/if}
{/if}

<style>
	.act {
		margin: 1rem 0;
		padding: 0.75rem 1rem;
		border: 1px solid #d0d0cc;
		border-radius: 0.5rem;
		background: white;
	}

	fieldset {
		margin: 0 0 1rem;
	}

	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.choice {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 0.5rem;
		margin: 0;
		border: 1px solid #8a8a8a;
		border-radius: 0.375rem;
		background: white;
	}

	.buttons {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
	}

	button {
		min-height: 2.75rem;
	}

	button:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}

	table {
		width: 100%;
		margin-bottom: 1rem;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.25rem 0;
		text-align: left;
	}
</style>
