import { runAsActor } from '#lib/server/adapter.ts';
import { attachment } from '#lib/server/audio/download-response.ts';
import { audioStorage } from '#lib/server/audio/index.ts';
import * as show from '#lib/server/show/index.ts';

export async function GET() {
	const zip = await runAsActor((actor, db) => show.downloadAllAudio(actor, db, audioStorage));
	return new Response(zip, {
		headers: {
			'content-type': 'application/zip',
			'content-disposition': attachment('Winterfest audio.zip'),
			'cache-control': 'private, no-store'
		}
	});
}
