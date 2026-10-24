<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';

	await enterArea('admin');
</script>

<h1>Admin</h1>
<ul>
	<li><a href="/admin/categories">Categories</a></li>
	<li><a href="/admin/users">Users</a>: give accounts the Staff, Judge, or Admin role</li>
	<li><a href="/admin/settings">Settings</a>: turn Registration Open on and off</li>
</ul>

<p>Acts and Results will live here.</p>
