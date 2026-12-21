import type { Actor, Role, UserActor } from './actor.ts';
import { DomainError } from './errors.ts';

import { areaLinks, areas, type Area } from '../../area-links.ts';

export { areas, type Area };

const areasByRole: Record<Role, Area[]> = {
	staff: ['staff'],
	judge: ['judging'],
	admin: ['admin', 'staff', 'judging']
};

export function areasFor(actor: Actor): Area[] {
	if (actor.kind === 'anonymous' || actor.role === null) return [];
	return areasByRole[actor.role];
}

/** Where an actor lands after signing in: the first of their areas (Admins' first is Admin), else Home. */
export function landingPathFor(actor: Actor): string {
	const [first] = areasFor(actor);
	return first ? areaLinks[first].href : '/';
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
