import { detailBatchSize, type DetailRow } from '#lib/app/detail-fragment.js';

export function groupDetails(bodies: readonly string[]) {
	if (!bodies.length) return [];
	let common = bodies[0].split(/(?<=>)/).filter((s) => s.length >= 20);
	for (const body of bodies.slice(1)) {
		let start = 0;
		common = common.filter((block) => {
			const at = body.indexOf(block, start);
			if (at < 0) return false;
			start = at + block.length;
			return true;
		});
	}
	const offsets = bodies.map(() => 0);
	const frame = [''];
	const slots = bodies.map(() => ['']);
	for (const block of [...common, '']) {
		const values = bodies.map((text, i) => {
			const start = offsets[i];
			const at = block ? text.indexOf(block, start) : text.length;
			if (at < start) throw new Error('Missing shared section');
			offsets[i] = at + block.length;
			return text.slice(start, at);
		});
		const index = frame.length - 1;
		const first = values[0];
		if (values.every((s) => s === first)) {
			frame[index] += first + block;
			continue;
		}
		const n = Math.min(...values.map((s) => s.length));
		let left = 0;
		let right = 0;
		while (left < n && values.every((s) => s[left] === first[left])) left++;
		while (left + right < n && values.every((s) => s.at(-right - 1) === first.at(-right - 1)))
			right++;
		frame[index] += first.slice(0, left);
		frame.push(first.slice(first.length - right) + block);
		for (const [i, value] of values.entries())
			slots[i].push(value.slice(left, value.length - right));
	}
	return bodies.map((body, i) => {
		const values = slots[i];
		if (values.map((s, j) => s + frame[j]).join('') !== body)
			throw new Error('Invalid detail grouping');
		return { frame, slots: values };
	});
}

export function detailFragments(
	views: readonly { title: string; description: string; body: string }[]
) {
	const groups = groupDetails(views.map((view) => view.body));
	const rows: DetailRow[] = views.map(({ title, description }, i) => ({
		title,
		description,
		slots: groups[i].slots
	}));
	function range(start: number, end: number) {
		return Object.fromEntries(rows.slice(start, end).map((row, i) => [start + i + 1, row]));
	}
	return groups.map(({ frame }, i) => ({
		seed: JSON.stringify({ frame, rows: range(Math.max(0, i - 1), i + 2) }),
		batch: i % detailBatchSize === 0 ? JSON.stringify(range(i, i + detailBatchSize)) : undefined
	}));
}
