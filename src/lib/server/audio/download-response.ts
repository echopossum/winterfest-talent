/** A `Content-Disposition: attachment` value with an ASCII fallback and the UTF-8 filename. */
export function attachment(filename: string): string {
	const fallback = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
	return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
