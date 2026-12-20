import * as v from 'valibot';
import { invalid, redirect } from '@sveltejs/kit';
import { form, getRequestEvent, query } from '$app/server';
import { APIError } from 'better-auth/api';
import { currentActor, runAsActor } from '#lib/server/adapter.ts';
import { auth } from '#lib/server/auth.ts';
import {
	areas,
	areasFor,
	assertCanEnter,
	DomainError,
	limits,
	minPasswordLength,
	tooLong
} from '#lib/server/show/index.ts';

/** The signed-in account, its role, and the areas its navigation should show; null when signed out. */
export const getViewer = query(() =>
	runAsActor((actor) => {
		const { user } = getRequestEvent().locals;
		if (!user || actor.kind === 'anonymous') return null;

		return { name: user.name, email: user.email, role: actor.role, areas: areasFor(actor) };
	})
);

/** UX guard for role pages: redirects away when the area isn't available. Correctness lives in the domain module. */
export const enterArea = query(v.picklist(areas), async (area) => {
	const actor = await currentActor();
	if (actor.kind === 'anonymous') redirect(303, '/sign-in');

	try {
		assertCanEnter(actor, area);
	} catch (e) {
		if (e instanceof DomainError) redirect(303, '/');
		throw e;
	}
});

/** Calls Better Auth with this request's headers; its errors become form-level issues. */
async function callAuthFromForm(call: (headers: Headers) => Promise<unknown>) {
	try {
		await call(getRequestEvent().request.headers);
	} catch (e) {
		if (e instanceof APIError) invalid(e.message);
		throw e;
	}
}

export const signUp = form(
	v.object({
		name: v.pipe(
			v.string(),
			v.trim(),
			v.nonEmpty('Enter your name.'),
			v.maxLength(limits.name, tooLong('The name', limits.name))
		),
		email: v.pipe(
			v.string(),
			v.trim(),
			v.email('Enter a valid email address.'),
			v.maxLength(limits.email, tooLong('The email', limits.email))
		),
		_password: v.pipe(
			v.string(),
			v.minLength(minPasswordLength, 'Use at least 8 characters.'),
			v.maxLength(limits.password, tooLong('The password', limits.password))
		)
	}),
	async ({ name, email, _password }) => {
		await callAuthFromForm((headers) =>
			auth.api.signUpEmail({ body: { name, email, password: _password }, headers })
		);
		redirect(303, '/');
	}
);

export const signIn = form(
	v.object({
		email: v.pipe(v.string(), v.trim(), v.email('Enter a valid email address.')),
		_password: v.pipe(v.string(), v.nonEmpty('Enter your password.'))
	}),
	async ({ email, _password }) => {
		await callAuthFromForm((headers) =>
			auth.api.signInEmail({ body: { email, password: _password }, headers })
		);
		redirect(303, '/');
	}
);

export const signOut = form(async () => {
	await callAuthFromForm((headers) => auth.api.signOut({ headers }));
	redirect(303, '/sign-in');
});
