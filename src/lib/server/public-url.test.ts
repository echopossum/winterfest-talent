import { describe, expect, it } from 'vitest';
import { publicUrl } from './public-url.ts';

describe('publicUrl', () => {
	it('is the custom domain in production, whatever the deployment URL', () => {
		expect(publicUrl({ VERCEL_ENV: 'production', VERCEL_URL: 'talent-abc.vercel.app' })).toBe(
			'https://talent.bsawinterfest.show'
		);
	});

	it('derives a preview deployment URL from the deployment host', () => {
		expect(publicUrl({ VERCEL_ENV: 'preview', VERCEL_URL: 'talent-git-x.vercel.app' })).toBe(
			'https://talent-git-x.vercel.app'
		);
	});

	it('uses the configured URL outside Vercel', () => {
		expect(publicUrl({ BETTER_AUTH_URL: 'http://localhost:4000' })).toBe('http://localhost:4000');
		expect(publicUrl({})).toBe('http://localhost:5173');
	});
});
