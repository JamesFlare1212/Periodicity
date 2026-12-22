export interface Sample {
	path: string;
	result: {
		blank: { heap: number };
		cold: Snapshot;
		actions: Snapshot;
		bytes: number;
	};
}

interface Snapshot {
	bytes: number;
	cpuMs: number;
	scriptMs: number;
	compileMs: number;
	heap: number;
	nodes: number;
	listeners: number;
}

function median(values: number[]) {
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function summarize(samples: Sample[]) {
	const pages = [...new Set(samples.map((s) => s.path))].map((path) => {
		const runs = samples.filter((s) => s.path === path);
		const measure = (get: (r: Sample['result']) => number) =>
			median(runs.map(({ result }) => get(result)));
		return {
			path,
			coldBytes: measure((r) => r.cold.bytes),
			interactedBytes: measure((r) => r.actions.bytes),
			coldAppHeap: measure((r) => r.cold.heap - r.blank.heap),
			interactedAppHeap: measure((r) => r.actions.heap - r.blank.heap),
			coldHeap: measure((r) => r.cold.heap),
			interactedHeap: measure((r) => r.actions.heap),
			coldJsMs: measure((r) => r.cold.scriptMs + r.cold.compileMs),
			interactionJsMs: measure((r) => r.actions.scriptMs + r.actions.compileMs),
			jsMs: measure(
				(r) => r.cold.scriptMs + r.cold.compileMs + r.actions.scriptMs + r.actions.compileMs
			),
			coldCpuMs: measure((r) => r.cold.cpuMs),
			interactionCpuMs: measure((r) => r.actions.cpuMs),
			cpuMs: measure((r) => r.cold.cpuMs + r.actions.cpuMs),
			nodes: measure((r) => r.cold.nodes),
			listeners: measure((r) => r.cold.listeners)
		};
	});
	const totals: Record<string, number> = {};
	for (const page of pages) {
		for (const [key, value] of Object.entries(page)) {
			if (typeof value === 'number') totals[key] = (totals[key] ?? 0) + value;
		}
	}
	const journeys = samples.filter((s) => s.path === '/').map((s) => s.result.bytes);
	if (journeys.length) totals.journeyBytes = median(journeys);
	return { pages, totals };
}

export function report(builds: { dir: string; samples: Sample[] }[]) {
	const summaries = builds.map(({ dir, samples }) => ({ dir, ...summarize(samples) }));
	const [before, ...candidates] = summaries;
	for (const summary of summaries) {
		console.error(summary.dir);
		for (const page of summary.pages) {
			console.error(
				`${page.path}  ${page.coldBytes} bytes, ${page.coldAppHeap} B app heap, ${page.jsMs.toFixed(2)} ms JS, ${page.cpuMs.toFixed(2)} ms main thread`
			);
		}
	}
	for (const after of candidates) {
		console.error('Change in the sum of page medians', before.dir, '→', after.dir);
		for (const [key, value] of Object.entries(before.totals)) {
			if (value > 0)
				console.error(
					key.padEnd(21),
					value.toFixed(2),
					'→',
					after.totals[key].toFixed(2),
					`(${((after.totals[key] / value - 1) * 100).toFixed(1)}%)`
				);
		}
	}
	return summaries;
}

export function visitOrder<T>(builds: T[], run: number, page: number) {
	if (builds.length < 3) return run % 2 ? builds : [...builds].reverse();
	const orders = [
		[0, 1, 2],
		[1, 2, 0],
		[2, 0, 1],
		[2, 1, 0],
		[1, 0, 2],
		[0, 2, 1]
	];
	return orders[(run + page) % orders.length].map((index) => builds[index]);
}
