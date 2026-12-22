import assert from 'node:assert/strict';
import {
	elements,
	getPhaseAtTemperature,
	ROOM_TEMPERATURE,
	type Element,
	type Phase
} from '#lib/data/catalog.js';
import { pickerLabel, pickerTitle } from '#lib/components/table/element-display.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import { phaseIndex, phaseCursor } from '../../src/client/phase-index.js';
import { trendIds } from '#lib/data/types.js';
import { chartLayout, pointLookup } from '#lib/components/trends/chart-layout.js';
import { updatePicker } from '#lib/components/compare/picker.js';
import { scan } from './reference.js';

function adjacent(value: number, direction: 1 | -1) {
	const view = new DataView(new ArrayBuffer(8));
	view.setFloat64(0, value);
	view.setBigUint64(0, view.getBigUint64(0) + BigInt(direction));
	return view.getFloat64(0);
}

export function charts(reference?: typeof chartLayout) {
	const sets = [
		elements,
		...Array.from({ length: 7 }, (_, i) => elements.filter((item) => item.period === i + 1))
	];
	let layouts = 0;
	let probes = 0,
		midpoints = 0;
	for (const items of sets) {
		assert(items.length > 0);
		const closest = pointLookup(items);
		if (reference) {
			for (const trend of trendIds) {
				for (const compact of [true, false]) {
					for (const width of [260, 449, 450, 499, 500, 840]) {
						const old = reference(items, trend, compact, width);
						const current = chartLayout(items, trend, compact, width);
						assert.equal(current.path, old.path);
						assert.deepEqual(current.ticks, old.ticks);
						assert.deepEqual(current.xTicks, old.xTicks);
						assert.deepEqual(current.ticks.map(current.tickLabel), old.ticks.map(old.tickLabel));
						layouts++;
					}
				}
			}
		}
		const first = items[0].number;
		const last = items[items.length - 1].number;
		assert(items.every((x, i) => x.number === first + i));
		const targets = new Set([
			first,
			last,
			-Infinity,
			Infinity,
			NaN,
			0,
			1e100,
			first - 0.1,
			last + 0.1
		]);
		for (let i = first; i < last; i++) {
			const mid = i + 0.5;
			midpoints++;
			for (const x of [i, mid, i + 1]) {
				targets.add(x);
				targets.add(adjacent(x, -1));
				targets.add(adjacent(x, 1));
			}
			assert.equal(scan(items, mid).number, i);
		}
		for (let i = 0; i <= 2048; i++) targets.add(first + (i * (last - first)) / 2048);
		for (const target of targets) {
			const result = closest(target);
			assert.equal(result, scan(items, target));
			if (first <= target && target <= last) {
				const t = BigInt(target * 2 ** 52);
				const nearest = (t + (1n << 51n) - 1n) >> 52n;
				assert.equal(result.number, Number(nearest));
			}
			probes++;
		}
	}
	const gapped = [elements[0], elements[4], elements[19]];
	const fallback = pointLookup(gapped);
	for (let t = 0; t < 25; t += 0.25) assert.equal(fallback(t), scan(gapped, t));
	return {
		sizes: sets.map((items) => items.length),
		layouts,
		midpoints,
		probes,
		tie: { target: 6.5, source: scan(elements, 6.5).number, rounded: Math.round(6.5) }
	};
}

const phases: Phase[] = ['solid', 'gas', 'liquid', 'unknown'];

