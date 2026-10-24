import { error } from '@sveltejs/kit';
import { runAsActor } from '#lib/server/adapter.ts';
import { attachment } from '#lib/server/audio/download-response.ts';
import { audioStorage } from '#lib/server/audio/index.ts';
import * as show from '#lib/server/show/index.ts';

export async function GET({ url }) {
	const since = new Date(url.searchParams.get('since') ?? '');
	if (Number.isNaN(since.getTime())) error(400, 'Choose a valid time.');
	const zip = await runAsActor((actor, db) =>
		show.downloadAudioChangedSince(actor, db, audioStorage, since)
	);
	return new Response(zip, {
		headers: {
			'content-type': 'application/zip',
			'content-disposition': attachment('Winterfest audio - changed.zip'),
			'cache-control': 'private, no-store'
		}
	});
}
