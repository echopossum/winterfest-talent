import { error } from '@sveltejs/kit';
import { runAsActor } from '#lib/server/adapter.ts';
import { attachment } from '#lib/server/audio/download-response.ts';
import { audioStorage } from '#lib/server/audio/index.ts';
import * as show from '#lib/server/show/index.ts';

export async function GET({ params }) {
	if (!/^[0-9a-f-]{36}$/i.test(params.actId)) error(404, 'Not found');
	const file = await runAsActor((actor, db) =>
		show.downloadAudioTrack(actor, db, audioStorage, params.actId)
	);
	return new Response(file.stream, {
		headers: {
			'content-type': file.contentType,
			'content-disposition': attachment(file.filename),
			'cache-control': 'private, no-store'
		}
	});
}
