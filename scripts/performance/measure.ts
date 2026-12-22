import { chromium, type Browser, type CDPSession } from '@playwright/test';
import { resolve, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { masses } from '#lib/data/masses.js';
import { report, visitOrder } from './report.js';
import { exercise, navigate, openNextDetail, paths, ready } from './workload.js';

const details = process.env.DETAIL_TOUR === '1';
const rounds = Number(process.env.ROUNDS ?? (details ? 1 : 5));
if (!Number.isInteger(rounds) || rounds < 1) throw new Error('ROUNDS must be a positive integer.');
const mobile = process.env.MOBILE === '1';
const reducedMotion = process.env.REDUCED_MOTION === '1' ? 'reduce' : 'no-preference';
const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const encoding = process.env.ENCODING ?? 'gzip';
if (!['gzip', 'br', 'identity'].includes(encoding))
	throw new Error('ENCODING must be gzip, br or identity.');

function serve(directory: string) {
	const root = resolve(directory);
	const cache = new Map<string, Response>();
	return Bun.serve({
		hostname: '127.0.0.1',
		port: 0,
		async fetch(request) {
			const path = new URL(request.url).pathname;
			if (path === '/blank')
				return new Response('<!doctype html><html lang="en"><head></head><body></body></html>', {
					headers: { 'Content-Type': 'text/html' }
				});
			const file = resolve(root, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
			if (!file.startsWith(root + sep)) return new Response('', { status: 404 });
			const cached = cache.get(file);
			if (cached) return cached.clone();
			const asset = Bun.file(file);
			if (!(await asset.exists())) return new Response('', { status: 404 });
			const bytes = await asset.bytes();
			const compress = encoding !== 'identity' && /\.(html|js|css|json|svg|ico)$/.test(file);
			const headers = new Headers({ 'Content-Type': asset.type, 'Cache-Control': 'max-age=600' });
			if (compress) headers.set('Content-Encoding', encoding);
			const body = !compress
				? bytes
				: encoding === 'br'
					? brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } })
					: gzipSync(bytes, { level: 6 });
			const response = new Response(body, { headers });
			cache.set(file, response);
			return response.clone();
		}
	});
}

async function counters(client: CDPSession) {
	const { metrics } = await client.send('Performance.getMetrics');
	return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
}
function duration(from: Record<string, number>, to: Record<string, number>) {
	const delta = (key: string) => Math.round((to[key] - from[key]) * 1e6) / 1000;
	return {
		cpuMs: delta('TaskDuration'),
		scriptMs: delta('ScriptDuration'),
		compileMs: delta('V8CompileDuration'),
		styleMs: delta('RecalcStyleDuration'),
		layoutMs: delta('LayoutDuration')
	};
}

async function visit(browser: Browser, origin: URL, path: string) {
	const page = await browser.newPage({
		viewport,
		isMobile: mobile,
		hasTouch: mobile,
		locale: 'en-US',
		reducedMotion
	});
	try {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('requestfailed', (request) => errors.push(request.url()));
		const client = await page.context().newCDPSession(page);
		await client.send('Performance.enable', { timeDomain: 'threadTicks' });
		await page.goto(new URL('blank', origin).href);
		await client.send('Network.enable');
		const pending = new Map<string, string>();
		const files: { path: string; bytes: number }[] = [];
		client.on('Network.requestWillBeSent', ({ requestId, request }) => {
			if (!request.url.startsWith('data:')) pending.set(requestId, new URL(request.url).pathname);
		});
		client.on('Network.responseReceived', ({ response }) => {
			if (response.url.startsWith('data:')) return;
			if (response.status >= 400 || new URL(response.url).origin !== origin.origin)
				errors.push(response.url);
		});
		client.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
			const path = pending.get(requestId);
			if (path) files.push({ path, bytes: encodedDataLength });
			pending.delete(requestId);
		});
		const bytes = () => files.reduce((sum, file) => sum + file.bytes, 0);
		const heap = async () => {
			await client.send('HeapProfiler.collectGarbage');
			const { JSHeapUsedSize, Nodes, JSEventListeners } = await counters(client);
			return { heap: JSHeapUsedSize, nodes: Nodes, listeners: JSEventListeners };
		};
		const blank = await heap();
		const start = await counters(client);
		await page.goto(new URL(details ? '/?element=1' : path, origin).href);
		await page.evaluate(ready);
		if (details || pending.size) await page.waitForLoadState('networkidle');
		const loaded = await counters(client);
		const cold = {
			...duration(start, loaded),
			...(await heap()),
			bytes: bytes(),
			requests: files.length
		};
		const interactive = await counters(client);
		const detailBytes = details ? [cold.bytes] : undefined;
		if (detailBytes) {
			page.on('request', (request) => {
				if (request.resourceType() === 'document')
					errors.push('Unexpected full navigation to ' + request.url());
			});
			for (const { number, name } of masses) {
				await page.evaluate(openNextDetail, { number, name });
				const deadline = performance.now() + 10000;
				while (pending.size && !errors.length && performance.now() < deadline) await Bun.sleep(5);
				if (pending.size || errors.length)
					throw new Error([...errors, ...pending.values()].join(', '));
				detailBytes.push(bytes());
			}
		} else await page.evaluate(exercise);
		const end = await counters(client);
		const actions = {
			...duration(interactive, end),
			...(await heap()),
			bytes: bytes(),
			requests: files.length
		};
		if (!details && path === '/') await page.evaluate(navigate);
		await page.waitForLoadState('networkidle');
		if (errors.length || pending.size) throw new Error([...errors, ...pending.values()].join(', '));
		return { blank, cold, actions, bytes: bytes(), files, detailBytes };
	} finally {
		await page.close();
	}
}

const dirs = process.argv.slice(2);
if (!dirs.length) dirs.push('build');
if (dirs.length > 3) throw new Error('Pass a baseline and at most two candidates.');
for (const directory of dirs)
	if (!(await Bun.file(resolve(directory, 'index.html')).exists()))
		throw new Error('Missing ' + directory + '/index.html');
const builds = dirs.map((dir) => ({
	dir,
	server: serve(dir),
	samples: [] as { path: string; run: number; result: Awaited<ReturnType<typeof visit>> }[]
}));
const browser = await chromium.launch();
try {
	for (let run = 0; run <= rounds; run++) {
		for (const [index, path] of (details ? ['/'] : paths).entries()) {
			for (const build of visitOrder(builds, run, index)) {
				const result = await visit(browser, build.server.url, path);
				if (run > 0) build.samples.push({ run, path, result });
				console.error(
					run,
					build.dir,
					path,
					result.cold.bytes,
					result.cold.cpuMs,
					result.actions.cpuMs,
					result.cold.heap - result.blank.heap,
					result.bytes
				);
			}
		}
	}
	const summaries = report(builds);
	console.log(
		JSON.stringify(
			{
				browser: browser.version(),
				viewport,
				reducedMotion,
				encoding,
				details,
				rounds,
				summaries,
				builds: builds.map(({ dir, samples }) => ({ dir, samples }))
			},
			null,
			2
		)
	);
} finally {
	await browser.close();
	await Promise.all(builds.map(({ server }) => server.stop(true)));
}
