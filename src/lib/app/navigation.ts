import { createContext } from 'react';
import { matchPage } from './paths.js';
import { loadPage, type Page } from './routes.js';
import { invalidatePendingViewLinks, canApplyViewLink } from './view-link.js';

type Position = { left: number; top: number };
type Show = (page: Page, onReady: () => void) => void;

export const Navigation = createContext({
	navigate: (path: string) => location.assign(path),
	replaceView: async (url: URL) => location.replace(url)
});

function destination(target: EventTarget | null) {
	const link = target instanceof Element ? target.closest('a[href]') : null;
	if (
		!(link instanceof HTMLAnchorElement) ||
		(link.target && link.target !== '_self') ||
		link.hasAttribute('download') ||
		link.relList.contains('external')
	)
		return;
	const url = new URL(link.href);
	if (url.origin === location.origin && matchPage(url.pathname)) return url;
}

export function scrollToHash(url: URL) {
	const target = url.hash && document.getElementById(url.hash.slice(1));
	if (!target) return false;
	target.focus({ preventScroll: true });
	target.scrollIntoView();
	return true;
}

function announcePage() {
	const announcement = document.getElementById('page-announcement');
	if (announcement && announcement.textContent !== document.title)
		announcement.textContent = document.title;
}

export function startNavigation(show: Show) {
	let sequence = 0;
	let entry: number = history.state?.entry ?? 0;
	let current = new URL(location.href);
	const positions = new Map<number, Position>();
	history.scrollRestoration = 'manual';

	async function replaceView(url: URL) {
		await Promise.resolve();
		if (!canApplyViewLink(url, new URL(location.href))) return;
		history.replaceState(history.state, '', url);
		current = new URL(location.href);
		announcePage();
	}

	async function visit(url: URL, back = false) {
		const request = ++sequence;
		invalidatePendingViewLinks();
		const anchor =
			current.pathname === url.pathname &&
			current.search === url.search &&
			(url.hash || (back && current.hash));
		positions.set(entry, { top: scrollY, left: scrollX });
		try {
			const page = anchor ? null : await loadPage(url);
			if (request !== sequence) return;
			if (back) entry = history.state?.entry ?? 0;
			else if (url.href !== location.href) {
				history.pushState({ entry: entry + 1 }, '', url);
				entry++;
			}
			current = url;
			invalidatePendingViewLinks();
			const position = back ? positions.get(entry) : undefined;
			const restore = () => {
				if (request !== sequence) return;
				if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
				if (position) scrollTo(position);
				else if (!scrollToHash(url)) scrollTo(0, 0);
				if (page) announcePage();
			};
			if (page) show(page, restore);
			else restore();
		} catch {
			if (request === sequence) location.assign(url);
		}
	}

	document.addEventListener('click', (event) => {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return;
		const url = destination(event.target);
		if (!url) return;
		event.preventDefault();
		void visit(url);
	});
	window.addEventListener('popstate', () => void visit(new URL(location.href), true));
	const preload = (event: Event) => {
		const url = destination(event.target);
		if (url && url.pathname !== current.pathname) void loadPage(url).catch(() => undefined);
	};
	document.addEventListener('mouseover', preload);
	document.addEventListener('focusin', preload);
	return { navigate: (path: string) => void visit(new URL(path, location.href)), replaceView };
}
