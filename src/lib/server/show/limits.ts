/** Maximum lengths (in characters, after trimming) for every text input, and the Performer cap. */
export const limits = {
	name: 100,
	council: 50,
	unitNumber: 10,
	description: 150,
	email: 254,
	password: 128,
	categoryName: 100,
	performers: 30
} as const;

export const minPasswordLength = 8;

export const tooLong = (what: string, max: number) => `${what} must be at most ${max} characters.`;
