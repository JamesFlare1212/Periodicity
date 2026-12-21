import { getTrendValue, type Element, type TrendId } from '#lib/data/catalog.js';

export function pointLookup<T extends Pick<Element, 'number'>>(items: readonly T[]) {
	const first = items[0].number;
	const last = items[items.length - 1].number;
	const continuous = items.every((item, i) => item.number === first + i);
	return (target: number) => {
		if (continuous && first <= target && target <= last) {
			const lower = Math.floor(target);
			return items[lower - first + Number(target - lower > 0.5)];
		}
		return items.reduce((best, item) =>
			Math.abs(item.number - target) < Math.abs(best.number - target) ? item : best
		);
	};
}

export function chartLayout(
	chartItems: readonly Element[],
	trend: TrendId,
	compact: boolean,
	clientWidth = 840
) {
	const width = Math.max(290, clientWidth || 840);
	const height = compact ? 248 : 330;
	const left = width < 450 ? 47 : 60;
	const right = 15;
	const top = 18;
	const bottom = 38;
	const firstNumber = chartItems[0]?.number ?? 1;
	const lastNumber = chartItems.at(-1)?.number ?? 118;
	let minimum = 0;
	let peak = 0;
	for (const element of chartItems) {
		const value = getTrendValue(element, trend);
		if (value === null) continue;
		minimum = Math.min(minimum, value);
		peak = Math.max(peak, value);
	}
	const maximum = peak > minimum ? peak : minimum + 1;
	const range = maximum - minimum;
	const ticks = Array.from({ length: 5 }, (_, index) => minimum + (range * index) / 4);

	const count = width < 500 ? 4 : 6;
	const xTicks = [
		...new Set(
			Array.from({ length: count }, (_, index) =>
				Math.round(firstNumber + ((lastNumber - firstNumber) * index) / (count - 1))
			)
		)
	];
	function chartPath() {
		let result = '';
		let previousNumber: number | null = null;
		for (const element of chartItems) {
			const value = getTrendValue(element, trend);
			if (value === null) {
				previousNumber = null;
				continue;
			}
			result += `${previousNumber === element.number - 1 ? 'L' : 'M'}${x(element.number).toFixed(2)},${y(value).toFixed(2)} `;
			previousNumber = element.number;
		}
		return result;
	}
	const path = chartPath();
	function x(number: number) {
		return (
			left +
			((number - firstNumber) / Math.max(1, lastNumber - firstNumber)) * (width - left - right)
		);
	}
	function y(value: number) {
		return top + (1 - (value - minimum) / range) * (height - top - bottom);
	}
	const magnitude = Math.max(Math.abs(minimum), Math.abs(maximum));
	let tickFormatter: Intl.NumberFormat | undefined;
	function tickLabel(value: number) {
		if (value === 0) return '0';
		tickFormatter ??= new Intl.NumberFormat('en', {
			maximumFractionDigits: magnitude < 0.01 ? 1 : magnitude < 10 ? 2 : 0,
			notation:
				magnitude > 0 && magnitude < 0.01
					? 'scientific'
					: magnitude >= 10000
						? 'compact'
						: 'standard'
		});
		return tickFormatter.format(value);
	}

	return {
		width,
		height,
		left,
		right,
		top,
		bottom,
		firstNumber,
		lastNumber,
		x,
		y,
		ticks,
		xTicks,
		tickLabel,
		path
	};
}
