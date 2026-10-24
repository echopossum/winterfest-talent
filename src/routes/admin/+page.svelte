<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';

	await enterArea('admin');
</script>

<h1>Admin</h1>
<ul>
	<li><a href="/admin/acts">Acts</a>: every Act in any state, edit, withdraw, or restore</li>
	<li><a href="/admin/results">Results</a>: Acts ranked by Act Score, with Finalist contacts</li>
	<li><a href="/admin/categories">Categories</a></li>
	<li><a href="/admin/users">Users</a>: give accounts the Staff, Judge, or Admin role</li>
	<li><a href="/admin/settings">Settings</a>: turn Registration Open on and off</li>
</ul>
