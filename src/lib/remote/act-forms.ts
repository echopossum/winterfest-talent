import * as v from 'valibot';
import { audioStorage } from '#lib/server/audio/index.ts';
import { actDetailsSchema, audioUploadSchema } from '#lib/server/show/index.ts';

/** Act details plus the optional Audio Track file, as the registration and edit forms submit them. */
export const actFormSchema = v.intersect([
	actDetailsSchema,
	v.object({ audio: audioUploadSchema })
]);

/** The Audio Track to save together with the Act's details, when the form included one. */
export const withAudio = (audio: File | undefined) =>
	audio ? { audio: { storage: audioStorage, file: audio } } : {};
