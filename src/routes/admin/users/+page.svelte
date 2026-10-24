<script lang="ts">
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
		const role = value === '' ? null : (value as 'staff' | 'judge' | 'admin');
		try {
			const result = await setUserRole({ userId, role, confirm });
			if (result.status === 'warning') {
				warning = { userId, name, role: value, message: result.message };
			}
		} catch (e) {
			failure = (e as { body?: { message?: string } })?.body?.message ?? 'That didn’t work.';
		}
		await getUsers().refresh();
	}

	function messageOf(e: unknown) {
		return (e as { body?: { message?: string } })?.body?.message ?? 'That didn’t work.';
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
				role: newRole === '' ? null : (newRole as 'staff' | 'judge' | 'admin')
			});
			notice = `Created ${newEmail}. Give them the temporary password.`;
			newName = newEmail = newPassword = newRole = '';
		} catch (e) {
			failure = messageOf(e);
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
			failure = messageOf(e);
		}
	}

	async function remove(userId: string, name: string, hasActiveAct: boolean) {
		failure = null;
		notice = null;
		const consequence = hasActiveAct
			? ' Their Act will be withdrawn (its Stage Number stays reserved).'
			: '';
		if (!confirm(`Delete ${name}'s account?${consequence}`)) return;
		try {
			await deleteAccount({ userId });
			notice = `Deleted ${name}.`;
		} catch (e) {
			failure = messageOf(e);
		}
	}
</script>

<p><a href="/admin">← Admin</a></p>
<h1>Users</h1>

{#if failure}
	<p class="issue" role="alert">{failure}</p>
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
	{@const pending = warning}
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

<table>
	<thead>
		<tr><th>Name</th><th>Email</th><th>Role</th><th>Active Act</th><th>Actions</th></tr>
	</thead>
	<tbody>
		{#each users as u (u.id)}
			<tr>
				<td>{u.name}</td>
				<td>{u.email}</td>
				<td>
					<select
						aria-label="Role for {u.name}"
						value={u.role ?? ''}
						onchange={(e) => change(u.id, u.name, e.currentTarget.value)}
					>
						{#each roles as r (r.value)}
							<option value={r.value}>{r.label}</option>
						{/each}
					</select>
				</td>
				<td>{u.hasActiveAct ? 'Yes' : 'No'}</td>
				<td>
					<button onclick={() => reset(u.id, u.name)}>Reset password</button>
					<button onclick={() => remove(u.id, u.name, u.hasActiveAct)}>Delete</button>
				</td>
			</tr>
		{/each}
	</tbody>
</table>
