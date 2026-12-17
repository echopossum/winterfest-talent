// Reads the message a remote function's server error carries, for showing next to a failed action.

/** The error's message from the server, or the fallback when it carries none. */
export function errorMessage(e: unknown, fallback = 'Something went wrong.'): string {
	return (e as { body?: { message?: string } } | null)?.body?.message ?? fallback;
}
