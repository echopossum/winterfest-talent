import { BETTER_AUTH_URL, VERCEL_ENV, VERCEL_URL } from '$app/env/private';
import { publicUrl } from './public-url.ts';

/** The public URL of this deployment, for sign-in and the Projector View's registration invitation. */
export const siteUrl = publicUrl({ VERCEL_ENV, VERCEL_URL, BETTER_AUTH_URL });
