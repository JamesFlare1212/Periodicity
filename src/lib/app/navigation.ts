import { matchPage } from './paths.js';
import { invalidatePendingViewLinks, canApplyViewLink } from './view-link.js';

type Position = { left: number; top: number };
type Prepare = (url: URL, signal: AbortSignal) => Promise<() => void>;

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

function historyEntry() {
	const state: unknown = history.state;
	return state && typeof state === 'object' && 'entry' in state && typeof state.entry === 'number'
		? state.entry
		: 0;
}

export function startNavigation(prepare: Prepare) {
	let pending: AbortController | undefined;
	let entry = historyEntry();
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
		pending?.abort();
		pending = new AbortController();
		const { signal } = pending;
		invalidatePendingViewLinks();
		const anchor =
			current.pathname === url.pathname &&
			current.search === url.search &&
			(url.hash || (back && current.hash));
		positions.set(entry, { top: scrollY, left: scrollX });
		try {
			const page = anchor ? null : await prepare(url, signal);
			if (signal.aborted) return;
			if (back) entry = historyEntry();
			else if (url.href !== location.href) {
				history.pushState({ entry: entry + 1 }, '', url);
				entry++;
			}
			current = url;
			invalidatePendingViewLinks();
			const position = back ? positions.get(entry) : undefined;
			const restore = () => {
				if (signal.aborted) return;
				if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
				if (position) scrollTo(position);
				else if (!scrollToHash(url)) scrollTo(0, 0);
				if (page) announcePage();
			};
			page?.();
			restore();
		} catch {
			if (!signal.aborted) location.assign(url);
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
	return { navigate: (path: string) => void visit(new URL(path, location.href)), replaceView };
}
