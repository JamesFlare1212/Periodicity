import { expect, test, type Page } from '@playwright/test';
import { getElement, getPhaseAtTemperature, elements } from '#lib/data/catalog.js';
import previews from '#lib/data/generated/previews.generated.json' with { type: 'json' };

const descriptionAsset = /\/previews\.generated-[^/]+\.json$/;

async function open(page: Page, path: string) {
	await page.goto(path);
	await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
}

test('touch layouts skip desktop descriptions and a late resize uses the latest selection', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	let release!: () => void;
	const wait = new Promise<void>((resolve) => {
		release = resolve;
	});
	let requests = 0;
	await page.route(descriptionAsset, async (route) => {
		requests++;
		await wait;
		await route.continue();
	});
	try {
		await open(page, '/?element=6');
		expect(requests).toBe(0);
		await page.setViewportSize({ width: 1440, height: 900 });
		await expect.poll(() => requests).toBe(1);
		await page.locator('[data-element="26"]').click();
		await expect(page.locator('.preview-name h2')).toHaveText('Iron');
	} finally {
		release();
	}
	await expect(page.locator('.preview p')).toHaveText(previews[25]);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(page.locator('.preview p')).toHaveText(previews[25]);
	expect(requests).toBe(1);
});

test('a missing description file leaves the table interactive and can be retried', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.route(descriptionAsset, (route) => route.fulfill({ status: 503, body: '' }), {
		times: 1
	});
	await open(page, '/?element=26');
	await expect(page.locator('.preview-name h2')).toHaveText('Iron');
	await expect(page.getByRole('button', { name: 'Retry description' })).toBeVisible();
	await page.locator('[data-element="8"]').click();
	await page.getByRole('button', { name: 'Retry description' }).click();
	await expect(page.locator('.preview p')).toHaveText(previews[7]);
	await expect(page.locator('.preview-name h2')).toHaveText('Oxygen');
});

test('changing temperature only mutates the tiles that cross phase boundaries', async ({
	page
}) => {
	await open(page, '/?display=phase&temperature=302');
	const changes = await page.evaluate(() => {
		const grid = document.querySelector('.periodic-grid')!;
		const buttons = Array.from(grid.querySelectorAll('button[data-element]'));
		const observer = new MutationObserver(() => {});
		observer.observe(grid, {
			subtree: true,
			attributes: true,
			childList: true,
			characterData: true
		});
		const range = document.querySelector<HTMLInputElement>('#temperature-range')!;
		range.value = '303';
		range.dispatchEvent(new Event('input', { bubbles: true }));
		const changed = observer.takeRecords().map(({ target }) => {
			const element = target instanceof Element ? target : target.parentElement;
			return Number(element?.closest('button')?.dataset.element);
		});
		observer.disconnect();
		return {
			ids: Array.from(new Set(changed)),
			retained: buttons.every((button) => button.isConnected)
		};
	});
	const changed = elements.filter(
		(item) => getPhaseAtTemperature(item, 302) !== getPhaseAtTemperature(item, 303)
	);
	expect(changes.retained).toBe(true);
	expect(changes.ids).toEqual(changed.map((item) => item.number));
	await expect(page.locator('[data-element="31"] .tile-value')).toHaveText('liquid');
});

test('pointer previews move the chart marker without rewriting the curve, points or options', async ({
	page
}) => {
	await open(page, '/trends/');
	const result = await page.evaluate(() => {
		const chart = document.querySelector('.trend-chart')!;
		const surface = chart.querySelector('.chart-interaction')!;
		const rect = surface.getBoundingClientRect();
		const observer = new MutationObserver(() => {});
		for (const target of chart.querySelectorAll('.data-point, .trend-path, option'))
			observer.observe(target, {
				subtree: true,
				childList: true,
				characterData: true,
				attributes: true
			});
		for (const position of [0.2, 0.5, 0.8])
			surface.dispatchEvent(
				new PointerEvent('pointermove', {
					bubbles: true,
					pointerType: 'mouse',
					clientX: rect.left + position * rect.width,
					clientY: rect.top + 5
				})
			);
		const changes = observer.takeRecords().length;
		observer.disconnect();
		return { changes, number: Number(surface.getAttribute('aria-valuenow')) };
	});
	expect(result.changes).toBe(0);
	expect(result.number).toBeGreaterThan(90);
	await expect(page.locator('.readout-element strong')).toHaveText(getElement(result.number)!.name);
	await expect(page).toHaveURL('/trends/');
});

