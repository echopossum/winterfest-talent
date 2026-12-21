<script lang="ts">
	import Alert from '#lib/components/Alert.svelte';

	// Form-level validation errors: one Alert each.
	let { issues }: { issues?: { message: string }[] } = $props();
</script>

{#each issues ?? [] as issue (issue.message)}
	<Alert>{issue.message}</Alert>
{/each}
