export type DomainErrorCode =
	| 'not_permitted'
	| 'act_locked'
	| 'invalid_act_state'
	| 'registration_closed'
	| 'already_has_act'
	| 'categories_locked'
	| 'duplicate_scorecard'
	| 'last_admin'
	| 'validation_failure';

const defaultMessages: Record<DomainErrorCode, string> = {
	not_permitted: 'You are not permitted to do that.',
	act_locked: 'This Act is Checked In, so only an Admin can change it.',
	invalid_act_state: 'That is not possible for this Act in its current state.',
	registration_closed: 'Registration is closed.',
	already_has_act: 'This account already has an Act.',
	categories_locked: 'Categories are locked because Scorecards exist.',
	duplicate_scorecard: 'This Judge already has a Scorecard for this Act.',
	last_admin: 'The last Admin cannot lose the Admin role or be deleted.',
	validation_failure: 'Some of the details are not valid.'
};

/** A broken business rule. Adapters map these to form errors or HTTP statuses. */
export class DomainError extends Error {
	readonly code: DomainErrorCode;
	/** The Category a score refusal is about, so the screen can show the error beside its field. */
	readonly categoryId?: number;

	constructor(
		code: DomainErrorCode,
		message = defaultMessages[code],
		options: { categoryId?: number } = {}
	) {
		super(message);
		this.name = 'DomainError';
		this.code = code;
		this.categoryId = options.categoryId;
	}
}
