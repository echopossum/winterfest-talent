export const PRODUCTION_URL = 'https://talent.bsawinterfest.show';

type Env = { VERCEL_ENV?: string; VERCEL_URL?: string; BETTER_AUTH_URL?: string };

/**
 * The public URL sign-in is served from. Production is fixed, previews derive theirs from the
 * deployment URL Vercel provides, and anywhere else (local development) it is configured.
 */
export function publicUrl({ VERCEL_ENV, VERCEL_URL, BETTER_AUTH_URL }: Env): string {
	if (VERCEL_ENV === 'production') return PRODUCTION_URL;
	if (VERCEL_ENV === 'preview' && VERCEL_URL) return `https://${VERCEL_URL}`;
	return BETTER_AUTH_URL || 'http://localhost:5173';
}
