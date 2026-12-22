import { expect, test, type Page } from '@playwright/test';

async function visit(page: Page, path: string) {
	await page.goto(path);
	await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
}

test('all five page types contain their primary content before JavaScript loads', async ({
	page
}) => {
	await page.route('**/_app/**/*.js', (route) => route.abort());
	const samples = [
		['/', 'The periodic table.'],
		['/trends/', 'Periodic trends'],
		['/element/26/', 'Iron'],
		['/compare/', 'Compare elements'],
		['/calculator/', 'Molar mass calculator']
	];
	for (const [path, heading] of samples) {
		const response = await page.goto(path);
		expect(response?.status()).toBe(200);
		await expect(page.locator('main h1')).toHaveText(heading);
		await expect(page.locator('head meta[name="description"]')).toHaveCount(1);
		await expect(page.locator('head title')).toHaveCount(1);
		if (path === '/') await expect(page.locator('button[data-element]')).toHaveCount(118);
	}
});

test('the first mouse move from the page root previews the tile after scrolling', async ({
	page
}) => {
	await visit(page, '/?display=electronAffinity');
	const tile = page.locator('[data-element="118"]');
	await tile.scrollIntoViewIfNeeded();
	await tile.locator('.tile-symbol').evaluate((symbol) => {
		symbol.dispatchEvent(
			new PointerEvent('pointerover', {
				bubbles: true,
				pointerType: 'mouse',
				relatedTarget: document.getElementById('app')
			})
		);
	});
	await expect(page.locator('.preview-name h2')).toHaveText('Oganesson');
	await expect(page.locator('.active-property')).toContainText('Unknown');
});

test('opening a tile twice retains the app session and updates the document metadata', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await visit(page, '/');
	await page.evaluate(() => {
		document.documentElement.dataset.appSession = 'true';
	});
	const tile = page.locator('[data-element="26"]');
	await tile.click();
	await expect(tile).toHaveAttribute('aria-pressed', 'true');
	await tile.click();
	await expect(page).toHaveURL(/\/element\/26\/$/);
	await expect(page).toHaveTitle('Iron (Fe) · Periodicity');
	await expect(page.locator('[aria-live="assertive"]')).toHaveText('Iron (Fe) · Periodicity');
	await expect(page.locator('head meta[name="description"]')).toHaveAttribute(
		'content',
		/Explore Iron: atomic number 26,/
	);
	await page.goBack();
	await expect(page.locator('.preview-name h2')).toHaveText('Iron');
	await expect(page).toHaveTitle('Periodicity — An atlas of the elements');
	await expect(page.locator('[aria-live="assertive"]')).toHaveText(
		'Periodicity — An atlas of the elements'
	);
	expect(await page.evaluate(() => document.documentElement.dataset.appSession)).toBe('true');
	expect(errors).toEqual([]);
});

test('fragment navigation keeps the mounted comparison and lets Back restore its scroll position', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await visit(page, '/compare/?elements=6,14');
	await page.getByRole('button', { name: 'Periodic table view', exact: true }).click();
	const jump = page.getByRole('link', { name: /View comparison/ });
	await jump.scrollIntoViewIfNeeded();
	const y = await page.evaluate(() => window.scrollY);
	await jump.click();
	await expect(page.locator('#properties-heading')).toBeInViewport();
	await expect(
		page.getByRole('button', { name: 'Periodic table view', exact: true })
	).toHaveAttribute('aria-pressed', 'true');
	await page.goBack();
	await expect(page).not.toHaveURL(/#/);
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
	await expect(
		page.getByRole('button', { name: 'Periodic table view', exact: true })
	).toHaveAttribute('aria-pressed', 'true');
});