export function temperatures() {
	assert(elements.every((x, i) => x.number === i + 1));
	assert(
		elements.every((x) =>
			[x.boilingPoint, x.meltingPoint].every(
				(edge) => edge === null || (Number.isFinite(edge) && edge >= 0)
			)
		)
	);
	const limits = [
		...new Set([
			0,
			6000,
			273.15,
			ROOM_TEMPERATURE,
			...elements.flatMap((x) =>
				[x.boilingPoint, x.meltingPoint].filter(
					(v): v is number => v !== null && v >= 0 && v <= 6000
				)
			)
		])
	].sort((a, b) => a - b);
	const cells = limits.flatMap((lo, i) => {
		if (i === 0) return [lo];
		const before = limits[i - 1];
		const inside = (before + lo) / 2;
		assert(before < inside && inside < lo);
		return [inside, lo];
	});
	const rows = cells.map((t) => elements.map((x) => getPhaseAtTemperature(x, t)));
	const totals = rows.map((row) => phases.map((p) => row.filter((x) => x === p).length));
	const index = phaseIndex(elements);
	for (const [i, from] of cells.entries()) {
		const cursor = phaseCursor(elements, from, index);
		for (const [j, to] of cells.entries()) {
			const updates = cursor.change(to);
			for (let k = 0; k < elements.length; k++) {
				const item = elements[k];
				if (
					cursor.states[item.number] !== rows[j][k] ||
					updates.has(item) !== (rows[i][k] !== rows[j][k])
				)
					throw new Error('Phase or dirty-set mismatch ' + [from, to, item.name].join(', '));
			}
			for (let p = 0; p < phases.length; p++) assert.equal(cursor.counts[phases[p]], totals[j][p]);
			cursor.change(from);
		}
	}
	const example = {
		...elements[0],
		meltingPoint: null,
		boilingPoint: null,
		phase: 'solid' as const
	};
	const exceptional = phaseCursor([example], 273);
	for (const t of [273.15, 273.16, 298.15, 298.16, 298.15, 273.15]) {
		exceptional.change(t);
		assert.equal(exceptional.states[1], getPhaseAtTemperature(example, t));
	}
	const thresholdCases = [null, 10, 20];
	let artificialPairs = 0;
	for (const meltingPoint of thresholdCases) {
		for (const boilingPoint of thresholdCases) {
			const sample = { ...example, meltingPoint, boilingPoint };
			const points = [0, 9, 10, 11, 19, 20, 21, 273.15, 298.15];
			for (const from of points)
				for (const to of points) {
					const cursor = phaseCursor([sample], from);
					const before = getPhaseAtTemperature(sample, from);
					const after = getPhaseAtTemperature(sample, to);
					assert.equal(cursor.change(to).size, Number(before !== after));
					assert.equal(cursor.states[1], after);
					for (const phase of phases) assert.equal(cursor.counts[phase], Number(phase === after));
					artificialPairs++;
				}
		}
	}
	const init = VIEW_DEFAULTS.explore.temperature;
	const cursor = phaseCursor(elements, init, index);
	let changes = 0,
		lookups = 0,
		steps = 0,
		from: number = init;
	for (let to = 300; to <= 3200; to += 100) {
		lookups += Array.from(index.window(from, to)).length;
		changes += cursor.change(to).size;
		from = to;
		steps++;
	}
	return {
		edges: index.edges,
		limits: limits.length,
		cells: cells.length,
		pairs: cells.length ** 2,
		tileChecks: cells.length ** 2 * elements.length,
		artificialPairs,
		steps,
		changes,
		lookups,
		calls: { before: 2 * elements.length * steps + changes, after: lookups }
	};
}

const ids = elements.map((item) => item.number);

function state(selected: readonly number[], item: Element) {
	const chosen = selected.includes(item.number);
	const disabled = selected.length === 4 && !chosen;
	return [chosen, disabled, pickerLabel(item, chosen), pickerTitle(item, disabled), chosen];
}

function transition(old: number[], next: number[]) {
	const selection = new Map<number, boolean>();
	const disabled = new Map<number, boolean>();
	updatePicker(
		old,
		next,
		(item, value) => {
			assert(!selection.has(item.number));
			selection.set(item.number, value);
		},
		(item, value) => {
			assert(!disabled.has(item.number));
			disabled.set(item.number, value);
		}
	);
	const beforeFull = old.length === 4;
	const afterFull = next.length === 4;
	let writes = 0,
		needed = 0,
		touched = 0;
	for (const item of elements) {
		const prev = state(old, item),
			after = state(next, item);
		const diff = prev.filter((v, i) => v !== after[i]).length;
		if (diff > 0) touched++;
		assert.equal(selection.get(item.number), prev[0] === after[0] ? undefined : after[0]);
		assert.equal(disabled.get(item.number), prev[1] === after[1] ? undefined : after[1]);
		needed += diff;
		const changed = prev[0] !== after[0];
		if (changed || beforeFull !== afterFull) writes += changed ? 5 : 2;
	}
	assert.equal(needed, 3 * selection.size + 2 * disabled.size);
	assert(needed <= writes);
	const membershipTests =
		old.length + next.length + (beforeFull !== afterFull ? elements.length : 0);
	return { membershipTests, writes, needed, touched };
}

export function comparisons() {
	let patterns = 0;
	for (let a = 0; a <= 4; a++)
		for (let b = 0; b <= 4; b++)
			for (let common = 0; common <= Math.min(a, b); common++) {
				const old = ids.slice(0, a);
				const next = [...ids.slice(0, common), ...ids.slice(a, a + b - common)].reverse();
				const { touched } = transition(old, next);
				assert.equal(touched, (a === 4) !== (b === 4) ? ids.length - common : a + b - 2 * common);
				patterns++;
			}
	let current = [...VIEW_DEFAULTS.compare.elements];
	const totals = { membershipTests: 0, writes: 0, needed: 0, touched: 0 };
	const actions = [1, 8, 1, 8, 26, 79, 26, 79];
	for (const n of actions) {
		const next = current.includes(n) ? current.filter((x) => x !== n) : [...current, n];
		const run = transition(current, next);
		for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += run[key];
		current = next;
	}
	assert.deepEqual(current, VIEW_DEFAULTS.compare.elements);
	return {
		patterns,
		steps: actions.length,
		originalVisits: ids.length * actions.length,
		originalMembershipTests: 2 * ids.length * actions.length,
		...totals,
		addThird: transition([6, 14], [6, 14, 1]),
		addFourth: transition([6, 14, 1], [6, 14, 1, 8])
	};
}
