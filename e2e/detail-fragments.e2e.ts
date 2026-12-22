import { expect, test, type Page } from '@playwright/test';
import { readRows, detailBatchSize, detailBatchStart } from '#lib/app/detail-fragment.js';
import { elements } from '#lib/data/catalog.js';

function visits(page: Page) {
	const documents: string[] = [];
	const fragments: string[] = [];
	page.on('request', (request) => {
		const path = new URL(request.url()).pathname;
		if (request.resourceType() === 'document') documents.push(path);
		const fragment = path.match(/\/element\/(\d+\/(?:view|slots)\.json)$/);
		if (fragment) fragments.push(fragment[1]);
	});
	return { documents, fragments };
}

async function detail(page: Page, n: number) {
	const item = elements[n - 1];
	await expect(page.locator('#element-title')).toHaveAttribute('data-number', String(n));
	await expect(page.locator('#element-title')).toHaveText(item.name);
	await expect(page).toHaveTitle(item.name + ' (' + item.symbol + ') · Periodicity');
	await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
	await expect(page.locator('.trend-chart .data-point').first()).toBeAttached();
	expect(new URL(page.url()).pathname).toBe('/element/' + n + '/');
}

async function selectIron(page: Page) {
	await page.goto('/?element=26');
	await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
	await page.locator('.details-link').click();
	await detail(page, 26);
}

async function neighbor(page: Page, n: number) {
	await page.locator('[data-neighbor="' + n + '"]').click();
	await detail(page, n);
}

const batch = (n: number) => detailBatchStart(n) + '/slots.json';

test('first view includes both neighbors, then a single batch serves repeated visits and history', async ({
	page
}) => {
	const { documents, fragments } = visits(page);
	await selectIron(page);
	const chart = await page.locator('.trend-chart').elementHandle();
	const atom = await page.locator('.atom-preview svg').elementHandle();
	await page.locator('#detail-trend').selectOption('density');
	await page.locator('.view-switch button[value=shell]').click();
	await expect(page).toHaveURL('/element/26/?configuration=shell');
	expect(fragments).toEqual(['26/view.json']);
	for (const n of [27, 26, 27]) {
		await page
			.locator('[data-neighbor="' + n + '"]')
			.evaluate((link: HTMLAnchorElement) => link.click());
		await detail(page, n);
	}
	for (const n of [28, 29, 28, 27, 26]) await neighbor(page, n);
	await page.goBack();
	await detail(page, 27);
	await page.goForward();
	await detail(page, 26);
	await expect(page.locator('#detail-trend')).toHaveValue('density');
	await expect(page.locator('.readout-element strong')).toHaveText('Iron');
	await expect(page.locator('.view-switch button[value=shell]')).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(page.locator('[data-neighbor="27"]')).toHaveAttribute(
		'href',
		'/element/27/?configuration=shell'
	);
	expect(await chart.evaluate((node) => node.isConnected)).toBe(true);
	expect(await atom.evaluate((node) => node.isConnected)).toBe(true);
	expect(documents).toEqual(['/']);
	expect(fragments).toEqual(['26/view.json', batch(28)]);
});

test('direct entry at the end of the catalog includes the adjacent element', async ({ page }) => {
	const { documents, fragments } = visits(page);
	await page.goto('/element/118/');
	await detail(page, 118);
	expect(fragments).toEqual([]);
	await neighbor(page, 117);
	for (const n of [116, 117, 118, 117, 116]) await neighbor(page, n);
	expect(documents).toEqual(['/element/118/']);
	expect(fragments).toEqual([batch(116)]);
});

test('a delayed batch cannot replace a more recent element', async ({ page }) => {
	const { documents, fragments } = visits(page);
	await selectIron(page);
	let resume!: () => void;
	const wait = new Promise<void>((resolve) => {
		resume = resolve;
	});
	const pattern = '**/element/' + batch(28);
	await page.route(pattern, async (route) => {
		await wait;
		await route.continue().catch(() => {});
	});
	const request = page.waitForRequest(pattern);
	try {
		await neighbor(page, 27);
		await request;
		await page.locator('[data-neighbor="28"]').click();
		await neighbor(page, 26);
	} finally {
		resume();
	}
	await page.waitForLoadState('networkidle');
	await detail(page, 26);
	expect(fragments).toEqual(['26/view.json', batch(28)]);
	expect(documents).toEqual(['/']);
});

