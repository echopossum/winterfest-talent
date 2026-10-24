import { AUDIO_DIR } from '$app/env/private';
import { createAudioStorage } from './audio-storage.ts';

/** The deployment's audio storage, rooted at the `audio-data` volume. */
export const audioStorage = createAudioStorage(AUDIO_DIR);
