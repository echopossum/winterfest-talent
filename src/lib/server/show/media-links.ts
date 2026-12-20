import { and, asc, isNotNull } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { acts } from '../db/schema.ts';
import type { Actor } from './actor.ts';
import { notWithdrawn } from './act-queries.ts';
import { toMediaLinkRow, type MediaLinkRow } from './act-views.ts';
import { assertCanEnter } from './areas.ts';

/** Every non-Withdrawn Act that has a Media Link, by Stage Number. For Staff and Admins. */
export async function listMediaLinks(actor: Actor, db: Db): Promise<MediaLinkRow[]> {
	assertCanEnter(actor, 'staff');

	const rows = await db
		.select()
		.from(acts)
		.where(and(notWithdrawn, isNotNull(acts.mediaLink), isNotNull(acts.mediaLinkChangedAt)))
		.orderBy(asc(acts.stageNumber));

	return rows.map(toMediaLinkRow);
}

/** Neutralises spreadsheet formulas (leading `'`), then applies RFC 4180 quoting. */
const csvField = (raw: string) => {
	const value = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
	return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
};

/** The Media Links listing as CSV text (RFC 4180: CRLF rows, quoted where needed). For Staff and Admins. */
export async function mediaLinksCsv(actor: Actor, db: Db): Promise<string> {
	const rows = await listMediaLinks(actor, db);
	const lines = [
		['Stage Number', 'Lead Performer', 'Unit', 'Council', 'Media Link', 'Changed At'],
		...rows.map((row) => [
			String(row.stageNumber),
			row.leadPerformer,
			row.unit,
			row.council,
			row.mediaLink,
			row.changedAt.toISOString()
		])
	];
	return lines.map((line) => line.map(csvField).join(',')).join('\r\n') + '\r\n';
}
