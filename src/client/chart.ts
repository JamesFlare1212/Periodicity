import { chartLayout, pointLookup } from '#lib/components/trends/chart-layout.js';
import {
	elements,
	trendById,
	formatTrendValue,
	type Element as ChemicalElement,
	type TrendId
} from '#lib/data/catalog.js';
import { find, text } from './dom.js';

function attributes(node: Element, values: Record<string, number | string>) {
	for (const [name, value] of Object.entries(values)) {
		if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value));
	}
}

export function connectChart(
	chart: HTMLElement,
	signal: AbortSignal,
	onSelect?: (number: number) => void
) {
	const svg = find<SVGSVGElement>(chart, 'svg');
	const surface = find<SVGRectElement>(svg, '.chart-interaction');
	const guide = find<SVGLineElement>(svg, '[data-guide]');
	const path = find<SVGPathElement>(svg, '.trend-path');
	const grid = svg.querySelectorAll('[data-grid-line]');
	const vertical = svg.querySelectorAll('[data-tick-y]');
	const horizontal = svg.querySelectorAll('[data-tick-x]');
	const readout = find<HTMLAnchorElement>(chart, '.readout-element');
	const name = find(readout, 'strong');
	const numberLabel = find(readout, 'small');
	const valueNode = find(chart, '[data-reading]');
	const select = chart.querySelector('select');
	const compact = !select;
	const points = [...svg.querySelectorAll<SVGCircleElement>('.data-point')];
	const ring =
		svg.querySelector<SVGCircleElement>('[data-ring]') ??
		circle('fill-surface stroke-(--trend-color) stroke-[1.4]', 8);
	const dot =
		svg.querySelector<SVGCircleElement>('[data-dot]') ??
		circle('selected-point fill-(--trend-color)', 4);
	let items: ChemicalElement[] = elements;
	let closest = pointLookup(items);
	let trend = chart.dataset.property as TrendId;
	let layout: ReturnType<typeof chartLayout>;
	let selected = elements[Number(surface.getAttribute('aria-valuenow')) - 1];
	let shown = selected;

	function circle(classes: string, r: number) {
		const point = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
		attributes(point, { class: classes, r });
		return point;
	}

	function updateReading(item: ChemicalElement) {
		const value = item[trend];
		const reading = formatTrendValue(item, trend);
		const unit = trendById[trend].unit;
		readout.href = `/element/${item.number}/`;
		text(readout.firstElementChild!, item.symbol);
		text(name, item.name);
		text(numberLabel, 'Atomic number ' + item.number);
		text(valueNode, reading);
		if (select) select.value = String(item.number);
		attributes(surface, {
			'aria-valuenow': item.number,
			'aria-valuetext': `${item.name}, atomic number ${item.number}: ${reading} ${value === null ? '' : unit}`
		});
	}

	function position(item: ChemicalElement) {
		const cx = layout.x(item.number);
		const value = item[trend];
		attributes(guide, { x1: cx, x2: cx });
		if (value === null) {
			ring.remove();
			dot.remove();
		} else {
			const cy = layout.y(value);
			attributes(ring, { cx, cy });
			attributes(dot, { cx, cy });
			if (!ring.parentNode) guide.after(ring, dot);
		}
	}

	function show(item: ChemicalElement) {
		if (item === shown) return;
		shown = item;
		updateReading(item);
		position(item);
	}

	function draw(width: number, rescale = false) {
		layout = chartLayout(items, trend, compact, width);
		const {
			height,
			left,
			top,
			right,
			bottom,
			firstNumber,
			lastNumber,
			x,
			y,
			ticks,
			xTicks,
			tickLabel
		} = layout;
		attributes(svg, { viewBox: `0 0 ${layout.width} ${height}` });
		attributes(surface, {
			x: left,
			width: layout.width - left - right,
			'aria-valuemin': firstNumber,
			'aria-valuemax': lastNumber
		});
		attributes(guide, { y1: top, y2: height - bottom });
		ticks.forEach((tick, i) => {
			attributes(grid[i], { x1: left, x2: layout.width - right, y1: y(tick), y2: y(tick) });
			attributes(vertical[i], { x: left - 10, y: y(tick) + 4 });
			if (rescale) text(vertical[i], tickLabel(tick));
		});
		horizontal.forEach((node, i) => {
			const tick = xTicks[i];
			if (tick === undefined) {
				node.setAttribute('display', 'none');
				return;
			}
			node.removeAttribute('display');
			attributes(node, {
				x: x(tick),
				'text-anchor': tick === firstNumber ? 'start' : tick === lastNumber ? 'end' : 'middle'
			});
			text(node, tick);
		});
		attributes(path, { d: layout.path });
		let index = 0;
		for (const item of items) {
			const value = item[trend];
			if (value === null) continue;
			const point = (points[index] ??= circle(
				'data-point fill-(--trend-color)',
				compact ? 2 : 2.6
			));
			if (!point.parentNode) guide.before(point);
			attributes(point, { cx: x(item.number), cy: y(value) });
			index++;
		}
		for (; index < points.length; index++) points[index].remove();
		position(shown);
	}

	function update(property: TrendId, number: number | null, next = elements) {
		const changed = items !== next;
		const propertyChanged = trend !== property;
		if (changed) closest = pointLookup(next);
		items = next;
		trend = property;
		if (propertyChanged) {
			const definition = trendById[trend];
			chart.dataset.property = trend;
			chart.style.setProperty('--trend-color', definition.color);
			const title = definition.label + ' by atomic number';
			svg.setAttribute('aria-label', title);
			text(find(svg, 'title'), title);
			text(valueNode.nextElementSibling!, definition.unit || 'Pauling scale');
			if (select) {
				select.id = 'chart-element-' + trend;
				find<HTMLLabelElement>(chart, 'label').htmlFor = select.id;
			}
		}
		const replaceOptions = select && (changed || !select.options.length);
		if (replaceOptions)
			select.replaceChildren(
				...items.map(
					(item) => new Option(`${item.number}. ${item.name} (${item.symbol})`, String(item.number))
				)
			);
		selected = items.find((item) => item.number === number) ?? items[0];
		if (propertyChanged || shown !== selected) updateReading(selected);
		else if (replaceOptions) select.value = String(selected.number);
		shown = selected;
		if (!layout || propertyChanged || changed) draw(chart.clientWidth, propertyChanged || changed);
		else position(shown);
	}

	function commit(item: ChemicalElement) {
		selected = item;
		show(item);
		onSelect?.(item.number);
	}

	function nearest(event: MouseEvent) {
		const bounds = svg.getBoundingClientRect();
		const { width, firstNumber, lastNumber, left, right } = layout;
		const pointerX = ((event.clientX - bounds.left) / bounds.width) * width;
		const target =
			firstNumber + ((pointerX - left) / (width - left - right)) * (lastNumber - firstNumber);
		return closest(target);
	}
	surface.addEventListener('pointermove', (event) => {
		if (event.pointerType === 'mouse' || event.buttons === 1) show(nearest(event));
	});
	surface.addEventListener('pointerleave', () => show(selected));
	surface.addEventListener('pointercancel', () => show(selected));
	surface.addEventListener('click', (event) => commit(nearest(event)));
	surface.addEventListener('keydown', (event) => {
		const index = items.indexOf(shown);
		let next: number;
		switch (event.key) {
			case 'ArrowRight':
			case 'ArrowUp':
				next = Math.min(index + 1, items.length - 1);
				break;
			case 'ArrowLeft':
			case 'ArrowDown':
				next = Math.max(0, index - 1);
				break;
			case 'Home':
				next = 0;
				break;
			case 'End':
				next = items.length - 1;
				break;
			default:
				return;
		}
		event.preventDefault();
		commit(items[next]);
	});
	select?.addEventListener('change', () => commit(elements[Number(select.value) - 1]));
	const observer = new ResizeObserver(() => {
		const width = chart.clientWidth;
		if (width && layout && layout.width !== Math.max(290, width)) draw(width);
	});
	observer.observe(chart);
	signal.addEventListener('abort', () => observer.disconnect(), { once: true });
	return update;
}
