import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				experimental: { async: true }
			},
			// Node.js serverless runtime (not Edge), pinned to US-East beside the Neon database.
			adapter: adapter({ runtime: 'nodejs24.x', regions: ['iad1'] }),
			experimental: { remoteFunctions: true }
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					// One Postgres container for the run; test files share it, so run them one at a time.
					globalSetup: ['src/test/global-setup.ts'],
					setupFiles: ['src/test/setup.ts'],
					fileParallelism: false,
					hookTimeout: 120_000
				}
			}
		]
	}
});
