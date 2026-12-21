export function decodeDetail(pieces: unknown, shared?: readonly string[]) {
	if (
		!Array.isArray(pieces) ||
		!pieces.length ||
		!pieces.every((piece) => typeof piece === 'string') ||
		(shared ? pieces.length !== shared.length : pieces.length % 2)
	)
		throw new Error('Invalid detail fragment');

	const body = shared ? pieces.map((text, i) => text + shared[i]).join('') : pieces.join('');
	return { body, frame: shared ?? pieces.filter((_, i) => i % 2 === 1) };
}
