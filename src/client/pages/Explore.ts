import { elements, getElement, type Element, type CategoryId } from '#lib/data/catalog.js';
import { exploreUrl, readExploreView, type ExploreDisplay } from '#lib/app/view-state.js';
import { isFocusAvailable, restoreFocus } from '#lib/components/shared/focus.js';
import { dockStyle } from '#lib/components/table/table-style.js';
import { find, text } from '../dom.js';
import { openDialog } from '../dialog.js';
import { connectTable, tileAt, tileElement } from '../table.js';
import { connectTiles, type TableView } from '../tiles.js';
import { connectSearch } from '../search.js';
import { connectTemperature } from '../temperature.js';
import { connectPreview, describeAdd } from '../preview.js';
import { createMassPanel } from '../quick-mass.js';
import type { PageContext } from '../page.js';

export default function connect({ root, url, write, navigate, signal }: PageContext) {
	const table = connectTable(root, signal, select);
	const { grid, dock } = table;
	const paint = connectTiles(root, table);
	const controls = connectTemperature(root, (temperature, commit) =>
		update({ temperature, display: 'phase' }, commit)
	);
	const preview = find(dock, '.preview');
	const show = connectPreview(preview, signal);
	const desktopAdd = find(root, '.quick-mass-add:not(.dock-add)');
	const configuration = find(preview, '.configuration-link');
	const mobileFamily = find<HTMLSelectElement>(root, '#mobile-family');
	const display = find<HTMLSelectElement>(root, '#display');
	let current: TableView;
	let hovered: Element | null = null;
	let focused: Element | null = null;
	let dialogOpen = false;
	let mass: ReturnType<typeof createMassPanel> | null = null;
	let massTrigger: HTMLElement | null = null;
	let fallback = elements[5];
	let shown = fallback;

	function matches(item: Element) {
		return !current.families.length || current.families.includes(item.category);
	}
	function refresh(force = false) {
		const item = current.element ?? hovered ?? focused ?? fallback;
		const visible = !!(current.element || focused || mass);
		const cls = dockStyle(false, visible, !!mass);
		if (dock.className !== cls) dock.className = cls;
		if (!force && shown === item) return;
		if (shown !== item) describeAdd(desktopAdd, item);
		shown = item;
		if (mass) describeAdd(find(mass.panel, '.dock-add'), item);
		else show(item, current);
	}
	function render(previous?: TableView) {
		const counts = paint(current, !previous);
		if (previous?.temperature !== current.temperature || previous.display !== current.display)
			controls(current.temperature, current.display === 'phase', counts, !previous);
		if (previous?.families !== current.families)
			fallback = matches(elements[5]) ? elements[5] : elements.find(matches)!;
		refresh(true);
	}
	function update(patch: Partial<TableView>, commit = true) {
		const next = { ...current, ...patch };
		if (
			next.element !== current.element ||
			next.temperature !== current.temperature ||
			next.families !== current.families ||
			next.display !== current.display
		) {
			const previous = current;
			current = next;
			render(previous);
		} else refresh();
		if (commit)
			void write(
				exploreUrl(location, {
					...current,
					element: current.element ? String(current.element.number) : null
				})
			);
	}
	function restore(url: URL) {
		const view = readExploreView(url.searchParams);
		current = { ...view, element: getElement(view.element ?? '') ?? null };
		render();
	}
	function select(item: Element) {
		if (current.element === item) {
			navigate(`/element/${item.number}/`);
			return;
		}
		hovered = null;
		update({ element: item });
		table.reveal(item.number);
	}
	function unlock(returnFocus = false) {
		const previous = current.element;
		hovered = null;
		update({ element: null });
		if (returnFocus && previous) {
			table.button(matches(previous) ? previous.number : fallback.number).focus();
			focused = null;
			refresh();
		}
	}
	function filter(category: CategoryId) {
		const families = current.families;
		update({
			families: families.includes(category)
				? families.filter((id) => id !== category)
				: [...families, category]
		});
	}
	function add(item: Element, trigger: HTMLElement) {
		massTrigger = trigger;
		if (!mass) {
			mass = createMassPanel(root, closeMass);
			find(mass.panel, '.dock-add').addEventListener('click', (event) =>
				add(shown, event.currentTarget as HTMLElement)
			);
			dock.replaceChildren(mass.panel);
			refresh(true);
		}
		mass.add(item);
	}
	function closeMass() {
		mass = null;
		text(find(root, '[data-mass-notice]'), '');
		dock.replaceChildren(preview);
		refresh(true);
		const mobile = find(preview, '.dock-add');
		const button = isFocusAvailable(mobile) ? mobile : desktopAdd;
		if (!isFocusAvailable(massTrigger) && !isFocusAvailable(button))
			table.button(fallback.number).focus();
		else restoreFocus(massTrigger, button);
		massTrigger = null;
	}

	connectSearch(root, (item) => {
		hovered = null;
		update({ element: item, families: matches(item) ? current.families : [] });
		table.button(item.number).focus();
		table.reveal(item.number);
	});
	grid.addEventListener('keydown', (event) => {
		const button = tileAt(event.target);
		if (button && event.shiftKey && event.key === 'Enter') {
			event.preventDefault();
			add(tileElement(button), button);
		}
	});
	grid.addEventListener('contextmenu', (event) => {
		const button = tileAt(event.target);
		if (!button) return;
		event.preventDefault();
		add(tileElement(button), button);
	});
	grid.addEventListener('pointerover', (event) => {
		if (event.pointerType !== 'mouse') return;
		const button = tileAt(event.target);
		if (button && button !== tileAt(event.relatedTarget)) {
			hovered = tileElement(button);
			refresh();
		}
	});
	grid.addEventListener('mouseout', (event) => {
		const button = tileAt(event.target);
		if (!button || tileAt(event.relatedTarget) || tileElement(button) !== hovered) return;
		hovered = null;
		refresh();
	});
	grid.addEventListener('focusin', (event) => {
		const button = tileAt(event.target);
		if (button?.matches(':focus-visible')) {
			focused = tileElement(button);
			refresh();
		}
	});
	window.addEventListener(
		'focusout',
		(event) => {
			const next = event.relatedTarget;
			if (
				focused &&
				!(
					next instanceof HTMLElement &&
					next.closest('[data-element], .preview-actions, .quick-mass-add')
				)
			) {
				focused = null;
				refresh();
			}
		},
		{ signal }
	);
	window.addEventListener(
		'keydown',
		(event) => {
			if (dialogOpen || event.defaultPrevented || event.key !== 'Escape') return;
			if (mass) {
				event.preventDefault();
				closeMass();
			} else if (current.element) {
				event.preventDefault();
				unlock();
			}
		},
		{ signal }
	);
	for (const addButton of root.querySelectorAll<HTMLElement>('.quick-mass-add'))
		addButton.addEventListener('click', () => add(shown, addButton));
	for (const button of root.querySelectorAll<HTMLElement>('[data-family]'))
		button.addEventListener('click', () => filter(button.dataset.family as CategoryId));
	mobileFamily.addEventListener('change', () => {
		if (mobileFamily.value) filter(mobileFamily.value as CategoryId);
		else update({ families: [] });
		mobileFamily.value = 'summary';
	});
	display.addEventListener('change', () => update({ display: display.value as ExploreDisplay }));
	find(root, '[data-reset]').addEventListener('click', () => update({ families: [] }));
	find(preview, '[data-unlock]').addEventListener('click', () => unlock(true));
	configuration.addEventListener('click', () => {
		if (dialogOpen) return;
		dialogOpen = true;
		hovered = null;
		update({ element: shown });
		openDialog(root, shown, configuration, signal, () => {
			dialogOpen = false;
		});
	});
	restore(url);
	return restore;
}
