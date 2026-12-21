<script lang="ts">
	import { formatStageNumber } from '#lib/act-display.ts';
	import { renderSVG } from 'uqr';
	import { getProjectorView } from '#lib/remote/projector.remote.ts';

	const view = $derived(await getProjectorView());

	// Pick up check-ins and backstage changes within a few seconds.
	$effect(() => {
		const timer = setInterval(() => getProjectorView().refresh(), 3000);
		return () => clearInterval(timer);
	});

	// The screen is laid out at 1920x1080 and scaled to fit whatever the projector is.
	let innerWidth = $state(1920);
	let innerHeight = $state(1080);
	const scale = $derived(Math.min(innerWidth / 1920, innerHeight / 1080));

	const qr = $derived(renderSVG(view.registrationUrl, { border: 0, ecc: 'M' }));
	const address = $derived(view.registrationUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''));

	// Fixed pseudo-random flakes, so the snow doesn't jump on every poll.
	const flakes = (() => {
		let seed = 7;
		const rnd = () => {
			seed = (seed * 9301 + 49297) % 233280;
			return seed / 233280;
		};
		return Array.from({ length: 44 }, () => {
			const dur = 14 + rnd() * 18;
			return {
				left: rnd() * 100,
				size: 2 + rnd() * 5,
				opacity: 0.08 + rnd() * 0.22,
				dur,
				delay: -rnd() * dur
			};
		});
	})();
</script>

<svelte:head>
	<title>Running Order · Winterfest Talent Show</title>
</svelte:head>

<svelte:window bind:innerWidth bind:innerHeight />

