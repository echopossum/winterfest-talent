import { defineEnvVars } from '@sveltejs/kit/env';
import { building } from '$app/env';
import * as v from 'valibot';

// Required at runtime, but not while building.
const required = building ? v.optional(v.string(), '') : v.pipe(v.string(), v.nonEmpty());

export const variables = defineEnvVars({
	DATABASE_URL: {
		description: "Postgres connection string. On Vercel this is Neon's pooled URL.",
		schema: required
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign session tokens. Use 32+ characters generated with high entropy.',
		schema: required
	},
	BETTER_AUTH_URL: {
		description:
			'The public URL of the app in local development, e.g. `http://localhost:5173`. Ignored on Vercel, which derives it.',
		schema: v.optional(v.string(), '')
	},
	VERCEL_ENV: {
		description: 'Set by Vercel: `production`, `preview` or `development`. Unset locally.',
		schema: v.optional(v.string(), '')
	},
	VERCEL_URL: {
		description: 'Set by Vercel: the host of the current deployment, without a scheme.',
		schema: v.optional(v.string(), '')
	},
	INITIAL_ADMIN_EMAIL: {
		description:
			'The account that signs up with this email (case-insensitive) becomes an Admin, but only while the show has no Admin. Optional.',
		schema: v.optional(v.string(), '')
	}
});
