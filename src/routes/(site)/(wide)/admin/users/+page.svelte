<script lang="ts">
	import Alert from '#lib/components/Alert.svelte';
	import { errorMessage } from '#lib/remote-error.ts';
	import type { Role } from '#lib/server/show/index.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { ColumnDef } from '@tanstack/table-core';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		createAccount,
		deleteAccount,
		getUsers,
		resetPassword,
		setUserRole
	} from '#lib/remote/users.remote.ts';

	await enterArea('admin');

	const users = $derived(await getUsers());
	const roles = [
		{ value: '', label: 'No role' },
		{ value: 'staff', label: 'Staff' },
		{ value: 'judge', label: 'Judge' },
		{ value: 'admin', label: 'Admin' }
	];

	type Pending = { userId: string; name: string; role: string; message: string };

	let failure = $state<string | null>(null);
	let warning = $state<Pending | null>(null);

	async function change(userId: string, name: string, value: string, confirm = false) {
		failure = null;
		warning = null;
		const role = value === '' ? null : (value as Role);
		try {
			const result = await setUserRole({ userId, role, confirm });
			if (result.status === 'warning') {
				warning = { userId, name, role: value, message: result.message };
			}
		} catch (e) {
			failure = errorMessage(e, 'That didn’t work.');
		}
		await getUsers().refresh();
	}

	let notice = $state<string | null>(null);
	let newName = $state('');
	let newEmail = $state('');
	let newPassword = $state('');
	let newRole = $state('');

	async function create(event: SubmitEvent) {
		event.preventDefault();
		failure = null;
		notice = null;
		try {
			await createAccount({
				name: newName,
				email: newEmail,
				password: newPassword,
				role: newRole === '' ? null : (newRole as Role)
			});
			notice = `Created ${newEmail}. Give them the temporary password.`;
			newName = newEmail = newPassword = newRole = '';
		} catch (e) {
			failure = errorMessage(e, 'That didn’t work.');
		}
	}

	async function reset(userId: string, name: string) {
		failure = null;
		notice = null;
		const password = prompt(`Temporary password for ${name} (at least 8 characters):`);
		if (!password) return;
		try {
			await resetPassword({ userId, password });
			notice = `Password reset for ${name}. Give them the temporary password.`;
		} catch (e) {
			failure = errorMessage(e, 'That didn’t work.');
		}
	}

	type User = (typeof users)[number];

	// A pending revoke or delete waits here for the shared confirmation dialog.
	let confirming = $state<{ kind: 'revoke' | 'delete'; user: User } | null>(null);
	let confirmOpen = $state(false);

	function ask(kind: 'revoke' | 'delete', user: User) {
		confirming = { kind, user };
		confirmOpen = true;
	}

	function chooseRole(user: User, value: string) {
		if ((user.role ?? '') === value) return;
		if (value === '') ask('revoke', user);
		else change(user.id, user.name, value);
	}

	async function confirmed() {
		const pending = confirming;
		confirmOpen = false;
		confirming = null;
		if (!pending) return;
		const { user } = pending;
		if (pending.kind === 'revoke') {
			await change(user.id, user.name, '');
			return;
		}
		failure = null;
		notice = null;
		try {
			await deleteAccount({ userId: user.id });
			notice = `Deleted ${user.name}.`;
		} catch (e) {
			failure = errorMessage(e, 'That didn’t work.');
		}
	}

	function roleLabel(role: string | null) {
		return roles.find((r) => r.value === (role ?? ''))?.label ?? 'No role';
	}

	const columns: ColumnDef<User>[] = [
		{ id: 'name', header: 'Name', accessorFn: (u) => u.name },
		{ id: 'email', header: 'Email', accessorFn: (u) => u.email },
		{ id: 'role', header: 'Role', accessorFn: (u) => roleLabel(u.role) },
		{ id: 'activeAct', header: 'Active Act', accessorFn: (u) => (u.hasActiveAct ? 'Yes' : 'No') }
	];
</script>

<svelte:head>
	<title>Users · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">← Admin</a></p>
<h1>Users</h1>

{#if failure}
	<Alert>{failure}</Alert>
{/if}

{#if notice}
	<p role="status">{notice}</p>
{/if}

<form onsubmit={create}>
	<h2>Create an account</h2>
	<label>Name <input bind:value={newName} required /></label>
	<label>Email <input type="email" bind:value={newEmail} required /></label>
	<label>
		Temporary password
		<input type="text" bind:value={newPassword} minlength="8" required autocomplete="off" />
	</label>
	<label>
		Role
		<select bind:value={newRole}>
			{#each roles as r (r.value)}
				<option value={r.value}>{r.label}</option>
			{/each}
		</select>
	</label>
	<button class="primary" type="submit">Create account</button>
</form>

{#if warning}
	{const pending = $derived(warning)}
	<div role="alert">
		<p><strong>{pending.name}:</strong> {pending.message}</p>
		<button
			class="primary"
			onclick={() => change(pending.userId, pending.name, pending.role, true)}
		>
			Give the role anyway
		</button>
		<button onclick={() => (warning = null)}>Cancel</button>
	</div>
{/if}

<DataTable
	data={users}
	{columns}
	getRowId={(u) => u.id}
	filterLabel="Filter"
	filterPlaceholder="Name, email, or role"
	emptyMessage="No accounts match."
>
	{#snippet cell(u, columnId)}
		{#if columnId === 'role'}
			<Badge variant="secondary">{roleLabel(u.role)}</Badge>
		{:else if columnId === 'name'}
			{u.name}
		{:else if columnId === 'email'}
			{u.email}
		{:else if columnId === 'activeAct'}
			{u.hasActiveAct ? 'Yes' : 'No'}
		{/if}
	{/snippet}

	{#snippet expanded(u)}
		<div role="group" aria-label="Role for {u.name}" class="flex flex-wrap gap-2">
			{#each roles as r (r.value)}
				<Button
					variant={(u.role ?? '') === r.value ? 'default' : 'outline'}
					size="sm"
					class="min-h-11"
					aria-pressed={(u.role ?? '') === r.value}
					onclick={() => chooseRole(u, r.value)}
				>
					{r.label}
				</Button>
			{/each}
		</div>
		<p class="mt-3 flex flex-wrap gap-2">
			<Button variant="outline" size="sm" class="min-h-11" onclick={() => reset(u.id, u.name)}>
				Reset password
			</Button>
			<Button variant="destructive" size="sm" class="min-h-11" onclick={() => ask('delete', u)}>
				Delete
			</Button>
		</p>
	{/snippet}
</DataTable>

<ConfirmDialog
	bind:open={confirmOpen}
	title={confirming?.kind === 'delete'
		? `Delete ${confirming.user.name}'s account?`
		: `Revoke ${confirming?.user.name ?? ''}'s role?`}
	description={confirming?.kind === 'delete'
		? confirming.user.hasActiveAct
			? 'Their Act will be withdrawn (its Stage Number stays reserved).'
			: 'This cannot be undone.'
		: 'They will lose access to the pages their role allowed.'}
	confirmLabel={confirming?.kind === 'delete' ? 'Delete account' : 'Revoke role'}
	onconfirm={confirmed}
/>
