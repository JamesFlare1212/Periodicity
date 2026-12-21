import type { ViewLinkWriter } from '#lib/app/view-link.js';
import type { TrendId } from '#lib/data/metadata.js';

export interface PageContext {
	root: HTMLElement;
	url: URL;
	signal: AbortSignal;
	write: ViewLinkWriter;
	navigate: (path: string) => void;
	session: { comparison: number[]; detailTrend: TrendId };
}

export type Connect = (context: PageContext) => void | ((url: URL) => void);

export function controller(name: string | undefined): Promise<{ default: Connect }> {
	switch (name) {
		case 'Explore':
			return import('./pages/Explore.js');
		case 'Trends':
			return import('./pages/Trends.js');
		case 'ElementDetails':
			return import('./pages/ElementDetails.js');
		case 'Compare':
			return import('./pages/Compare.js');
		case 'Calculator':
			return import('./pages/Calculator.js');
		default:
			return Promise.resolve({ default: () => {} });
	}
}
