import assert from 'node:assert/strict';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { fragmentPath } from '#lib/app/paths.js';
import { decodeDetail } from '#lib/app/detail-fragment.js';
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

export async function fragments(baseline?: string) {
	const version = await revision('build');
	const previous = baseline ? await revision(baseline + '/build') : undefined;
	const pages = await Promise.all(
		elements.map(async (item) => {
			const path = '/element/' + item.number + '/';
			const seed = await Bun.file('build' + fragmentPath(version, path)).text();
			const delta = await Bun.file('build' + fragmentPath(version, path, true)).text();
			const { title, description, body } = JSON.parse(seed);
			const decoded = decodeDetail(body);
			const source = JSON.stringify({ title, description, body: decoded.body });
			if (previous)
				assert.equal(
					source,
					await Bun.file(baseline + '/build' + fragmentPath(previous, path)).text(),
					path
				);
			return { source, seed, delta, frame: decoded.frame };
		})
	);
	let pairs = 0;
	for (const { frame } of pages) {
		for (const { delta, source } of pages) {
			const { title, description, slots } = JSON.parse(delta);
			const { body } = decodeDetail(slots, frame);
			assert.equal(JSON.stringify({ title, description, body }), source);
			pairs++;
		}
	}
	const sizes = Object.entries(encodings).map(([encoding, bytes]) => {
		const extra: number[] = [],
			saved: number[] = [];
		for (const { source, seed, delta } of pages) {
			const original = bytes(source);
			extra.push(bytes(seed) - original);
			saved.push(original - bytes(delta));
		}
		const maxInitial = Math.max(...extra);
		const minLater = Math.min(...saved);
		assert(minLater > maxInitial);
		return {
			encoding,
			minInitial: Math.min(...extra),
			maxInitial,
			minLater,
			maxLater: Math.max(...saved),
			twoPageLowerBound: minLater - maxInitial,
			allSaved: saved.slice(1).reduce((a, b) => a + b, 0) - extra[0]
		};
	});
	return { version, previous, pages: pages.length, pairs, count: pages[0].frame.length, sizes };
}
