import { directoryPath } from '#lib/app/paths.js';
import { useLayoutEffect, useState } from 'react';
import { Comparison } from '#lib/app/comparison.js';
import type { Page } from '#lib/app/routes.js';
import Layout from './Layout.js';

export default function App({ page, onReady }: { page: Page; onReady?: () => void }) {
	const [numbers, remember] = useState<number[]>([]);
	useLayoutEffect(() => {
		document.title = page.title;
		document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
		onReady?.();
	}, [page, onReady]);
	return (
		<Comparison value={{ numbers, remember }}>
			<Layout pathname={directoryPath(page.url.pathname)}>{page.content}</Layout>
		</Comparison>
	);
}
