import type { Actor, Role, UserActor } from './actor.ts';
import { DomainError } from './errors.ts';

/** The role-restricted parts of the app. Everyone signed in also has their home page. */
export const areas = ['staff', 'judging', 'admin'] as const;
export type Area = (typeof areas)[number];

const areasByRole: Record<Role, Area[]> = {
	staff: ['staff'],
	judge: ['judging'],
	admin: ['staff', 'judging', 'admin']
};

export function areasFor(actor: Actor): Area[] {
	if (actor.kind === 'anonymous' || actor.role === null) return [];
	return areasByRole[actor.role];
}

/** Where an actor lands after signing in: their own area (Admins land on Admin), else Home. */
export function landingPathFor(actor: Actor): string {
	if (actor.kind === 'anonymous') return '/';
	switch (actor.role) {
		case 'admin':
			return '/admin';
		case 'staff':
			return '/staff';
		case 'judge':
			return '/judging';
		default:
			return '/';
	}
}

export function canEnter(actor: Actor, area: Area): boolean {
	return areasFor(actor).includes(area);
}

export function assertCanEnter(actor: Actor, area: Area): void {
	if (!canEnter(actor, area)) throw new DomainError('not_permitted');
}

/** Only a member of the Judging Panel (an account with the Judge role); Admins are not on it. */
export function assertIsJudge(actor: Actor): UserActor {
	if (actor.kind !== 'user' || actor.role !== 'judge') throw new DomainError('not_permitted');
	return actor;
}
