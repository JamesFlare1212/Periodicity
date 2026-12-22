export const detailBatchSize = 12;

export function detailBatchStart(number: number) {
	return number - ((number - 1) % detailBatchSize);
}

export interface DetailRow {
	title: string;
	description: string;
	slots: string[];
}

export interface DetailSeed {
	frame: string[];
	rows: Record<number, DetailRow>;
}

function strings(input: unknown): input is string[] {
	return (
		Array.isArray(input) && input.length > 0 && input.every((item) => typeof item === 'string')
	);
}

export function decodeDetail(frame: unknown, row: DetailRow) {
	if (!strings(frame) || !strings(row?.slots) || frame.length !== row.slots.length)
		throw new Error('Invalid detail fragment');
	return {
		title: row.title,
		description: row.description,
		body: row.slots.map((value, i) => value + frame[i]).join('')
	};
}
