import {
	decodeDetail,
	detailBatchSize,
	detailBatchStart,
	type DetailSeed
} from '#lib/app/detail-fragment.js';
import { directoryPath, matchPage, fragmentPath } from '#lib/app/paths.js';
import { startNavigation, scrollToHash } from '#lib/app/navigation.js';
import { createViewLinkWriter } from '#lib/app/view-link.js';
import { markAppReady } from '#lib/app/initial-view.js';
import { saveTheme, type Theme } from '#lib/app/theme.js';
import { controller, type Connect, type PageContext, type Restore } from './client/page.js';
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
let version: string | undefined;
let details: DetailSeed | undefined;
const batches = new Map<number, Promise<void>>();
let prepared: { path: string; page: ReturnType<typeof fetchPage> } | undefined;

function prepareNeighbor(next: number) {
	if (!version || next < 1 || next > 118) return;
	const path = `/element/${next}/`;
	const page = fetchPage(path);
	prepared = { path, page };
	page.catch(() => {
		if (prepared?.page === page) prepared = undefined;
	});
}

async function readFragment(path: string, signal?: AbortSignal) {
	const response = await fetch(path, { mode: 'same-origin', signal });
	if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json'))
		throw new Error('Page unavailable');
	const data = await response.json();
	signal?.throwIfAborted();
	return data;
}

async function loadDetail(version: string, number: number, signal?: AbortSignal) {
	const inline = document.getElementById('detail-data');
	if (!details && inline) details = JSON.parse(inline.textContent!);
	const seed: DetailSeed =
		details ?? (await readFragment(fragmentPath(version, `/element/${number}/`), signal));
	signal?.throwIfAborted();
	const { frame, rows } = seed;
	if (!rows[number] && details) {
		const start = detailBatchStart(number);
		let request = batches.get(start);
		if (!request) {
			request = readFragment(fragmentPath(version, `/element/${start}/`, true))
				.then((batch) => {
					for (let i = start; i < start + detailBatchSize; i++)
						if (batch[i] && !rows[i]) rows[i] = batch[i];
				})
				.finally(() => batches.delete(start));
			batches.set(start, request);
		}
		await request;
		signal?.throwIfAborted();
	}
	const page = decodeDetail(frame, rows[number]);
	details = seed;
	return page;
}

async function fetchPage(path: string, signal?: AbortSignal) {
	const number = matchPage(path)?.number;
	if (version && (number || path !== initialPath)) {
		const {
			title,
			description,
			body: html
		} = number
			? await loadDetail(version, number, signal)
			: await readFragment(fragmentPath(version, path), signal);
		if (typeof html !== 'string' || typeof title !== 'string' || typeof description !== 'string')
			throw new Error('Invalid page fragment');
		const body = new DOMParser().parseFromString(html, 'text/html').body;
		if (
			number &&
			body.querySelector<HTMLElement>('#element-title')?.dataset.number !== String(number)
		)
			throw new Error('Unexpected detail page');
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
	version = document.getElementById('app')?.dataset.views;
	setupTheme();
	const root = find(document, '#main');
	const session: PageContext['session'] = {
		comparison: []
	};
	let current = initialPath;
	let active: AbortController | undefined;
	let restore: Restore;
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
		restore = (next, detail) => {
			write.invalidate();
			sync?.(next, detail);
		};
	}
	async function prepare(url: URL, signal: AbortSignal) {
		const path = directoryPath(url.pathname);
		const route = matchPage(path);
		if (path === current) return () => restore(url);
		const previous = matchPage(current)?.number;
		const number = route?.number;
		const reuse = previous !== undefined && number !== undefined;
		const [module, page] = await Promise.all([
			reuse ? null : controller(route?.name),
			prepared?.path === path ? prepared.page : fetchPage(path, signal)
		]);
		return () => {
			prepared = undefined;
			current = path;
			document.title = page.title;
			find<HTMLMetaElement>(document, 'meta[name=description]').content = page.description;
			if (reuse) {
				restore(url, page.body);
				const step = number - previous;
				if (Math.abs(step) === 1) prepareNeighbor(number + step);
				return;
			}
			active?.abort();
			root.replaceChildren(...page.body.childNodes);
			updateHeader(path);
			mount(url, module!.default);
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