test('invalid element routes return a usable 404 and a path without the trailing slash preserves the query', async ({
	page
}) => {
	const missing = await page.goto('/element/119/');
	expect(missing?.status()).toBe(404);
	await expect(page.locator('main h1')).toHaveText('This element of the site is missing.');
	await page.getByRole('link', { name: 'Explore the elements' }).click();
	await expect(page.locator('main h1')).toHaveText('The periodic table.');
	await visit(page, '/element/26?configuration=shell');
	await expect(page).toHaveURL(/\/element\/26\/\?configuration=shell$/);
	await expect(page.getByRole('button', { name: 'By shell', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
});

test('neighbor links and Back retain the selected property while changing chart focus', async ({
	page
}) => {
	await visit(page, '/element/26/?configuration=shell');
	const trend = page.locator('#detail-trend');
	await trend.selectOption('density');
	await page.locator('.neighbor-nav a[href="/element/27/?configuration=shell"]').click();
	await expect(page.locator('.readout-element')).toContainText('Cobalt');
	await expect(trend).toHaveValue('density');
	await page.goBack();
	await expect(page.locator('.readout-element')).toContainText('Iron');
	await expect(trend).toHaveValue('density');
});

test('returning to Explore resets the link controls and keeps the local workspace', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await visit(page, '/?element=6&display=density');
	const table = page.getByRole('button', { name: 'Periodic table view', exact: true });
	await table.click();
	await page.locator('.dock-add').click();
	await page.getByRole('combobox', { name: 'Find an element' }).fill('Fe');
	await page.locator('nav a[href="/"]').click();
	await expect(page.getByLabel('Color by')).toHaveValue('families');
	await expect(table).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('combobox', { name: 'Find an element' })).toHaveValue('Fe');
	await expect(page.getByRole('region', { name: 'Quick molar mass calculation' })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Formula C', exact: true })).toBeVisible();
});

for (const control of ['number input', 'slider'] as const) {
	test(`Back discards a focused temperature ${control} draft without rewriting history`, async ({
		page
	}) => {
		const original = '/?display=phase&temperature=100';
		await visit(page, original);
		const input = page.locator('#temperature-value');
		const slider = page.locator('#temperature-range');
		await expect(input).toHaveValue('100');

		await page.getByRole('link', { name: 'Periodicity home' }).click();
		await expect(page.locator('#display')).toHaveValue('families');
		await page.getByLabel('Color by').selectOption('phase');
		await expect(page).toHaveURL('/?display=phase');
		if (control === 'number input') {
			await input.fill('200');
			await expect(page).toHaveURL('/?display=phase&temperature=200');
		} else {
			await slider.focus();
			await slider.evaluate((element: HTMLInputElement) => {
				element.value = '200';
				element.dispatchEvent(new Event('input', { bubbles: true }));
			});
			await expect(input).toHaveValue('200');
			await expect(page).toHaveURL('/?display=phase');
		}
		const focused = control === 'number input' ? input : slider;
		await expect(focused).toBeFocused();
		const forwardUrl = page.url();
		await page.goBack();
		await expect(focused).not.toBeFocused();
		await expect(input).toHaveValue('100');
		await expect(slider).toHaveValue('100');
		await expect(page.locator('#phase-description')).toContainText('100 K');
		await expect(page).toHaveURL(original);

		await page.goForward();
		const saved = control === 'number input' ? '200' : '298';
		await expect(input).toHaveValue(saved);
		await expect(slider).toHaveValue(saved);
		await expect(page).toHaveURL(forwardUrl);
	});
}

test('the comparison layout survives a same-page reset to the default selection', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await visit(page, '/compare/?elements=8,10');
	const table = page.getByRole('button', { name: 'Periodic table view', exact: true });
	await table.click();
	await page.locator('nav a[href="/compare/"]').click();
	await expect(page.getByRole('button', { name: 'Remove Carbon from comparison' })).toBeVisible();
	await expect(table).toHaveAttribute('aria-pressed', 'true');
});

test('calculator navigation preserves drafts only when the linked formula stays the same', async ({
	page
}) => {
	await visit(page, '/calculator/?formula=H2O');
	const input = page.locator('#chemical-formula');
	const calculator = page.getByRole('link', { name: 'Molecular mass calculator' });
	await input.fill('NaCl');
	await calculator.click();
	await expect(page).toHaveURL(/\/calculator\/$/);
	await expect(input).toHaveValue('NaCl');
	await input.press('Enter');
	await expect(page).toHaveURL(/formula=NaCl/);
	await input.fill('C6H12O6');
	await calculator.click();
	await expect(input).toHaveValue('H2O');
	await expect(page.locator('.result-formula')).toHaveAttribute('aria-label', 'Formula H2O');
});

test('direct index documents resolve the right page and query without startup errors', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await visit(page, '/index.html');
	await expect(page.locator('.preview-name h2')).toHaveText('Carbon');
	await visit(page, '/element/26/index.html');
	await expect(page.locator('main h1')).toHaveText('Iron');
	await visit(page, '/calculator/index.html?formula=NaCl');
	await expect(page.locator('#chemical-formula')).toHaveValue('NaCl');
	expect(errors).toEqual([]);
});
