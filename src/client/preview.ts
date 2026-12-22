import { categoryById, elements, type Element } from '#lib/data/catalog.js';
import previewUrl from '#lib/data/generated/previews.generated.json?url';
import { atomRenderer } from './atom.js';
import { getElementDisplay, phaseReading } from '#lib/components/table/element-display.js';
import { find, text } from './dom.js';
import { notation } from './notation.js';
import type { TableView } from './tiles.js';

const desktop = matchMedia('(min-width: 1001px)');
let previews: string[] | undefined;

function connectDescription(description: HTMLElement, signal: AbortSignal) {
	const initial = description.textContent;
	let item = elements[5];
	let loading = false;
	let failed = false;
	function render() {
		if (!desktop.matches) return;
		if (previews) text(description, previews[item.number - 1]);
		else if (item === elements[5]) text(description, initial);
		else if (failed) {
			const retry = document.createElement('button');
			retry.type = 'button';
			retry.className = 'text-accent underline';
			retry.textContent = 'Retry description';
			retry.addEventListener('click', () => void load());
			description.replaceChildren('Description unavailable. ', retry);
		} else text(description, 'Loading description…');
	}
	async function load() {
		if (!desktop.matches) return;
		if (loading || previews) return render();
		loading = true;
		failed = false;
		render();
		try {
			const response = await fetch(previewUrl, { signal, mode: 'same-origin' });
			if (!response.ok) throw new Error('Description request failed');
			const data: unknown = await response.json();
			if (
				!Array.isArray(data) ||
				data.length !== elements.length ||
				!data.every((value) => typeof value === 'string')
			)
				throw new Error('Invalid element descriptions');
			previews = data;
		} catch {
			failed = true;
		} finally {
			loading = false;
			if (!signal.aborted) render();
		}
	}
	desktop.addEventListener('change', () => void load(), { signal });
	void load();
	return (next: Element) => {
		item = next;
		render();
	};
}

function connectAtom(figure: HTMLElement, signal: AbortSignal) {
	const wide = matchMedia('(min-width: 1401px)');
	const paint = atomRenderer(find<SVGSVGElement>(figure, 'svg'));
	let drawn = elements[5];
	let current = drawn;

	function draw() {
		if (!wide.matches || current === drawn) return;
		paint(current);
		drawn = current;
	}

	wide.addEventListener('change', draw, { signal });
	return (item: Element, color: string, background: string) => {
		figure.style.setProperty('--element-color', color);
		figure.style.setProperty('--element-bg', background);
		current = item;
		draw();
	};
}

export function describeAdd(button: HTMLElement, item: Element) {
	button.ariaLabel = `Add ${item.symbol} to mass, ${item.name}`;
	text(find(button, 'span'), `Add ${item.symbol} to mass`);
}

export function connectPreview(preview: HTMLElement, signal: AbortSignal) {
	const card = find(preview, '[data-unknown]');
	const active = find(preview, '.active-property');
	const state = find(preview, '[data-state]');
	const unlock = find(preview, '[data-unlock]');
	const details = find<HTMLAnchorElement>(preview, '.details-link');
	const atom = connectAtom(find(preview, 'figure'), signal);
	let shown = elements[5];
	const describe = connectDescription(find(preview, 'p'), signal);
	const name = find(preview, 'h2');
	const family = find(preview, '[data-family-name]');
	const configuration = find(preview, '[data-configuration]');
	const linkText = find(details, 'span');
	const add = find(preview, '.dock-add');
	let color = '',
		background = '';
	const outside = find(preview, '[data-outside]');
	const metric = find(active, 'b');
	return (item: Element, { display, temperature, element, families }: TableView) => {
		const category = categoryById[item.category];
		const presentation = getElementDisplay(item, display, temperature);
		if (item !== shown) {
			text(card.children[0], item.number);
			text(card.children[1], item.symbol);
			text(card.children[2], item.atomicMass + ' u');
			unlock.ariaLabel = `Unlock ${item.name} preview`;
			text(name, item.name);
			text(family, category.label);
			describe(item);
			configuration.replaceChildren(notation(item.electronConfiguration));
			details.href = `/element/${item.number}/`;
			text(linkText, 'Explore ' + item.name.toLowerCase());
			if (item.category !== shown.category)
				preview.style.setProperty('--family-color', category.color);
			describeAdd(add, item);
		}
		if (
			item !== shown ||
			presentation.color !== color ||
			background !== presentation.background ||
			card.dataset.unknown !== String(presentation.unknown)
		) {
			color = presentation.color;
			background = presentation.background;
			preview.style.setProperty('--element-color', color);
			preview.style.setProperty('--element-background', background);
			card.dataset.unknown = String(presentation.unknown);
			atom(item, color, background);
		}
		if (unlock.hidden === !!element) unlock.hidden = !element;
		const inside = !element || !families.length || families.includes(element.category);
		if (outside.hidden !== inside) outside.hidden = inside;
		if (active.hidden !== (display === 'families')) active.hidden = display === 'families';
		if (!active.hidden) {
			if (metric.dataset.phase !== String(display === 'phase'))
				metric.dataset.phase = String(display === 'phase');
			text(find(active, '[data-value]'), presentation.value);
			text(find(active, '[data-unit]'), presentation.unit);
			text(find(active, '[data-label]'), presentation.label);
		}
		if (state.hidden !== (display === 'phase')) state.hidden = display === 'phase';
		if (!state.hidden) {
			const phase = phaseReading(item, temperature);
			text(find(state, 'b'), phase.value);
			text(find(state, '[data-estimate]'), phase.label);
		}
		shown = item;
	};
}
