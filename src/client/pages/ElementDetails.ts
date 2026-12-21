import { readElementView, configurationUrl } from '#lib/app/view-state.js';
import { getElement, type TrendId } from '#lib/data/catalog.js';
import type { ConfigurationView } from '#lib/chemistry/electron-configuration.js';
import { atomRenderer } from '../atom.js';
import { connectConfiguration } from '../configuration.js';
import { connectChart } from '../chart.js';
import { find, text } from '../dom.js';
import type { PageContext } from '../page.js';

export default function connect({ root, url, signal, write, session }: PageContext) {
	const element = getElement(Number(find(root, '#element-title').dataset.number))!;
	const { number, symbol } = element;
	const atom = root.querySelector<SVGSVGElement>('svg[data-render-shells]');
	if (atom) atomRenderer(atom)(element);
	const chosen = session.comparison.includes(number);
	const full = session.comparison.length >= 4;
	const comparison = find<HTMLAnchorElement>(root, '.compare-action a');
	const canAdd = !chosen && !full;
	const numbers = canAdd ? [...session.comparison, number] : session.comparison;
	comparison.href = '/compare/?elements=' + numbers.join(',');
	text(find(comparison, 'span'), canAdd ? `Add ${symbol} to comparison` : 'View comparison');
	find(root, '[data-full]').hidden = chosen || !full;
	const select = find<HTMLSelectElement>(root, '#detail-trend');
	const updateChart = connectChart(find(root, '.trend-chart'), signal);
	function trend(property: TrendId) {
		session.detailTrend = property;
		select.value = property;
		find<HTMLAnchorElement>(root, 'a[href^="/trends/?"]').href =
			`/trends/?property=${property}&element=${number}`;
		updateChart(property, number);
	}
	select.addEventListener('change', () => trend(select.value as TrendId));
	trend(session.detailTrend);
	function neighbors(view: ConfigurationView) {
		for (const link of root.querySelectorAll<HTMLAnchorElement>('[data-neighbor]')) {
			link.href =
				`/element/${link.dataset.neighbor}/` + (view === 'full' ? '' : '?configuration=' + view);
		}
	}
	const setView = connectConfiguration(find(root, '.configuration-viewer'), element, (view) => {
		neighbors(view);
		void write(configurationUrl(location, view));
	});
	function restore(url: URL) {
		const { configuration } = readElementView(url.searchParams);
		setView(configuration);
		neighbors(configuration);
	}
	restore(url);
	return restore;
}