test('cross-page visits use compact views, preserve a single session and reconstruct all controls', async ({
	page
}) => {
	const documents: string[] = [];
	const scripts: string[] = [];
	const fragments: string[] = [];
	page.on('request', (request) => {
		const path = new URL(request.url()).pathname;
		if (request.resourceType() === 'document') documents.push(path);
		if (path.endsWith('.js') || descriptionAsset.test(path)) scripts.push(path);
		if (path.endsWith('/view.json')) fragments.push(path);
	});
	await open(page, '/calculator/');
	expect(scripts.join(' ')).not.toMatch(/\/(?:catalog|previews\.generated)-/);
	await page.locator('nav a[href="/"]').click();
	await expect(page.locator('button[data-element]')).toHaveCount(118);
	const tile = page.locator('[data-element="26"]');
	await expect(tile).toHaveAccessibleName(/Iron, Fe/);
	await tile.click();
	await tile.click();
	await expect(page.locator('#element-title')).toHaveText('Iron');
	await expect(page.locator('.trend-chart .data-point')).toHaveCount(102);
	await expect(page.locator('figure svg circle')).toHaveCount(31);
	await expect(page.locator('[data-notation]')).toContainText('3d');
	await expect(page.locator('[data-notation] sup')).toHaveCount(7);
	await page.locator('nav a[href="/trends/"]').click();
	await expect(page.locator('.trend-chart option')).toHaveCount(118);
	await expect(page.locator('.trend-path')).toHaveAttribute('d', /^M/);
	await page.locator('nav a[href="/compare/"]').click();
	await expect(page.locator('.periodic-picker button[data-element]')).toHaveCount(118);
	await expect(page.locator('[data-element="6"]')).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.periodic-picker [data-mark]')).toHaveCount(2);
	await page.locator('[data-element="26"]').click();
	await expect(page.locator('.property-comparison thead')).toContainText('Iron');
	expect(documents).toEqual(['/calculator/']);
	expect(fragments.length).toBe(4);
	expect(new Set(scripts).size).toBe(scripts.length);
});

test('a newer route cancels an outstanding view download without replacing its content', async ({
	page
}) => {
	await open(page, '/');
	let release!: () => void;
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	const pattern = '**/_app/views/*/trends/view.json';
	await page.route(pattern, async (route) => {
		await gate;
		await route.continue().catch(() => {});
	});
	const request = page.waitForRequest(pattern);
	await page.locator('nav a[href="/trends/"]').click();
	await request;
	try {
		await page.locator('nav a[href="/compare/"]').click();
		await expect(page.locator('main h1')).toHaveText('Compare elements');
	} finally {
		release();
	}
	await page.waitForLoadState('networkidle');
	await expect(page).toHaveURL('/compare/');
	await expect(page.locator('main h1')).toHaveText('Compare elements');
});

test('when a versioned view is missing, navigation falls back to the complete static page', async ({
	page
}) => {
	await open(page, '/element/26/');
	await page.route('**/_app/views/*/trends/view.json', (route) =>
		route.fulfill({ status: 404, body: '' })
	);
	await page.locator('#detail-trend').selectOption('density');
	await page.getByRole('link', { name: 'Explore all periodic trends' }).click();
	await expect(page.locator('#selected-property')).toHaveText('Density');
	await expect(page.locator('.readout-element strong')).toHaveText('Iron');
	expect(new URL(page.url()).searchParams.get('element')).toBe('26');
});

