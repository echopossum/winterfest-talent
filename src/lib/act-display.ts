// How an Act reads on screen, the same on every page. Pure and browser-safe: the database schema
// builds its enums from these lists, so the form and the server can't drift apart.

/** The most Performers (besides the Lead) an Act can list. */
export const maxPerformers = 30;

export const unitTypes = ['Post', 'Crew', 'Ship', 'Troop', 'Other'] as const;
export type UnitType = (typeof unitTypes)[number];

export const actStatuses = ['registered', 'checked_in', 'performed', 'withdrawn'] as const;
export type ActStatus = (typeof actStatuses)[number];

export const statusLabels: Record<ActStatus, string> = {
	registered: 'Registered',
	checked_in: 'Checked In',
	performed: 'Performed',
	withdrawn: 'Withdrawn'
};

/** Where an Act a Judge can score stands in the show. */
export type ScorableStatus = 'justPerformed' | 'onStage' | 'performed';

/** The words for each scorable status, shared by the Act list, notice, Act card and confirm dialog. */
export const scorableStatusLabels: Record<ScorableStatus, string> = {
	justPerformed: 'Just Performed',
	onStage: 'On Stage',
	performed: 'Performed'
};

/** An Act's status as the Admin screens see it: the On Stage Act is checked in and on stage. */
export type AdminStatus = ActStatus | 'onStage';

/** The Admin's status words, in show order: On Stage sits between Checked In and Performed. */
const adminStatusOrder: AdminStatus[] = [
	'registered',
	'checked_in',
	'onStage',
	'performed',
	'withdrawn'
];

const adminStatusLabels: Record<AdminStatus, string> = {
	...statusLabels,
	onStage: scorableStatusLabels.onStage
};

function adminStatus(act: { status: ActStatus; onStage: boolean }): AdminStatus {
	return act.status === 'checked_in' && act.onStage ? 'onStage' : act.status;
}

/** What the Admin screens call an Act's status: On Stage for the On Stage Act, else its status label. */
export function adminStatusLabel(act: { status: ActStatus; onStage: boolean }): string {
	return adminStatusLabels[adminStatus(act)];
}

/** Where the Act's Admin status falls in show order, for sorting. */
export function adminStatusRank(act: { status: ActStatus; onStage: boolean }): number {
	return adminStatusOrder.indexOf(adminStatus(act));
}

/**
 * The Unit as "Post 224", or null for unit type Other, which has no number. Staff and Admin
 * screens show `?? 'Other'`; the Projector View shows nothing.
 */
export function unitLabel(act: { unitType: UnitType; unitNumber: string | null }): string | null {
	return act.unitType === 'Other' ? null : `${act.unitType} ${act.unitNumber}`;
}

/** The Unit as "Post 224", or "Other" for unit type Other. For Staff and Admin screens. */
export function unitOrOther(act: { unitType: UnitType; unitNumber: string | null }): string {
	return unitLabel(act) ?? 'Other';
}

/** The Lead Performer's full name. */
export function leadName(act: { firstName: string; lastName: string }): string {
	return `${act.firstName} ${act.lastName}`;
}

/** A Stage Number as "#12", with no padding. */
export function formatStageNumber(stageNumber: number): string {
	return `#${stageNumber}`;
}

/** The Act as "#12 Jane Doe". */
export function actTitle(act: {
	stageNumber: number;
	firstName: string;
	lastName: string;
}): string {
	return `#${act.stageNumber} ${leadName(act)}`;
}

/** 10 stored digits as (555) 123-4567. */
export function formatPhone(digits: string): string {
	return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** What a Contact Details filter matches against: the email, and the phone formatted and as raw digits. */
export function contactSearchText(contact: { email: string; phone: string }): string {
	return `${contact.email} ${formatPhone(contact.phone)} ${contact.phone}`;
}

/** The Lead Performer as their first name and the capitalised initial of their last name: "Jamie R.". */
export function shortName(act: { firstName: string; lastName: string }): string {
	return `${act.firstName} ${act.lastName.trim().charAt(0).toUpperCase()}.`;
}

/** The one time zone the show runs in; every displayed time uses it, on the server and in the browser alike. */
export const SHOW_TIME_ZONE = 'America/New_York';

/** A moment as "Feb 26, 2027, 7:05 PM", in the show's time zone. */
export function formatTimestamp(date: Date): string {
	return new Intl.DateTimeFormat('en-US', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: SHOW_TIME_ZONE
	}).format(date);
}

/** A moment's time of day as "7:05 PM", in the show's time zone. */
export function formatShortTime(date: Date): string {
	return new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: SHOW_TIME_ZONE }).format(
		date
	);
}

/** Whether a Media Link changed within the last day, so the audio person's list can flag it. */
export function isRecentlyChanged(changedAt: Date, now: Date): boolean {
	return now.getTime() - changedAt.getTime() < 24 * 60 * 60 * 1000;
}

/** When the Act reached each status it has reached, oldest first. */
export function statusHistory(act: {
	createdAt: Date;
	checkedInAt: Date | null;
	performedAt: Date | null;
	withdrawnAt: Date | null;
}): { label: string; at: Date }[] {
	const steps: [string, Date | null][] = [
		[statusLabels.registered, act.createdAt],
		[statusLabels.checked_in, act.checkedInAt],
		[statusLabels.performed, act.performedAt],
		[statusLabels.withdrawn, act.withdrawnAt]
	];
	return steps.flatMap(([label, at]) => (at ? [{ label, at }] : []));
}
