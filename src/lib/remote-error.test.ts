import { describe, expect, it } from 'vitest';
import { errorMessage } from './remote-error.ts';

describe('errorMessage', () => {
	it('is the message a server error carries', () => {
		expect(errorMessage({ body: { message: 'Not allowed.' } })).toBe('Not allowed.');
	});

	it('falls back when the error carries no message', () => {
		expect(errorMessage(new Error('boom'), 'Try again.')).toBe('Try again.');
		expect(errorMessage(null)).toBe('Something went wrong.');
	});
});
