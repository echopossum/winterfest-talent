import type { Role } from './actor.ts';

/** The role a brand-new account starts with: Admin for the configured initial admin email, otherwise none. */
export function roleForNewAccount(email: string, initialAdminEmail: string): Role | null {
	const configured = initialAdminEmail.trim().toLowerCase();
	if (!configured) return null;

	return email.trim().toLowerCase() === configured ? 'admin' : null;
}
