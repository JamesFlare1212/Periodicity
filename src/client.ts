import { decodeDetail } from '#lib/app/detail-fragment.js';
import { directoryPath, matchPage, fragmentPath } from '#lib/app/paths.js';
import { startNavigation, scrollToHash } from '#lib/app/navigation.js';
import { createViewLinkWriter } from '#lib/app/view-link.js';
import { markAppReady } from '#lib/app/initial-view.js';
import { saveTheme, type Theme } from '#lib/app/theme.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import { controller, type Connect, type PageContext } from './client/page.js';
import { find, text } from './client/dom.js';

function setupTheme() {
	const toggle = find<HTMLButtonElement>(document, '.theme-toggle');
	function label() {
		const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
		toggle.ariaLabel = `Switch to ${next} appearance`;
		return next;
	}
	let next = label();
	toggle.addEventListener('click', () => {
		saveTheme(next);
		next = label();
	});
}

function updateHeader(path: string) {
	for (const link of document.querySelectorAll<HTMLAnchorElement>('header a[data-active]')) {
		const home = link.pathname === '/';
		const current = link.pathname === path;
		link.dataset.active = String(current || (home && path.startsWith('/element/')));
		link.ariaCurrent = current && link.closest('nav') ? 'page' : null;
	}
}

const entry = new URL(location.href);
const initialPath = directoryPath(location.pathname);
let details: { version: string; path: string; frame: readonly string[] } | undefined;

async function fetchPage(path: string, signal: AbortSignal) {
	const version = document.getElementById('app')?.dataset.views;
	if (version && path !== initialPath) {
		const detail = path.startsWith('/element/');
		const parts =
			detail && details?.version === version && path !== details.path ? details.frame : undefined;
		const response = await fetch(fragmentPath(version, path, !!parts), {
			mode: 'same-origin',
			signal
		});
		if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json'))
			throw new Error('Page unavailable');
		const data = await response.json();
		signal.throwIfAborted();
		const { title, description } = data;
		const decoded = detail ? decodeDetail(parts ? data.slots : data.body, parts) : undefined;
		const html = decoded?.body ?? data.body;
		if (typeof html !== 'string' || typeof title !== 'string' || typeof description !== 'string')
			throw new Error('Invalid page fragment');
		const body = new DOMParser().parseFromString(html, 'text/html').body;
		if (decoded) {
			const id = body.querySelector('#element-title')?.getAttribute('data-number');
			if (path !== `/element/${id}/`) throw new Error('Unexpected detail page');
			if (!parts) details = { version, path, frame: decoded.frame };
		}
		return { title, description, body };
	}
	const response = await fetch(initialPath === path ? entry : path, {
		mode: 'same-origin',
		signal
	});
	if (!response.ok) throw new Error('Page unavailable');
	const page = new DOMParser().parseFromString(await response.text(), 'text/html');
	if (version !== page.getElementById('app')?.dataset.views)
		throw new Error('Page version changed');
	return {
		title: page.title,
		description: find<HTMLMetaElement>(page, 'meta[name=description]').content,
		body: find(page, '#main')
	};
}

async function start() {
	setupTheme();
	const root = find(document, '#main');
	const session: PageContext['session'] = {
		comparison: [],
		detailTrend: VIEW_DEFAULTS.trends.property
	};
	let current = initialPath;
	let active: AbortController | undefined;
	let restore: (url: URL) => void;
	const initial = await controller(matchPage(current)?.name);
	const navigation = startNavigation(prepare);
	function mount(url: URL, connect: Connect) {
		const name = matchPage(url.pathname)?.name;
		active = new AbortController();
		const { signal } = active;
		const notice = root.querySelector<HTMLElement>('[data-link-notice]');
		const write = createViewLinkWriter(
			navigation.replaceView,
			(message) => {
				if (!notice) return;
				text(notice, message);
				notice.hidden = !message && name !== 'Compare';
			},
			{
				failureMessage:
					name === 'Compare' ? 'The comparison could not be updated. Try again.' : undefined
			}
		);
		signal.addEventListener('abort', () => write.dispose(), { once: true });
		const sync = connect({ root, url, signal, write, navigate: navigation.navigate, session });
		restore = (next: URL) => {
			write.invalidate();
			sync?.(next);
		};
	}
	async function prepare(url: URL, signal: AbortSignal) {
		const path = directoryPath(url.pathname);
		const name = matchPage(path)?.name;
		if (path === current) return () => restore(url);
		const [{ default: connect }, page] = await Promise.all([
			controller(name),
			fetchPage(path, signal)
		]);
		return () => {
			active?.abort();
			current = path;
			document.title = page.title;
			find<HTMLMetaElement>(document, 'meta[name=description]').content = page.description;
			root.replaceChildren(...page.body.childNodes);
			updateHeader(path);
			if (name !== 'ElementDetails') session.detailTrend = VIEW_DEFAULTS.trends.property;
			mount(url, connect);
		};
	}
	const url = new URL(location.href);
	mount(url, initial.default);
	markAppReady();
	scrollToHash(url);
}

if (document.readyState === 'loading')
	document.addEventListener('DOMContentLoaded', start, { once: true });
else void start();
