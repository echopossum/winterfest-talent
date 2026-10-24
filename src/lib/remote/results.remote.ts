import { query } from '$app/server';
import { runAsActor } from '#lib/server/adapter.ts';
import { formatPhone, getResults } from '#lib/server/show/index.ts';

/** The ranked Results with contact phones formatted for display. Admin only. */
export const getResultsPage = query(() =>
	runAsActor(async (actor, db) => {
		const results = await getResults(actor, db);
		return {
			...results,
			rows: results.rows.map((row) => ({
				...row,
				contact: row.contact && { ...row.contact, phone: formatPhone(row.contact.phone) }
			}))
		};
	})
);
