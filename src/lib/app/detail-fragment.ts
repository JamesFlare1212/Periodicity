export const detailBatchSize = 12;

export function detailBatchStart(number: number) {
	return number - ((number - 1) % detailBatchSize);
}

interface Metadata {
	title: string;
	description: string;
}

export interface DetailRow extends Metadata {
	slots: string[];
}

export interface DetailSeed {
	frame: string[];
	rows: Record<number, DetailRow>;
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function strings(input: unknown): input is string[] {
	return (
		Array.isArray(input) && input.length > 0 && input.every((item) => typeof item === 'string')
	);
}

function metadata(value: unknown): value is Metadata & Record<string, unknown> {
	return record(value) && typeof value.title === 'string' && typeof value.description === 'string';
}

export function readView(value: unknown) {
	if (!metadata(value) || typeof value.body !== 'string') throw new Error('Invalid page fragment');
	return { title: value.title, description: value.description, body: value.body };
}

function validRows(value: unknown): value is DetailSeed['rows'] {
	return record(value) && Object.values(value).every((row) => metadata(row) && strings(row.slots));
}

export function readRows(value: unknown) {
	if (!validRows(value)) throw new Error('Invalid detail fragment');
	return value;
}

export function readSeed(value: unknown): DetailSeed {
	if (!record(value) || !strings(value.frame)) throw new Error('Invalid detail fragment');
	return { frame: value.frame, rows: readRows(value.rows) };
}

export function decodeDetail(frame: readonly string[], row: DetailRow) {
	if (!row || frame.length !== row.slots.length) throw new Error('Invalid detail fragment');
	return {
		title: row.title,
		description: row.description,
		body: row.slots.map((value, i) => value + frame[i]).join('')
	};
}
