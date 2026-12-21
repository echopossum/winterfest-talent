<script lang="ts">
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<!-- Bare: no site header and no column, so the page's own `main` is the only one. -->
{@render children()}
