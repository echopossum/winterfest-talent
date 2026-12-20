// What each audience may see of an Act. One allowlist mapper per audience, each listing exactly the
// fields that audience may see, so a column added to Acts later stays private until someone
// deliberately allows it here. Every operation that returns an Act (or rows derived from one)
// returns one of these views.
import { leadName, shortName, unitLabel, unitOrOther } from '../../act-display.ts';
import { restoreOutcome } from './act-transitions.ts';
import type { acts } from '../db/schema.ts';

type ActRow = typeof acts.$inferSelect;
type Performers = { firstName: string; lastName: string }[];

/** An Act row with its Performers attached. */
export type Act = ActRow & { performers: Performers };

/** Why the Lead Performer can't edit or withdraw their Act right now; null when they can. */
type OwnerLock = 'act_locked' | null;

/** The Lead Performer's own Act: includes Contact Details and the Media Link. */
export type OwnerActView = Pick<
	Act,
	| 'id'
	| 'stageNumber'
	| 'status'
	| 'firstName'
	| 'lastName'
	| 'email'
	| 'phone'
	| 'unitType'
	| 'unitNumber'
	| 'council'
	| 'description'
	| 'mediaLink'
	| 'mediaLinkChangedAt'
	| 'performers'
> & { lock: OwnerLock };

export function toOwnerActView(act: Act, lock: OwnerLock): OwnerActView {
	return {
		id: act.id,
		stageNumber: act.stageNumber,
		status: act.status,
		firstName: act.firstName,
		lastName: act.lastName,
		email: act.email,
		phone: act.phone,
		unitType: act.unitType,
		unitNumber: act.unitNumber,
		council: act.council,
		description: act.description,
		mediaLink: act.mediaLink,
		mediaLinkChangedAt: act.mediaLinkChangedAt,
		performers: act.performers,
		lock
	};
}

/**
 * An Act as an Admin sees it: every field except the owning account's id, plus Performers and, for
 * a Withdrawn Act, what Restore would return it to.
 */
export type AdminActView = Pick<
	Act,
	| 'id'
	| 'stageNumber'
	| 'status'
	| 'firstName'
	| 'lastName'
	| 'email'
	| 'phone'
	| 'unitType'
	| 'unitNumber'
	| 'council'
	| 'description'
	| 'mediaLink'
	| 'mediaLinkChangedAt'
	| 'checkedInAt'
	| 'queuedAt'
	| 'performedAt'
	| 'withdrawnAt'
	| 'createdAt'
	| 'updatedAt'
	| 'performers'
> & { restoreOutcome: 'performed' | 'registered' | null };

export function toAdminActView(act: Act): AdminActView {
	return {
		id: act.id,
		stageNumber: act.stageNumber,
		status: act.status,
		firstName: act.firstName,
		lastName: act.lastName,
		email: act.email,
		phone: act.phone,
		unitType: act.unitType,
		unitNumber: act.unitNumber,
		council: act.council,
		description: act.description,
		mediaLink: act.mediaLink,
		mediaLinkChangedAt: act.mediaLinkChangedAt,
		checkedInAt: act.checkedInAt,
		queuedAt: act.queuedAt,
		performedAt: act.performedAt,
		withdrawnAt: act.withdrawnAt,
		createdAt: act.createdAt,
		updatedAt: act.updatedAt,
		performers: act.performers,
		restoreOutcome: restoreOutcome(act)
	};
}

/**
 * An Act as Staff and Judges see it on show day: only the fields their pages show. Contact Details
 * and the owning account are left out. So is the Media Link: Staff and Admins see Media Links on the
 * Media Links list only, and Judges never do.
 */
export type ShowDayActView = Pick<
	Act,
	| 'id'
	| 'stageNumber'
	| 'status'
	| 'firstName'
	| 'lastName'
	| 'unitType'
	| 'unitNumber'
	| 'council'
	| 'description'
	| 'performers'
	| 'checkedInAt'
>;

export function toShowDayActView(act: Act): ShowDayActView {
	return {
		id: act.id,
		stageNumber: act.stageNumber,
		status: act.status,
		firstName: act.firstName,
		lastName: act.lastName,
		unitType: act.unitType,
		unitNumber: act.unitNumber,
		council: act.council,
		description: act.description,
		performers: act.performers,
		checkedInAt: act.checkedInAt
	};
}

/** The only things the public may see about an Act. */
export type ProjectorRow = { stageNumber: number; name: string; unit: string | null };

export function toProjectorRow(act: ActRow): ProjectorRow {
	return { stageNumber: act.stageNumber, name: shortName(act), unit: unitLabel(act) };
}

export type MediaLinkRow = {
	actId: string;
	stageNumber: number;
	leadPerformer: string;
	/** The Unit as "Post 224", or "Other". */
	unit: string;
	council: string;
	mediaLink: string;
	/** When the stored Media Link was last set, replaced or cleared. */
	changedAt: Date;
};

/** For an Act that has a Media Link and the time it last changed (the list only reads those). */
export function toMediaLinkRow(act: ActRow): MediaLinkRow {
	return {
		actId: act.id,
		stageNumber: act.stageNumber,
		leadPerformer: leadName(act),
		unit: unitOrOther(act),
		council: act.council,
		mediaLink: act.mediaLink!,
		changedAt: act.mediaLinkChangedAt!
	};
}

/** An Act's identity and Contact Details in Results; the ranking fields are added by Results. */
export type ResultActView = Pick<ActRow, 'id' | 'stageNumber' | 'firstName' | 'lastName'> & {
	/** Null when Contact Details are withheld for this Act. */
	contact: { email: string; phone: string } | null;
};

export function toResultActView(act: ActRow, withContact: boolean): ResultActView {
	return {
		id: act.id,
		stageNumber: act.stageNumber,
		firstName: act.firstName,
		lastName: act.lastName,
		contact: withContact ? { email: act.email, phone: act.phone } : null
	};
}