for (const failure of ['missing', 'wrong count', 'wrong element', 'wrong metadata']) {
	test('detail fragments recover through the full document on ' + failure, async ({ page }) => {
		const { documents } = visits(page);
		await selectIron(page);
		await page.route('**/element/' + batch(28), async (route) => {
			if (failure === 'missing') return route.fulfill({ status: 404, body: '' });
			const rows = readRows(await (await route.fetch()).json());
			const replacement =
				failure === 'wrong count'
					? { ...rows[28], slots: ['bad'] }
					: failure === 'wrong element'
						? rows[29]
						: { ...rows[28], title: null };
			await route.fulfill({ json: { ...rows, 28: replacement } });
		});
		await neighbor(page, 27);
		await neighbor(page, 28);
		expect(documents).toEqual(['/', '/element/28/']);
	});
}

test('the complete catalog matches direct pages through every batch and both endpoints', async ({
	browserName,
	page
}) => {
	test.setTimeout(90000);
	const { documents, fragments } = visits(page);
	await page.goto('/element/1/');
	await detail(page, 1);
	const failures = await page.evaluate(
		async (historyIntervalMs) => {
			function snapshot(doc: Document) {
				const root = doc.querySelector('main')!;
				const content = (selector: string) =>
					Array.from(root.querySelectorAll(selector), (node) =>
						node.textContent?.replace(/\s+/g, ' ').trim()
					);
				const attr = (selector: string, name: string) =>
					Array.from(root.querySelectorAll(selector), (node) => node.getAttribute(name));
				return {
					title: doc.title,
					description: doc.querySelector('meta[name=description]')?.getAttribute('content'),
					properties: content('dl dd'),
					about: content('[aria-labelledby=element-title] p, #notes-heading, .specimen-top'),
					heading: content('#element-title'),
					links: attr('a:not(.readout-element)', 'href'),
					atom: attr('.atom-preview svg', 'aria-label'),
					circles: attr('.atom-preview circle', 'r'),
					electrons: content(
						'[aria-label="Electrons per shell"],[data-notation],[data-electron-total]'
					),
					color: root
						.querySelector<HTMLElement>('.page-shell')!
						.style.getPropertyValue('--element-color'),
					readout: content('.readout-element strong,[data-reading]'),
					marker: attr('.chart-interaction', 'aria-valuenow')
				};
			}
			const errors: string[] = [];
			for (let n = 2; n <= 118; n++) {
				if (historyIntervalMs)
					await new Promise((resolve) => setTimeout(resolve, historyIntervalMs));
				const url = '/element/' + n + '/';
				const html = await (await fetch(url)).text();
				const direct = new DOMParser().parseFromString(html, 'text/html');
				document.querySelector<HTMLAnchorElement>('[data-neighbor="' + n + '"]')!.click();
				const deadline = performance.now() + 5000;
				while (location.pathname !== url) {
					if (performance.now() > deadline) throw Error(url);
					await new Promise(requestAnimationFrame);
				}
				const expected = snapshot(direct);
				const actual = snapshot(document);
				for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
					if (JSON.stringify(expected[key]) !== JSON.stringify(actual[key]))
						errors.push(n + ' ' + key);
				}
			}
			return errors;
		},
		browserName === 'webkit' ? 320 : 0
	);
	expect(failures).toEqual([]);
	await detail(page, 118);
	expect(documents).toEqual(['/element/1/']);
	expect(fragments).toEqual(
		Array.from({ length: Math.ceil(elements.length / detailBatchSize) }, (_, i) =>
			batch(i * detailBatchSize + 1)
		)
	);
});
