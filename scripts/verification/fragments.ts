import assert from 'node:assert/strict';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { fragmentPath } from '#lib/app/paths.js';
import {
	decodeDetail,
	detailBatchStart,
	readRows,
	readSeed,
	type DetailRow
} from '#lib/app/detail-fragment.js';
import { elements } from '#lib/data/catalog.js';

const encodings = {
	identity: (text: string) => Buffer.byteLength(text),
	gzip: (text: string) => gzipSync(text, { level: 6 }).byteLength,
	br: (text: string) =>
		brotliCompressSync(text, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }).byteLength
};

async function revision(build: string) {
	const html = await Bun.file(build + '/index.html').text();
	const version = html.match(/data-views="([a-z0-9]+)"/)?.[1];
	assert(version, 'Run bun run build to generate the navigation fragments');
	return version;
}

async function content(build: string, path: string) {
	const html = await Bun.file(build + path + 'index.html').text();
	const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
	assert(main, path);
	return main.replaceAll(' data-detail-part=""', '');
}

export async function fragments(baseline?: string) {
	const version = await revision('build');
	const previous = baseline ? await revision(baseline + '/build') : undefined;
	const batches = new Map<number, string>();
	const pages = await Promise.all(
		elements.map(async ({ number }) => {
			const path = `/element/${number}/`;
			const seed = await Bun.file('build' + fragmentPath(version, path)).text();
			const { frame, rows } = readSeed(JSON.parse(seed));
			const source = decodeDetail(frame, rows[number]);
			if (baseline)
				assert.equal(await content('build', path), await content(baseline + '/build', path), path);
			return { seed, frame, rows, source, number };
		})
	);
	const all: Record<number, DetailRow> = {};
	for (const { number } of pages) {
		const start = detailBatchStart(number);
		if (batches.has(start)) continue;
		const delta = await Bun.file(
			'build' + fragmentPath(version, `/element/${start}/`, true)
		).text();
		batches.set(start, delta);
		const rows = readRows(JSON.parse(delta));
		for (const id of Object.keys(rows)) assert.equal(detailBatchStart(Number(id)), start);
		Object.assign(all, rows);
	}
	assert.equal(Object.keys(all).length, pages.length);
	let pairs = 0;
	for (const { frame, rows } of pages) {
		for (const { number, source } of pages) {
			assert.deepEqual(decodeDetail(frame, all[number]), source);
			if (rows[number]) assert.deepEqual(decodeDetail(frame, rows[number]), source);
			pairs++;
		}
	}
	const sizes = Object.entries(encodings).map(([encoding, bytes]) => {
		const seeds = pages.map(({ seed }) => bytes(seed));
		const total = [...batches.values()].reduce((sum, batch) => sum + bytes(batch), 0);
		return {
			encoding,
			minInitial: Math.min(...seeds),
			maxInitial: Math.max(...seeds),
			batches: total,
			allFromHydrogen: seeds[0] + total
		};
	});
	return {
		version,
		previous,
		pages: pages.length,
		pairs,
		count: pages[0].frame.length,
		batches: batches.size,
		sizes
	};
}
