import type { User, Session } from 'better-auth';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// The session's user, for identity only. Roles come from the show domain module.
		interface Locals {
			user?: User;
			session?: Session;
		}

		interface Error {
			/** The Category a refused score is about. */
			categoryId?: number;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
