import * as v from 'valibot';
import { maxPerformers } from '../../act-display.ts';
import { DomainError } from './errors.ts';

/** Maximum lengths (in characters, after trimming) for every text input, and the Performer cap. */
export const limits = {
	name: 100,
	council: 50,
	unitNumber: 10,
	description: 150,
	email: 254,
	password: 128,
	categoryName: 100,
	performers: maxPerformers
} as const;

export const minPasswordLength = 8;

const tooLong = (what: string, max: number) => `${what} must be at most ${max} characters.`;

/** A valibot action: the text is at most `max` characters, with a message naming `what`. */
export const maxChars = (what: string, max: number) =>
	v.maxLength<string, number, string>(max, tooLong(what, max));

/** The domain-side twin of `maxChars`: throws a validation failure when `value` is too long. */
export function assertMaxChars(value: string, what: string, max: number): void {
	if (value.length > max) throw new DomainError('validation_failure', tooLong(what, max));
}

/** A password: at least `minPasswordLength` and at most `limits.password` characters. */
export const passwordSchema = v.pipe(
	v.string(),
	v.minLength(minPasswordLength, `Use at least ${minPasswordLength} characters.`),
	maxChars('The password', limits.password)
);
