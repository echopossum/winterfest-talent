import * as v from 'valibot';
import { unitTypes } from '../../act-display.ts';
import { DomainError } from './errors.ts';
import { limits, tooLong } from './limits.ts';

export { unitTypes, type UnitType } from '../../act-display.ts';

/**
 * A US phone number in any common format (with or without +1, punctuation, or spaces)
 * as its 10 digits, or null when it isn't one.
 */
export function normalizePhone(input: string): string | null {
	if (!/^[\d\s()+.-]+$/.test(input.trim())) return null;
	if ((input.match(/\+/g) ?? []).length > 1) return null;

	let digits = input.replace(/\D/g, '');
	if (input.trim().startsWith('+') && !digits.startsWith('1')) return null;
	if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);

	return digits.length === 10 ? digits : null;
}

/** 10 stored digits as (555) 123-4567. */
export function formatPhone(digits: string): string {
	return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

const requiredText = (message: string, what: string, max: number) =>
	v.pipe(v.string(), v.trim(), v.nonEmpty(message), v.maxLength(max, tooLong(what, max)));

const mediaLinkMessage = 'Enter a full web address starting with https://';

/** Blank means no Media Link; otherwise an absolute http(s) URL of at most 2048 characters. */
const mediaLink = v.pipe(
	v.optional(v.string(), ''),
	v.trim(),
	v.check((link) => {
		if (link === '') return true;
		if (link.length > 2048) return false;
		try {
			const { protocol } = new URL(link);
			return protocol === 'http:' || protocol === 'https:';
		} catch {
			return false;
		}
	}, mediaLinkMessage)
);

const optionalText = (what: string, max: number) =>
	v.pipe(v.optional(v.string(), ''), v.trim(), v.maxLength(max, tooLong(what, max)));

/**
 * The details a Lead Performer enters for their Act. A Standard Schema, so the registration form
 * uses it for inline field errors; the domain module parses with it too, so the rules hold anywhere.
 * Its output is itself valid input (blank stays ''), because the form adapter hands the parsed
 * details on to the domain module, which parses them again.
 */
export const actDetailsSchema = v.pipe(
	v.object({
		firstName: requiredText(
			'Enter the Lead Performer’s first name.',
			'The first name',
			limits.name
		),
		lastName: requiredText('Enter the Lead Performer’s last name.', 'The last name', limits.name),
		email: v.pipe(
			v.string(),
			v.trim(),
			v.email('Enter a valid email address.'),
			v.maxLength(limits.email, tooLong('The email', limits.email))
		),
		phone: v.pipe(
			v.string(),
			v.check(
				(phone) => normalizePhone(phone) !== null,
				'Enter a 10-digit US phone number, like (555) 123-4567.'
			),
			v.transform((phone) => normalizePhone(phone) as string)
		),
		unitType: v.picklist(unitTypes, 'Choose a unit type.'),
		unitNumber: optionalText('The unit number', limits.unitNumber),
		council: requiredText('Enter your Council.', 'The Council', limits.council),
		description: optionalText('The description', limits.description),
		mediaLink,
		performers: v.optional(
			v.pipe(
				v.array(
					v.object({
						firstName: requiredText(
							'Enter this Performer’s first name.',
							'The first name',
							limits.name
						),
						lastName: requiredText(
							'Enter this Performer’s last name.',
							'The last name',
							limits.name
						)
					})
				),
				v.maxLength(limits.performers, `An Act can have at most ${limits.performers} Performers.`)
			),
			[]
		)
	}),
	v.forward(
		v.partialCheck(
			[['unitType'], ['unitNumber']],
			({ unitType, unitNumber }) => unitType === 'Other' || unitNumber !== '',
			'Enter your unit number.'
		),
		['unitNumber']
	),
	// The Unit is just "Other" then, so a unit number would never be shown.
	v.transform((details) =>
		details.unitType === 'Other' ? { ...details, unitNumber: '' } : details
	)
);

export type ActDetailsInput = v.InferInput<typeof actDetailsSchema>;

/** Valid Act details as stored: phone as 10 digits, blank optional fields as null. */
export type ActDetails = Omit<
	v.InferOutput<typeof actDetailsSchema>,
	'unitNumber' | 'description' | 'mediaLink'
> & {
	unitNumber: string | null;
	description: string | null;
	mediaLink: string | null;
};

export function parseActDetails(input: ActDetailsInput): ActDetails {
	const result = v.safeParse(actDetailsSchema, input);
	if (!result.success) throw new DomainError('validation_failure', result.issues[0].message);

	const { unitNumber, description, mediaLink, ...rest } = result.output;
	return {
		...rest,
		unitNumber: unitNumber || null,
		description: description || null,
		mediaLink: mediaLink || null
	};
}
