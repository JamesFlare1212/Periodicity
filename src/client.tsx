import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { loadPage, type Page } from '#lib/app/routes.js';
import { Navigation, startNavigation, scrollToHash } from '#lib/app/navigation.js';
import { markAppReady } from '#lib/app/initial-view.js';
import { needsInitialView } from '#lib/app/view-state.js';
import App from './App.js';

async function start() {
	const target = document.getElementById('app')!;
	const url = new URL(location.href);
	const initial = await loadPage(url);
	let root: Root;
	const navigation = startNavigation((page, onReady) => root.render(render(page, onReady)));
	function render(page: Page, onReady: () => void) {
		return (
			<Navigation value={navigation}>
				<App page={page} onReady={onReady} />
			</Navigation>
		);
	}
	const app = render(initial, () => {
		markAppReady();
		scrollToHash(url);
	});
	if (target.hasChildNodes() && !needsInitialView(url)) root = hydrateRoot(target, app);
	else {
		root = createRoot(target);
		root.render(app);
	}
}

if (document.readyState === 'loading')
	document.addEventListener('DOMContentLoaded', start, { once: true });
else void start();