<div class="fixed inset-0 overflow-hidden bg-black">
	<main
		class="absolute top-1/2 left-1/2 flex flex-col gap-10 overflow-hidden bg-background px-[72px] py-[52px]"
		style="width: 1920px; height: 1080px; transform: translate(-50%, -50%) scale({scale});"
	>
		<div aria-hidden="true" class="pointer-events-none absolute inset-0">
			{#each flakes as flake, i (i)}
				<div
					class="flake"
					style="left: {flake.left}%; width: {flake.size}px; height: {flake.size}px; opacity: {flake.opacity}; animation-duration: {flake.dur}s; animation-delay: {flake.delay}s"
				></div>
			{/each}
		</div>

		<header class="relative flex items-center gap-7">
			<img src="/winterfest-roundel-white.png" alt="" class="h-[100px] w-[96px] object-contain" />
			<div class="flex flex-col gap-1">
				<p class="m-0 text-[40px] leading-[1.1] font-extrabold tracking-[0.22em]">
					WINTERFEST TALENT SHOW
				</p>
				<h1 class="m-0 text-[22px] font-semibold tracking-[0.3em] text-muted-foreground">
					RUNNING ORDER
				</h1>
			</div>
			<div
				class="ml-auto flex items-center gap-3 text-[22px] font-bold tracking-[0.2em] text-primary"
			>
				<span class="pulse inline-block size-3.5 rounded-full bg-primary"></span>LIVE
			</div>
		</header>

		<div class="relative flex min-h-0 flex-1 gap-14">
			<div class="flex min-w-0 flex-1 flex-col">
				{#if view.onStage}
					{#key view.onStage.stageNumber}
						<section aria-labelledby="on-stage" class="flex flex-col gap-5">
							<h2 id="on-stage" class="m-0 text-[26px] tracking-[0.3em] text-primary">ON STAGE</h2>
							<div class="on-stage rise flex items-center gap-14 rounded-[28px] px-14 py-10">
								<div class="text-[180px] leading-none font-black tracking-[-0.02em] text-primary">
									{formatStageNumber(view.onStage.stageNumber)}
								</div>
								<div class="flex min-w-0 flex-col gap-2.5">
									<div class="text-[100px] leading-[1.05] font-extrabold">{view.onStage.name}</div>
									{#if view.onStage.unit}
										<div class="text-[46px] font-semibold text-muted-foreground">
											{view.onStage.unit}
										</div>
									{/if}
								</div>
							</div>
						</section>
					{/key}

					{#if view.next.length > 0}
						<section aria-labelledby="up-next" class="mt-5 flex flex-col gap-4">
							<h2 id="up-next" class="m-0 text-[26px] tracking-[0.3em] text-muted-foreground">
								UP NEXT
							</h2>
							{#key view.onStage.stageNumber}
								<ol class="slide m-0 flex list-none flex-col gap-4 p-0">
									{#each view.next as act, i (act.stageNumber)}
										<li
											class="mb-0 flex items-center gap-8 rounded-[20px] border border-border bg-card px-8 py-5"
										>
											<span class="w-[150px] text-[56px] font-extrabold text-primary">
												{formatStageNumber(act.stageNumber)}
											</span>
											<span class="text-[50px] font-bold">{act.name}</span>
											{#if i === 0}
												<span
													class="rounded-full bg-badge px-4 py-2 text-[20px] font-extrabold tracking-[0.18em] text-badge-foreground"
												>
													ON DECK
												</span>
											{/if}
											{#if act.unit}
												<span class="ml-auto text-[34px] font-semibold text-muted-foreground">
													{act.unit}
												</span>
											{/if}
										</li>
									{/each}
								</ol>
							{/key}
							{#if view.more > 0}
								<p class="m-0 pl-8 text-[30px] font-semibold text-muted-foreground">
									+{view.more} more checked in
								</p>
							{/if}
						</section>
					{/if}
				{:else}
					<div class="flex flex-1 flex-col items-center justify-center gap-5 text-center">
						<p class="m-0 text-[64px] font-extrabold">The show starts soon</p>
						<p class="m-0 text-[34px] text-muted-foreground">No Acts are waiting to perform yet.</p>
					</div>
				{/if}
			</div>

			{#if view.registrationOpen}
				<aside
					class="rise mt-[46px] flex w-[440px] flex-none flex-col items-center gap-5 self-start rounded-[28px] border border-border bg-card px-9 py-10 text-center"
				>
					<h2 class="m-0 text-[32px] tracking-widest text-primary">WANT TO PERFORM?</h2>
					<p class="m-0 text-[26px] leading-[1.35] text-[#bac2de]">
						Walk-up Acts welcome tonight. Scan to register.
					</p>
					<div
						role="img"
						aria-label="QR code for {address}"
						class="size-[300px] rounded-[20px] bg-[#eff1f5] p-[22px] text-background [&>svg]:block [&>svg]:size-full"
					>
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- generated locally from our own URL -->
						{@html qr}
					</div>
					<p class="m-0 text-[25px] font-bold">{address}</p>
				</aside>
			{/if}
		</div>
	</main>
</div>

<style>
	.on-stage {
		border: 3px solid transparent;
		background:
			linear-gradient(#313244, #313244) padding-box,
			linear-gradient(120deg, #a2c8db, #559fbf 45%, #0059a0) border-box;
		box-shadow: 0 0 60px rgba(85, 159, 191, 0.25);
		animation: glow 4s ease-in-out infinite;
	}

	.rise {
		animation: rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.on-stage.rise {
		animation:
			rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1),
			glow 4s ease-in-out infinite;
	}

	.slide {
		animation: slide 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.pulse {
		animation: pulse 2s ease-in-out infinite;
	}

	.flake {
		position: absolute;
		top: 0;
		border-radius: 50%;
		background: var(--foreground);
		animation: fall linear infinite;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(36px) scale(0.98);
		}
	}

	@keyframes slide {
		from {
			transform: translateY(122px);
		}
	}

	@keyframes fall {
		from {
			transform: translateY(-40px);
		}
		to {
			transform: translateY(1120px);
		}
	}

	@keyframes pulse {
		50% {
			opacity: 0.3;
		}
	}

	@keyframes glow {
		50% {
			box-shadow: 0 0 90px 4px rgba(85, 159, 191, 0.42);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.on-stage,
		.rise,
		.slide,
		.pulse,
		.flake {
			animation: none !important;
		}

		.flake {
			display: none;
		}
	}
</style>
