// The role-restricted areas and where each lives. Pure and browser-safe: the navigation and the
// post-sign-in landing both read this one map.

/** The role-restricted parts of the app. Everyone signed in also has their home page. */
export const areas = ['admin', 'staff', 'judging'] as const;
export type Area = (typeof areas)[number];

export const areaLinks: Record<Area, { href: string; label: string }> = {
	admin: { href: '/admin', label: 'Admin' },
	staff: { href: '/staff', label: 'Staff' },
	judging: { href: '/judging', label: 'Judging' }
};
