<script lang="ts">
	import { cn } from '#lib/utils.ts';
	import type { HTMLAttributes } from 'svelte/elements';

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div
	class={cn('flex flex-col gap-3 rounded-xl border bg-card p-5 text-card-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</div>
