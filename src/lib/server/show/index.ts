// The show domain module: every business rule and permission check, independent of SvelteKit.
// Operations take an actor and a database handle, and throw DomainError when a rule is broken.

export { anonymous, resolveActor, type Actor, type Role } from './actor.ts';
export { areas, areasFor, assertCanEnter, type Area } from './areas.ts';
export { DomainError, type DomainErrorCode } from './errors.ts';
export { roleForNewAccount } from './users.ts';
export {
	actDetailsSchema,
	formatPhone,
	normalizePhone,
	unitTypes,
	type ActDetails,
	type ActDetailsInput,
	type UnitType
} from './act-details.ts';
export { editAct, getMyAct, ownerChangeBlock, registerAct, withdrawAct, type Act } from './acts.ts';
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
