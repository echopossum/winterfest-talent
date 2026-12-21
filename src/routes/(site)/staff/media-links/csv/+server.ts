import { runAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';

export async function GET() {
	const csv = await runAsActor(show.mediaLinksCsv);
	return new Response(csv, {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': 'attachment; filename="Winterfest media links.csv"',
			'cache-control': 'private, no-store'
		}
	});
}
