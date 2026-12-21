import { describe, expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';
import { bootstrap as buildBootstrap } from '../../../scripts/app-template.js';
import { THEME_COLORS } from './theme.js';
import { INITIAL_VIEW_READY_EVENT, INITIAL_VIEW_TIMEOUT_MS } from './initial-view.js';

const bootstrap = await buildBootstrap(process.cwd());

function startup(path: string, getTheme = (): string | null => null, script = bootstrap) {
	const dataset: Record<string, string> = { theme: 'dark' };
	let themeColor = THEME_COLORS.dark;
	const window = new EventTarget();
	const timeouts = new Map<number, { callback: () => void; delay: number }>();
	let timerId = 0;
	runInNewContext(script, {
		location: new URL(path, 'https://periodicity.example'),
		URL,
		window,
		HTMLElement: class {},
		HTMLScriptElement: class {},
		setTimeout: (callback: () => void, delay: number) => {
			timeouts.set(++timerId, { callback, delay });
			return timerId;
		},
		clearTimeout: (id: number) => timeouts.delete(id),
		document: {
			documentElement: { dataset, removeAttribute: () => delete dataset.initialView },
			querySelector: () => ({
				setAttribute: (_name: string, value: string) => (themeColor = value)
			})
		},
		localStorage: { getItem: getTheme }
	});
	return { dataset, themeColor, window, timeouts };
}

function initialView(path: string, getTheme = (): string | null => null) {
	const { dataset, themeColor } = startup(path, getTheme);
	return { dataset, themeColor };
}

describe('prerendered query views', () => {
	test.each([
		'/?element=118',
		'/index.html?element=26',
		'/calculator/index.html?formula=NaCl',
		'/element/79/index.html?configuration=shell',
		'/?display=electronAffinity',
		'/?temperature=6000',
		'/?family=actinide',
		'/trends/?property=density',
		'/trends?view=table',
		'/trends/?period=7',
		'/trends/?element=79',
		'/compare/?elements=118,103,88,1',
		'/compare/?elements=',
		'/calculator/?formula=CuSO4%C2%B75H2O',
		'/calculator/?formula=',
		'/element/118/?configuration=shell#electronic-heading',
		'/element/1?configuration=short'
	])('waits for the requested view before showing %s', (path) => {
		expect(initialView(path).dataset.initialView).toBe('pending');
	});

	test.each([
		'/',
		'/trends/',
		'/compare/',
		'/calculator/',
		'/element/118/',
		'/element/118/#electronic-heading',
		'/?display=families&temperature=298&family=',
		'/trends/?property=ionizationEnergy&view=chart&period=all',
		'/compare/?elements=6,14',
		'/calculator/?formula=H2O',
		'/element/118/?configuration=full',
		'/?utm_source=example',
		'/trends/?formula=H2O',
		'/calculator/?elements=6,14',
		'/does-not-exist/?configuration=shell',
		'/?display=invalid&temperature=NaN&family=invalid&element=0',
		'/trends/?property=atomicMass&view=invalid&period=8',
		'/element/1/?configuration=invalid',
		'/compare/?elements=06,14,6,invalid,999',
		'/?display=families&display=phase',
		'/trends/?view=chart&view=table'
	])('keeps ordinary prerendered content visible at %s', (path) => {
		expect(initialView(path).dataset.initialView).toBeUndefined();
	});

	test('unavailable storage does not prevent a query view from initializing', () => {
		const { dataset, themeColor } = initialView('/compare/?elements=118', () => {
			throw new Error('Storage unavailable');
		});
		expect(dataset).toEqual({ theme: 'dark', initialView: 'pending' });
		expect(themeColor).toBe(THEME_COLORS.dark);
	});

	test('restores the appearance before the query view is displayed', () => {
		expect(initialView('/calculator/?formula=NaCl', () => 'light')).toEqual({
			dataset: { theme: 'light', initialView: 'pending' },
			themeColor: THEME_COLORS.light
		});
	});

	test('a stalled view fails closed, and readiness clears the timer and error handlers', () => {
		const boot = startup('/?element=8');
		const timeout = [...boot.timeouts.values()][0];
		expect(timeout.delay).toBe(INITIAL_VIEW_TIMEOUT_MS);
		timeout.callback();
		expect(boot.dataset.initialView).toBe('failed');
		boot.window.dispatchEvent(new Event(INITIAL_VIEW_READY_EVENT));
		expect(boot.dataset.initialView).toBeUndefined();
		expect(boot.timeouts.size).toBe(0);
		boot.window.dispatchEvent(new Event('error'));
		boot.window.dispatchEvent(new Event('unhandledrejection'));
		timeout.callback();
		expect(boot.dataset.initialView).toBeUndefined();
	});

	test('module errors fail promptly without waiting for the timeout', () => {
		const boot = startup('/?element=8');
		boot.window.dispatchEvent(new Event('error'));
		expect(boot.dataset.initialView).toBe('failed');
	});

	test('ordinary prerendered views do not install a startup timeout', () => {
		expect(startup('/').timeouts.size).toBe(0);
	});

	test('startup code remains inline and excludes element records and chemistry', () => {
		expect(bootstrap!.length).toBeLessThan(12000);
		expect(bootstrap).not.toMatch(/\bimport\s*\(/);
		expect(bootstrap).not.toContain('electronConfiguration');
		expect(bootstrap).not.toContain('discoveredBy');
		expect(bootstrap).not.toContain('Oganesson');
	});
});

describe('production page startup', () => {
	test.each([
		['Explore', '/?element=6&temperature=302.8', '/?element=0&display=invalid'],
		['Trends', '/trends/?view=table&property=density', '/trends/?view=chart&view=table'],
		['Compare', '/compare/?elements=8,1,14', '/compare/?elements=06,14,6'],
		['Calculator', '/calculator/?formula=H2O2', '/calculator/?formula=H2O'],
		['ElementDetails', '/element/26/?configuration=short', '/element/118/?configuration=full'],
		['NotFound', '/404.html?formula=H2O2', '/404.html']
	] as const)(
		'%s uses the same query semantics as the generic bootstrap',
		async (page, changed, original) => {
			const script = await buildBootstrap(process.cwd(), page);
			for (const path of [changed, original]) {
				const reference = startup(path);
				const target = startup(path, undefined, script);
				expect(target.dataset).toEqual(reference.dataset);
				expect(target.timeouts.size).toBe(reference.timeouts.size);
			}
		}
	);
});
