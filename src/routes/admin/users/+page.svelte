<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getUsers, setUserRole } from '#lib/remote/users.remote.ts';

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
</script>

<p><a href="/admin">← Admin</a></p>
<h1>Users</h1>

{#if failure}
	<p class="issue" role="alert">{failure}</p>
{/if}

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
		<tr><th>Name</th><th>Email</th><th>Role</th><th>Active Act</th></tr>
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
			</tr>
		{/each}
	</tbody>
</table>
