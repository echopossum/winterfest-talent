import type { BetterAuthPlugin } from 'better-auth';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { Db } from './db/client.ts';
import * as schema from './db/schema.ts';
import * as v from 'valibot';
import { limits, minPasswordLength, normalizeEmail, roleForNewAccount } from './show/index.ts';

type AuthConfig = {
	db: Db;
	secret: string;
	baseURL: string;
	initialAdminEmail: string;
	plugins?: BetterAuthPlugin[];
	/** The clock the sign-in lock uses. Tests move it; never exposed outside the server. */
	now?: () => Date;
};

const MAX_FAILURES = 5;
const LOCK_WINDOW_MS = 15 * 60_000;

const signInBody = v.object({ email: v.string() });

/**
 * Locks an email for 15 minutes after 5 failed email sign-ins within 15 minutes. Counted by email
 * only (venue Wi-Fi shares one IP), kept in Postgres so every serverless instance sees it. A
 * locked email gets the same error as a wrong password.
 */
function signInLockPlugin(db: Db, now: () => Date): BetterAuthPlugin {
	const t = schema.signInLock;
	const isSignIn = (path: string | undefined) => path === '/sign-in/email';
	const emailOf = (body: unknown) => {
		const parsed = v.safeParse(signInBody, body);
		return parsed.success ? normalizeEmail(parsed.output.email) : null;
	};

	return {
		id: 'sign-in-lock',
		hooks: {
			before: [
				{
					matcher: (context) => isSignIn(context.path),
					handler: createAuthMiddleware(async (ctx) => {
						const email = emailOf(ctx.body);
						if (!email) return;
						const locked = await db
							.select({ email: t.email })
							.from(t)
							.where(and(eq(t.email, email), gt(t.lockedUntil, now())));
						if (locked.length > 0) {
							throw new APIError('UNAUTHORIZED', { message: 'Invalid email or password' });
						}
					})
				}
			],
			after: [
				{
					matcher: (context) => isSignIn(context.path),
					handler: createAuthMiddleware(async (ctx) => {
						const email = emailOf(ctx.body);
						if (!email) return;
						const returned = ctx.context.returned;
						if (!(returned instanceof APIError)) {
							await db.delete(t).where(eq(t.email, email));
							return;
						}
						if (returned.status !== 'UNAUTHORIZED') return;

						const at = now();
						// Raw sql parameters aren't Date-aware, so pass timestamps as UTC text.
						const stamp = (date: Date) => sql`${date.toISOString()}::timestamp`;
						const expired = sql`${t.windowStartedAt} <= ${stamp(new Date(at.getTime() - LOCK_WINDOW_MS))}`;
						const nextCount = sql`case when ${expired} then 1 else ${t.failureCount} + 1 end`;
						// One atomic upsert: the count restarts once the window has passed.
						await db
							.insert(t)
							.values({ email, failureCount: 1, windowStartedAt: at, lockedUntil: null })
							.onConflictDoUpdate({
								target: t.email,
								set: {
									failureCount: nextCount,
									windowStartedAt: sql`case when ${expired} then ${stamp(at)} else ${t.windowStartedAt} end`,
									lockedUntil: sql`case when ${nextCount} >= ${MAX_FAILURES} then ${stamp(new Date(at.getTime() + LOCK_WINDOW_MS))} else null end`
								}
							});
					})
				}
			]
		}
	};
}

/**
 * Better Auth with email and password only: no email verification, no outgoing email,
 * and no admin plugin, so roles can only change through the show domain module.
 */
export function createAuth({
	db,
	secret,
	baseURL,
	initialAdminEmail,
	plugins = [],
	now = () => new Date()
}: AuthConfig) {
	return betterAuth({
		baseURL,
		secret,
		database: drizzleAdapter(db, { provider: 'pg', schema }),
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: false,
			minPasswordLength,
			maxPasswordLength: limits.password
		},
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
		plugins: [signInLockPlugin(db, now), ...plugins]
	});
}

export type Auth = ReturnType<typeof createAuth>;
