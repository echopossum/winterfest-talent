<script lang="ts">
	// Form-level validation errors, announced to screen readers.
	let { issues }: { issues?: { message: string }[] } = $props();
</script>

{#each issues ?? [] as issue (issue.message)}
	<p class="issue" role="alert">{issue.message}</p>
{/each}
