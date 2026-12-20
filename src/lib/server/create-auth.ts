import type { BetterAuthPlugin } from 'better-auth';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Db } from './db/client.ts';
import * as schema from './db/schema.ts';
import { roleForNewAccount } from './show/index.ts';

type AuthConfig = {
	db: Db;
	secret: string;
	baseURL: string;
	initialAdminEmail: string;
	plugins?: BetterAuthPlugin[];
};

/**
 * Better Auth with email and password only: no email verification, no outgoing email,
 * and no admin plugin, so roles can only change through the show domain module.
 */
export function createAuth({ db, secret, baseURL, initialAdminEmail, plugins = [] }: AuthConfig) {
	return betterAuth({
		baseURL,
		secret,
		database: drizzleAdapter(db, { provider: 'pg', schema }),
		emailAndPassword: { enabled: true, requireEmailVerification: false },
		user: {
			additionalFields: {
				role: { type: [...schema.roleEnum.enumValues], required: false, input: false }
			}
		},
		databaseHooks: {
			user: {
				create: {
					before: async (user) => ({
						data: { ...user, role: await roleForNewAccount(db, user.email, initialAdminEmail) }
					})
				}
			}
		},
		plugins
	});
}

export type Auth = ReturnType<typeof createAuth>;
