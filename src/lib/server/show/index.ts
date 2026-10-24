// The show domain module: every business rule and permission check, independent of SvelteKit.
// Operations take an actor and a database handle, and throw DomainError when a rule is broken.

export { anonymous, resolveActor, type Actor, type Role, type UserActor } from './actor.ts';
export { areas, areasFor, assertCanEnter, type Area } from './areas.ts';
export { DomainError, type DomainErrorCode } from './errors.ts';
export {
	createAccount,
	deleteAccount,
	listUsers,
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
export {
	moveAct,
	notWithdrawn,
	withdrawAct,
	withdrawMyAct,
	type ActMove
} from './act-lifecycle.ts';
export {
	editAct,
	editMyAct,
	getMyAct,
	getMyActView,
	ownerChangeBlock,
	registerAct,
	type Act,
	type ActWriteOptions,
	type MyActView
} from './acts.ts';
export {
	getActForAdmin,
	getAdminActView,
	listAllActs,
	restoreAct,
	type AdminActRow
} from './admin-acts.ts';
export {
	attachAudioTrack,
	attachMyAudioTrack,
	audioUploadSchema,
	getAudioTrack,
	maxAudioBytes,
	removeAudioTrack,
	removeMyAudioTrack,
	requiredAudioUploadSchema,
	type AudioAttachment,
	type AudioTrack,
	type AudioUpload
} from './audio-track.ts';
export {
	checkIn,
	listRunningOrder,
	searchCheckIn,
	undoCheckIn,
	type RunningOrderEntry
} from './check-in.ts';
export { projectorView, type ProjectorRow, type ProjectorView } from './projector-view.ts';
export {
	getBackstage,
	markPerformed,
	sendToBack,
	undoPerformed,
	type Backstage
} from './backstage.ts';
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
export {
	downloadAllAudio,
	downloadAudioChangedSince,
	downloadAudioTrack,
	listAudioTracks,
	type AudioDownload,
	type AudioListEntry
} from './audio-downloads.ts';
export { getResults, type ResultRow, type Results } from './results.ts';
export { listMyScorecards, type MyScorecard } from './my-scorecards.ts';
export {
	deleteScorecard,
	editScorecard,
	listScorecardsForAct,
	type AdminScorecard
} from './admin-scorecards.ts';
export {
	listJudgingPanel,
	listScorableActs,
	listScoringCategories,
	submitScorecard,
	type ScoreInput
} from './scorecards.ts';
