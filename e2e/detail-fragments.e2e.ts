import { expect, test, type Page } from '@playwright/test';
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

test('only the first element supplies the shared frame, including after history navigation', async ({
	page
}) => {
	const { documents, fragments } = visits(page);
	await selectIron(page);
	await page.locator('#detail-trend').selectOption('density');
	for (const n of [27, 28, 27, 26, 25, 26]) await neighbor(page, n);
	await page.goBack();
	await detail(page, 25);
	await page.goForward();
	await detail(page, 26);
	await expect(page.locator('#detail-trend')).toHaveValue('density');
	expect(documents).toEqual(['/']);
	expect(fragments[0]).toBe('26/view.json');
	for (const n of [25, 27, 28]) expect(fragments).toContain(n + '/slots.json');
	expect(
		fragments.every(
			(path) => path === '26/view.json' || (!path.startsWith('26/') && path.endsWith('/slots.json'))
		)
	).toBe(true);
});

test('a direct element entry keeps its original document separate from the shared frame', async ({
	page
}) => {
	const { documents, fragments } = visits(page);
	await page.goto('/element/118/');
	await detail(page, 118);
	for (const n of [117, 116, 117, 118, 117, 116]) await neighbor(page, n);
	expect(documents).toEqual(['/element/118/']);
	expect(fragments[0]).toBe('117/view.json');
	expect(fragments).toContain('116/slots.json');
});

test('a delayed difference cannot replace a more recent element', async ({ page }) => {
	const { documents } = visits(page);
	await selectIron(page);
	let resume!: () => void;
	const wait = new Promise<void>((resolve) => {
		resume = resolve;
	});
	const pattern = '**/element/27/slots.json';
	await page.route(pattern, async (route) => {
		await wait;
		await route.continue().catch(() => {});
	});
	const request = page.waitForRequest(pattern);
	try {
		await page.locator('[data-neighbor="27"]').click();
		await request;
		await neighbor(page, 25);
	} finally {
		resume();
	}
	await page.waitForLoadState('networkidle');
	await detail(page, 25);
	expect(documents).toEqual(['/']);
});

for (const failure of ['missing', 'wrong count', 'wrong element']) {
	test('detail fragments recover through the full document on ' + failure, async ({ page }) => {
		const { documents } = visits(page);
		await selectIron(page);
		await page.route('**/element/27/slots.json', async (route) => {
			if (failure === 'missing') return route.fulfill({ status: 404, body: '' });
			if (failure === 'wrong count')
				return route.fulfill({ json: { title: 'bad', description: 'bad', slots: ['bad'] } });
			const response = await route.fetch({
				url: route.request().url().replace('/element/27/', '/element/28/')
			});
			await route.fulfill({ response });
		});
		await neighbor(page, 27);
		expect(documents).toEqual(['/', '/element/27/']);
	});
}
