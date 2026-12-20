// The show domain module: every business rule and permission check, independent of SvelteKit.
// Operations take an actor and a database handle, and throw DomainError when a rule is broken.

export { anonymous, resolveActor, type Actor, type Role, type UserActor } from './actor.ts';
export { areas, areasFor, assertCanEnter, type Area } from './areas.ts';
export { DomainError, type DomainErrorCode } from './errors.ts';
export { assertMaxChars, limits, maxChars, minPasswordLength, passwordSchema } from './limits.ts';
export {
	createAccount,
	deleteAccount,
	listUsers,
	normalizeEmail,
	resetPassword,
	roleForNewAccount,
	setUserRole,
	type CreateAccountInput,
	type SetUserRoleResult,
	type UserSummary
} from './users.ts';
export {
	actDetailsSchema,
	formatPhone,
	normalizePhone,
	unitTypes,
	type ActDetails,
	type ActDetailsInput,
	type UnitType
} from './act-details.ts';
export { moveAct, type ActMove } from './act-lifecycle.ts';
export { notWithdrawn } from './act-queries.ts';
export {
	editAct,
	editMyAct,
	getMyAct,
	getMyActView,
	ownerChangeBlock,
	registerAct,
	requireMyActId,
	type Act,
	type MyActView
} from './acts.ts';
export { getActForAdmin, getAdminActView, listAllActs, type AdminActRow } from './admin-acts.ts';
export { listRunningOrder, searchCheckIn, type RunningOrderEntry } from './check-in.ts';
export { projectorView, type ProjectorRow, type ProjectorView } from './projector-view.ts';
export { getBackstage, type Backstage } from './backstage.ts';
export { isRegistrationOpen, setRegistrationOpen } from './settings.ts';
export {
	createCategory,
	deleteCategory,
	listCategories,
	moveCategory,
	updateCategory,
	type Category,
	type CategoryDetails
} from './categories.ts';
export { listMediaLinks, mediaLinksCsv, type MediaLinkRow } from './media-links.ts';
export {
	getActJudgeTotals,
	getResults,
	type JudgeScorecardTotal,
	type ResultRow,
	type Results
} from './results.ts';
export {
	deleteScorecard,
	editScorecard,
	listJudgingPanel,
	listMyScorecards,
	listScorableActs,
	listScorecardsForAct,
	listScoringCategories,
	submitScorecard,
	type AdminScorecard,
	type MyScorecard,
	type ScorableAct,
	type ScoreInput
} from './scorecards.ts';
