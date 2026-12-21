<script lang="ts">
	import Alert from '#lib/components/Alert.svelte';
	import { errorMessage } from '#lib/remote-error.ts';
	import {
		actTitle,
		formatStageNumber,
		leadName,
		scorableStatusLabels,
		shortName
	} from '#lib/act-display.ts';
	import Field from '#lib/components/Field.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import { enterArea, getViewer } from '#lib/remote/account.remote.ts';
	import {
		getJudgingPanel,
		getScorableActs,
		getScoringCategories,
		submitScorecard
	} from '#lib/remote/judging.remote.ts';
	import { selectAct } from '#lib/judging-selection.ts';
	import { categoriesToScore, confirmTitle, reviewScoreLabel } from '#lib/scorecard-review.ts';

	await enterArea('judging');
	const isAdmin = (await getViewer())?.role === 'admin';

	// An Admin scores on behalf of a chosen Judge; '' means nobody chosen yet.
	const panel = isAdmin ? await getJudgingPanel() : [];
	let judgeId = $state('');
	const judgeParam = $derived(isAdmin ? judgeId : undefined);

	const categories = $derived(await getScoringCategories());
	const scorable = $derived(
		isAdmin && !judgeId ? { acts: [], defaultActId: null } : await getScorableActs(judgeParam)
	);

	// Only the options list polls. Everything the Judge has typed lives in this component's state,
	// so a refresh never touches it.
	$effect(() => {
		if (isAdmin && !judgeId) return;
		const timer = setInterval(() => getScorableActs(judgeParam).refresh(), 3000);
		return () => clearInterval(timer);
	});

	// The Act on screen, or null while the default has yet to go on screen. Held as a copy so it
	// stays shown while being scored even if a refresh no longer lists it.
	let onScreen = $state.raw<(typeof scorable.acts)[number] | null>(null);
	// Acts submitted from this page. A refresh may still list one (even as the default) until the
	// list drops it, so the selection ignores them.
	let submitted = $state.raw<string[]>([]);
	// The Act a pending discard-and-switch goes to, captured when the dialog opens.
	let switchTo = $state.raw<(typeof scorable.acts)[number] | null>(null);
	// '' is blank, which only a Bonus Category allows.
	let scores = $state<Record<number, string>>({});
	let failure = $state<string | null>(null);
	let submitting = $state(false);
	let confirming = $state(false);
	let confirmingSwitch = $state(false);

	// A big tap target (48 px); the radio itself is visually hidden but stays keyboard focusable.
	const choice =
		'mb-0 flex h-12 min-w-12 cursor-pointer items-center justify-center rounded-md border border-input bg-card px-3 text-lg font-bold select-none has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring';

	const view = $derived(
		selectAct({
			acts: scorable.acts,
			defaultActId: scorable.defaultActId,
			exclude: submitted,
			onScreen
		})
	);
	const selected = $derived(view.selected);
	// An Act is fixed as soon as it is on screen, so a new default never swaps it out. An effect is
	// needed because the default arrives by poll, not by user input.
	$effect(() => {
		if (!onScreen && selected) onScreen = selected;
	});

	const scoreOf = (id: number) => scores[id] ?? '';
	const unscored = $derived(categoriesToScore(categories, scores));
	const complete = $derived(unscored.length === 0);
	// Set by a review attempt with Categories unscored, so they are marked only after trying.
	let attempted = $state(false);
	const judgeName = $derived(isAdmin ? panel.find((j) => j.id === judgeId)?.name : undefined);
	const total = $derived(categories.reduce((sum, c) => sum + Number(scoreOf(c.id) || 0), 0));
	const maximumTotal = $derived(categories.reduce((sum, c) => sum + c.maximum, 0));

	// A different Judge means a different Scorecard, so nothing typed carries over.
	function chooseJudge(id: string) {
		judgeId = id;
		onScreen = null;
		submitted = [];
		scores = {};
		failure = null;
		attempted = false;
	}

	function pick(id: string) {
		const act = view.options.find((a) => a.id === id);
		if (!act) return;
		onScreen = act;
		// Acts the list has dropped no longer need ignoring.
		submitted = submitted.filter((id) => scorable.acts.some((a) => a.id === id));
		scores = {};
		failure = null;
		attempted = false;
	}

	const hasScores = $derived(Object.values(scores).some((v) => v !== ''));

	// Switching drops the scores entered so far, so ask first when there are any.
	function switchToDefault() {
		if (!view.notice) return;
		if (hasScores) {
			switchTo = view.notice.act;
			confirmingSwitch = true;
			return;
		}
		pick(view.notice.act.id);
	}

	function confirmSwitch() {
		confirmingSwitch = false;
		if (switchTo) pick(switchTo.id);
	}

	function score(id: number, value: string) {
		scores[id] = value;
	}

	async function submit() {
		if (!selected) return;
		const actId = selected.id;
		submitting = true;
		failure = null;
		try {
			await submitScorecard({
				judgeId: judgeParam,
				actId,
				scores: categories.map((c) => ({
					categoryId: c.id,
					score: scoreOf(c.id) === '' ? null : Number(scoreOf(c.id))
				}))
			});
			confirming = false;
			attempted = false;
			submitted = [...submitted, actId];
			onScreen = null;
			scores = {};
		} catch (e) {
			confirming = false;
			failure = errorMessage(e);
			getScorableActs(judgeParam).refresh();
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Judging · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/">← Home</a></p>
<h1>Judging</h1>
{#if !isAdmin}
	<p><a href="/judging/scorecards">My Scorecards</a></p>
{/if}

{#if failure}
	<Alert>{failure}</Alert>
{/if}

{#if isAdmin}
	<Field label="Scoring for" class="mb-4">
		<NativeSelect.Root
			class="w-full"
			value={judgeId}
			onchange={(e) => chooseJudge(e.currentTarget.value)}
		>
			<NativeSelect.Option value="" disabled>Choose a Judge</NativeSelect.Option>
			{#each panel as judge (judge.id)}
				<NativeSelect.Option value={judge.id}>{judge.name}</NativeSelect.Option>
			{/each}
		</NativeSelect.Root>
	</Field>
{/if}

{#if isAdmin && !judgeId}
	<p>Choose the Judge you are entering a Scorecard for.</p>
{:else}
	{#if view.caughtUp}
		<p>You're caught up. The next Act appears here when it goes On Stage.</p>
	{/if}
	{#if view.caughtUp && view.scorable.length > 0}
		<p>
			You haven't scored {view.scorable.length} earlier {view.scorable.length === 1
				? 'Act'
				: 'Acts'}:
		</p>
		<ul class="m-0 grid list-none gap-2 p-0">
			{#each view.scorable as act (act.id)}
				<li>
					<Button
						type="button"
						variant="outline"
						class="h-12 text-base"
						onclick={() => pick(act.id)}
					>
						{actTitle(act)}
					</Button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if view.notice}
		<div
			class="mb-4 flex items-center justify-between gap-3 rounded-md border bg-card p-3"
			role="status"
		>
			<p class="mb-0 font-semibold">
				{scorableStatusLabels[view.notice.act.status]}: {actTitle(view.notice.act)}
			</p>
			<Button type="button" class="h-12 text-base" onclick={switchToDefault}>Switch</Button>
		</div>
	{/if}

	<Field label="Act" class="mb-4">
		<NativeSelect.Root
			class="w-full"
			value={selected?.id ?? ''}
			onchange={(e) => pick(e.currentTarget.value)}
		>
			{#if !selected}
				<NativeSelect.Option value="" disabled>Choose an Act</NativeSelect.Option>
			{/if}
			{#each view.options as act (act.id)}
				<NativeSelect.Option value={act.id}>
					{actTitle(act)}{act.status === 'performed'
						? ''
						: ` (${scorableStatusLabels[act.status]})`}
				</NativeSelect.Option>
			{/each}
		</NativeSelect.Root>
	</Field>

	{#if selected}
		<section aria-label="About this Act" class="mb-6">
			<Card.Card>
				<p class="mb-0 text-2xl font-bold">{scorableStatusLabels[selected.status]}</p>
				<h2 class="mb-0">{actTitle(selected)}</h2>
				{#if selected.performers.length > 0}
					<p class="mb-0">Performers: {selected.performers.map(leadName).join(', ')}</p>
				{/if}
				<p class="mb-0">{selected.description || 'No description.'}</p>
			</Card.Card>
		</section>

		<form
			class="grid gap-5"
			onsubmit={(e) => {
				e.preventDefault();
				if (!complete) {
					attempted = true;
					return;
				}
				confirming = true;
			}}
		>
			{#each categories as c (c.id)}
				<fieldset
					class="m-0 min-w-0 border-0 p-0"
					aria-describedby={attempted && unscored.some((u) => u.id === c.id)
						? `unscored-${c.id}`
						: undefined}
				>
					<legend class="mb-2 font-bold">
						{c.name} (0 to {c.maximum}){c.bonus ? ', optional' : ''}
					</legend>
					{#if attempted && unscored.some((u) => u.id === c.id)}
						<p class="issue mb-2 text-sm" id="unscored-{c.id}">Score this Category.</p>
					{/if}
					<div class="flex flex-wrap gap-2">
						{#if c.bonus}
							<label class={choice}>
								<input
									class="sr-only"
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
							<label class={choice}>
								<input
									class="sr-only"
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

			<div class="flex flex-wrap items-center gap-3">
				<Button type="submit" size="lg" class="h-12 text-base" disabled={submitting}>
					Review Scorecard
				</Button>
				{#if !complete}
					<p class="mb-0 text-sm text-muted-foreground">
						Score every Category to review ({unscored.length} left)
					</p>
				{/if}
			</div>
		</form>

		<AlertDialog.Root bind:open={confirmingSwitch}>
			<AlertDialog.Content>
				<AlertDialog.Header>
					<AlertDialog.Title>
						Discard the scores you've entered for {actTitle(selected)}?
					</AlertDialog.Title>
					<AlertDialog.Description>
						Switching to the other Act clears the scores you've entered.
					</AlertDialog.Description>
				</AlertDialog.Header>
				<AlertDialog.Footer>
					<AlertDialog.Cancel class="h-12 text-base">Keep scoring</AlertDialog.Cancel>
					<AlertDialog.Action class="h-12 text-base" onclick={confirmSwitch}>
						Discard and switch
					</AlertDialog.Action>
				</AlertDialog.Footer>
			</AlertDialog.Content>
		</AlertDialog.Root>

		<AlertDialog.Root bind:open={confirming}>
			<AlertDialog.Content>
				<AlertDialog.Header>
					<AlertDialog.Title>
						{confirmTitle(
							`${formatStageNumber(selected.stageNumber)} ${shortName(selected)}`,
							judgeName
						)}
					</AlertDialog.Title>
					<AlertDialog.Description>
						You can't change a Scorecard after you submit it. Only an Admin can change it
						afterwards.
					</AlertDialog.Description>
				</AlertDialog.Header>
				<p class="mb-0 text-2xl font-bold">{scorableStatusLabels[selected.status]}</p>
				<p class="mb-0 text-2xl font-bold">{actTitle(selected)}</p>
				<table class="w-full">
					<tbody>
						{#each categories as c (c.id)}
							<tr>
								<th scope="row" class="py-1 text-left font-semibold">{c.name}</th>
								<td class="py-1">{reviewScoreLabel(scoreOf(c.id), c.maximum)}</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr class="border-t font-bold">
							<th scope="row" class="py-1 text-left">Scorecard Total</th>
							<td class="py-1">{total} / {maximumTotal}</td>
						</tr>
					</tfoot>
				</table>
				<AlertDialog.Footer>
					<AlertDialog.Cancel class="h-12 text-base">Go back</AlertDialog.Cancel>
					<AlertDialog.Action class="h-12 text-base" disabled={submitting} onclick={submit}>
						Submit Scorecard
					</AlertDialog.Action>
				</AlertDialog.Footer>
			</AlertDialog.Content>
		</AlertDialog.Root>
	{/if}
{/if}
