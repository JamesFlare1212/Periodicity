import { readElementView, configurationUrl } from '#lib/app/view-state.js';
import { getElement, type TrendId } from '#lib/data/catalog.js';
import type { ConfigurationView } from '#lib/chemistry/electron-configuration.js';
import { atomRenderer } from '../atom.js';
import { connectConfiguration } from '../configuration.js';
import { connectChart } from '../chart.js';
import { find, text } from '../dom.js';
import type { PageContext } from '../page.js';

export default function connect({ root, url, signal, write, session }: PageContext) {
	const shell = find(root, '.page-shell');
	const figure = find(shell, '.atom-preview figure');
	const svg = find<SVGSVGElement>(figure, 'svg');
	const atom = atomRenderer(svg);
	const select = find<HTMLSelectElement>(root, '#detail-trend');
	const updateChart = connectChart(find(root, '.trend-chart'), signal);
	const trendsLink = find<HTMLAnchorElement>(root, 'a[href^="/trends/?"]');
	let element = getElement(Number(find(root, '#element-title').dataset.number))!;
	const setView = connectConfiguration(find(root, '.configuration-viewer'), element, (view) => {
		neighbors(view);
		void write(configurationUrl(location, view));
	});
	function trend() {
		const { number } = element;
		const property = select.value as TrendId;
		trendsLink.href = `/trends/?property=${property}&element=${number}`;
		updateChart(property, number);
	}
	select.addEventListener('change', trend);
	function neighbors(view: ConfigurationView) {
		for (const link of root.querySelectorAll<HTMLAnchorElement>('[data-neighbor]')) {
			link.href =
				`/element/${link.dataset.neighbor}/` + (view === 'full' ? '' : '?configuration=' + view);
		}
	}
	function render(update = false) {
		const { number, symbol } = element;
		if (update || svg.hasAttribute('data-render-shells')) atom(element);
		const chosen = session.comparison.includes(number);
		const full = session.comparison.length >= 4;
		const comparison = find<HTMLAnchorElement>(root, '.compare-action a');
		const canAdd = !chosen && !full;
		const numbers = canAdd ? [...session.comparison, number] : session.comparison;
		comparison.href = '/compare/?elements=' + numbers.join(',');
		text(find(comparison, 'span'), canAdd ? `Add ${symbol} to comparison` : 'View comparison');
		find(root, '[data-full]').hidden = chosen || !full;
		trend();
	}
	function restore(url: URL, detail?: HTMLElement) {
		if (detail) {
			const next = find(detail, '.page-shell');
			if (shell.style.cssText !== next.style.cssText) {
				shell.style.cssText = next.style.cssText;
				figure.style.cssText = next.style.cssText;
			}
			const parts = next.querySelectorAll('[data-detail-part]');
			const current = shell.querySelectorAll('[data-detail-part]');
			if (current.length !== parts.length) throw new Error('Invalid detail sections');
			current.forEach((node, i) => {
				if (!node.isEqualNode(parts[i])) node.replaceWith(parts[i]);
			});
			element = getElement(Number(find(root, '#element-title').dataset.number))!;
			find(figure, 'div').replaceWith(find(next, '.atom-preview figure div'));
			render(true);
		}
		const { configuration } = readElementView(url.searchParams);
		setView(configuration, detail ? element : undefined);
		neighbors(configuration);
	}
	render();
	restore(url);
	return restore;
}
