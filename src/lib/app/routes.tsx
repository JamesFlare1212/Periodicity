import { matchPage } from './paths.js';
import type { ReactElement } from 'react';
import NotFound from '../../pages/NotFound.js';

export interface Page {
	url: URL;
	title: string;
	description: string;
	content: ReactElement;
}

export async function loadPage(url: URL): Promise<Page> {
	const route = matchPage(url.pathname);
	switch (route?.name) {
		case 'Explore': {
			const { default: Explore } = await import('../../pages/Explore.js');
			return {
				url,
				title: 'Periodicity — An atlas of the elements',
				description:
					'Explore all 118 chemical elements. Discover periodic trends, compare properties, and calculate molecular mass with Periodicity.',
				content: <Explore url={url} />
			};
		}
		case 'Trends': {
			const { default: Trends } = await import('../../pages/Trends.js');
			return {
				url,
				title: 'Periodic trends · Periodicity',
				description:
					'Explore six periodic trends across all 118 elements. Compare ionization energy, electronegativity, atomic radius, electron affinity, density, and melting point with interactive charts and exact data.',
				content: <Trends url={url} />
			};
		}
		case 'Compare': {
			const { default: Compare } = await import('../../pages/Compare.js');
			return {
				url,
				title: 'Compare elements | Periodicity',
				description:
					'Compare up to four chemical elements side by side, from atomic structure to melting points and density.',
				content: <Compare url={url} />
			};
		}
		case 'Calculator': {
			const { default: Calculator } = await import('../../pages/Calculator.js');
			return {
				url,
				title: 'Molar mass calculator | Periodicity',
				description:
					'Calculate the molar mass and elemental composition of a chemical formula. Supports nested parentheses, brackets, and hydrates.',
				content: <Calculator url={url} />
			};
		}
		case 'ElementDetails': {
			const { number } = route;
			const [{ default: ElementDetails }, { getElement }] = await Promise.all([
				import('../../pages/ElementDetails.js'),
				import('#lib/data/elements.js')
			]);
			const element = getElement(number)!;
			return {
				url,
				title: `${element.name} (${element.symbol}) · Periodicity`,
				description: `Explore ${element.name}: atomic number ${number}, electron configuration, physical properties, and periodic trends.`,
				content: <ElementDetails url={url} element={element} />
			};
		}
	}
	return {
		url,
		title: '404 | Periodicity',
		description: 'This element of the site is missing.',
		content: <NotFound />
	};
}