test('navigated and direct comparisons have identical rows, unavailable values and differing orbitals', async ({
	page
}) => {
	const table = page.locator('.property-comparison table');
	async function snapshot() {
		await expect(table.locator('tbody')).toHaveCount(3);
		await expect(table.locator('tbody tr')).toHaveCount(20);
		return table.evaluate((node: HTMLTableElement) =>
			Array.from(node.rows, (row) =>
				Array.from(row.cells, (cell) => ({
					text: cell.textContent,
					scope: cell.getAttribute('scope'),
					colSpan: cell.colSpan,
					absent: cell.dataset.unavailable,
					orbitals: Array.from(cell.querySelectorAll('[data-different]'), (orbital) => [
						orbital.textContent,
						orbital.getAttribute('data-different')
					]),
					configuration: cell
						.querySelector('[data-full-configuration]')
						?.getAttribute('data-full-configuration'),
					href: cell.querySelector('a')?.getAttribute('href')
				}))
			)
		);
	}
	for (const query of ['', '?elements=1,26,79,118']) {
		await open(page, '/calculator/');
		await page.locator('nav a[href="/compare/"]').evaluate((node: HTMLAnchorElement, query) => {
			node.search = query;
			node.click();
		}, query);
		await expect(page).toHaveURL('/compare/' + query);
		const navigated = await snapshot();
		await open(page, '/compare/' + query);
		expect(await snapshot()).toEqual(navigated);
	}
});

test('switching from a heatmap back to families restores every tile in both themes', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page, '/');
	const colors = () =>
		page.locator('button[data-element]').evaluateAll((tiles) =>
			tiles.map((tile) => {
				const style = getComputedStyle(tile);
				return [style.color, style.backgroundColor, style.backgroundImage];
			})
		);
	for (const theme of ['dark', 'light']) {
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		const palette = await colors();
		expect(new Set(palette.map(([color]) => color)).size).toBe(10);
		await page.locator('#display').selectOption('density');
		await page.locator('#display').selectOption('phase');
		await page.locator('#display').selectOption('families');
		await expect.poll(colors).toEqual(palette);
		await page.locator('.theme-toggle').click();
	}
});

test('filling the comparison only transitions active tiles and respects reduced motion', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await open(page, '/compare/?elements=6,14,32');
	await page.locator('[data-element="50"]').click();
	await expect(page.locator('button[data-element][aria-disabled="true"]')).toHaveCount(114);
	const transitioning = () =>
		page
			.locator('button[data-element]')
			.evaluateAll((tiles) =>
				tiles
					.filter((tile) => parseFloat(getComputedStyle(tile).transitionDuration) > 0)
					.map((tile) => tile.getAttribute('data-element'))
			);
	expect(await transitioning()).toEqual(['6', '14', '32', '50']);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect.poll(transitioning).toEqual([]);
});

test('changing a comparison only rewrites picker attributes whose values change', async ({
	page
}) => {
	await open(page, '/compare/?elements=6,14');
	const writes = await page.evaluate(async () => {
		const tiles = [...document.querySelectorAll<HTMLButtonElement>('button[data-element]')];
		const output = [];
		for (const id of [1, 8, 1, 8]) {
			const records: MutationRecord[] = [];
			const observer = new MutationObserver((batch) => records.push(...batch));
			for (const tile of tiles)
				observer.observe(tile, {
					attributeOldValue: true,
					attributeFilter: ['aria-label', 'aria-pressed', 'aria-disabled', 'title'],
					childList: true
				});
			tiles[id - 1].click();
			await new Promise(requestAnimationFrame);
			await new Promise(requestAnimationFrame);
			records.push(...observer.takeRecords());
			observer.disconnect();
			output.push({
				touched: new Set(records.map((r) => r.target)).size,
				unchanged: records.filter(
					(r) =>
						r.attributeName && r.oldValue === (r.target as Element).getAttribute(r.attributeName)
				).length
			});
		}
		return output;
	});
	expect(writes).toEqual([1, 115, 115, 1].map((touched) => ({ touched, unchanged: 0 })));
});
