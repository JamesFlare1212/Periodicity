import { expect, test, type Page } from '@playwright/test';

async function visit(page: Page, path: string) {
	await page.goto(path);
	await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
	await page.evaluate(() => document.fonts.ready);
}
function tile(page: Page, number: number) {
	return page.locator(`button[data-element="${number}"]`);
}
async function fitsPage(page: Page) {
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		)
	).toBe(true);
}

test('the mobile grid opens directly and keeps selection actions in reach', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await visit(page, '/');
	await expect(page.locator('.preview')).toBeHidden();
	await expect(tile(page, 16)).toBeInViewport({ ratio: 1 });
	await tile(page, 79).click();
	await expect(page.getByRole('heading', { name: 'Gold' })).toBeInViewport();
	const add = page.getByRole('button', { name: 'Add Au to mass, Gold' });
	await expect(add).toBeInViewport({ ratio: 1 });
	await add.click();
	await expect(page.getByRole('region', { name: 'Formula Au', exact: true })).toBeInViewport();
	await page.keyboard.press('Escape');
	await expect(add).toBeFocused();
	await page.getByRole('button', { name: 'Unlock Gold preview' }).click();
	await expect(tile(page, 79)).toHaveAttribute('aria-pressed', 'false');
	await tile(page, 118).click();
	await expect
		.poll(() =>
			page.evaluate(() => {
				const tile = document.querySelector('[data-element="118"]')!;
				return (
					tile.getBoundingClientRect().bottom <=
					document.querySelector('.table-content')!.getBoundingClientRect().top
				);
			})
		)
		.toBe(true);
	await fitsPage(page);
});

test('one grid tab stop survives filtering, keyboard search and escape', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await visit(page, '/?family=noble-gas');
	const stops = page.locator('[data-element][tabindex="0"]');
	await expect(stops).toHaveCount(1);
	await expect(stops).toHaveAttribute('data-element', '2');
	const find = page.getByRole('combobox', { name: 'Find an element' });
	await find.fill('Ca');
	await expect(page.getByRole('option').first()).toContainText('Calcium');
	await find.press('Enter');
	await expect(tile(page, 20)).toBeFocused();
	await expect(stops).toHaveAttribute('data-element', '20');
	await expect(page).toHaveURL(/\?element=20$/);
	await page.keyboard.press('Escape');
	await expect(tile(page, 20)).toHaveAttribute('aria-pressed', 'false');
	await page.keyboard.press('ArrowLeft');
	await expect(stops).toHaveAttribute('data-element', '19');
	await page.keyboard.press('Tab');
	await expect(page.locator('[data-element]:focus')).toHaveCount(0);
	await find.fill('sulphur');
	await page.getByRole('option', { name: /Sulfur/ }).click();
	await expect(tile(page, 16)).toHaveAttribute('aria-pressed', 'true');
	await page.getByLabel('Family', { exact: true }).selectOption('noble-gas');
	await expect(page.getByText('Outside filter')).toBeVisible();
	await expect(stops).toBeVisible();
});

test('temperature labels and drafts preserve phase boundaries on a narrow screen', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await visit(page, '/?element=31&display=phase&temperature=302.8');
	const input = page.locator('#temperature-value');
	await expect(input).toHaveValue('302.8');
	expect(await input.evaluate((node: HTMLInputElement) => node.validity.valid)).toBe(true);
	await expect(page.locator('#temperature-range')).toHaveValue('302.8');
	await expect(page.locator('.active-property')).toContainText('solid');
	await expect(page.locator('.active-property')).toContainText('302.8 K');
	await expect(tile(page, 31)).toHaveAccessibleDescription(/302.8 K/);
	await expect(page.locator('.temperature-reset')).toBeInViewport({ ratio: 1 });
	await fitsPage(page);
	await input.fill('');
	await expect(input).toHaveValue('');
	await expect(page).toHaveURL(/temperature=302.8/);
	await input.blur();
	await expect(input).toHaveValue('302.8');
	await input.fill('303');
	await expect(page.locator('.active-property')).toContainText('liquid');
	await expect(page).toHaveURL(/temperature=303/);
});

test('slider updates local state as it moves and commits one URL per gesture', async ({ page }) => {
	await visit(page, '/?display=phase&element=31');
	const range = page.locator('#temperature-range');
	await page.evaluate(() => {
		const replace = history.replaceState.bind(history);
		let writes = 0;
		history.replaceState = (...args) => {
			writes++;
			replace(...args);
		};
		Reflect.set(window, 'countWrites', () => writes);
	});
	const original = await tile(page, 1).getAttribute('aria-label');
	await range.evaluate(async (el: HTMLInputElement) => {
		for (const value of ['301', '302', '303', '304']) {
			el.value = value;
			el.dispatchEvent(new Event('input', { bubbles: true }));
			await new Promise(requestAnimationFrame);
		}
	});
	await expect(page.locator('.active-property')).toContainText('liquid');
	await expect(tile(page, 1)).toHaveAttribute('aria-label', original!);
	expect(await page.evaluate(() => Reflect.get(window, 'countWrites')())).toBe(0);
	await range.dispatchEvent('change');
	await expect(page).toHaveURL(/temperature=304/);
	expect(await page.evaluate(() => Reflect.get(window, 'countWrites')())).toBe(1);
	await range.press('ArrowRight');
	await expect(page).toHaveURL(/temperature=305/);
	await range.evaluate((el: HTMLInputElement) => {
		el.value = '400';
		el.dispatchEvent(new Event('input', { bubbles: true }));
		el.dispatchEvent(new Event('pointercancel', { bubbles: true }));
	});
	await expect(page).toHaveURL(/temperature=400/);
});

test('heatmaps show units and the small density readings fit inside their tiles', async ({
	page
}) => {
	await page.setViewportSize({ width: 1001, height: 800 });
	await visit(page, '/?display=density');
	for (const number of [1, 2]) {
		const text = tile(page, number).locator('.tile-value');
		await expect(text).toHaveText(/e−\d/);
		expect(
			await text.evaluate((e) => e.getBoundingClientRect().width <= e.parentElement!.clientWidth)
		).toBe(true);
	}
	await page.setViewportSize({ width: 320, height: 640 });
	await expect(page.locator('.heatmap-legend')).toContainText('g/cm³');
	await expect(page.locator('.heatmap-legend')).toContainText('Unknown');
	await fitsPage(page);
});

test('mobile comparison search, removal and jump work from the last row', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await visit(page, '/compare/?elements=1,2');
	const find = page.getByRole('combobox', { name: 'Add an element to comparison' });
	await find.fill('79');
	await find.press('Enter');
	await expect(page.getByRole('button', { name: 'Remove Gold from comparison' })).toBeVisible();
	await tile(page, 118).click();
	await expect(find).toBeDisabled();
	const jump = page.getByRole('link', { name: /View comparison/ });
	await expect(jump).toBeInViewport();
	const remove = page.getByRole('button', { name: 'Remove Gold from comparison' });
	await expect(remove).toBeInViewport();
	await remove.click();
	await expect(find).toBeEnabled();
	await jump.click();
	await expect(page.locator('#properties-heading')).toBeInViewport();
	await fitsPage(page);
});

test('details add to the current comparison without replacing previous selections', async ({
	page
}) => {
	await visit(page, '/compare/?elements=6,14');
	await page.getByRole('link', { name: 'View Carbon', exact: true }).click();
	await expect(page.locator('.compare-action a')).toHaveText('View comparison');
	await page.locator('.neighbor-nav a[href="/element/7/"]').click();
	await page.getByRole('link', { name: 'Add N to comparison' }).click();
	await expect.poll(() => new URL(page.url()).searchParams.get('elements')).toBe('6,14,7');
	await expect(page.locator('.selected-element')).toHaveCount(3);
});

test('chart shares explicit selections and keeps pointer exploration transient', async ({
	page
}) => {
	await visit(page, '/trends/?property=density&keep=yes');
	await page.getByLabel('Explore an element', { exact: true }).selectOption('79');
	await expect(page).toHaveURL(/element=79/);
	await page.reload();
	await expect(page.locator('.readout-element')).toContainText('Gold');
	await page.locator('.chart-interaction').hover();
	await expect(page.locator('.readout-element')).not.toContainText('Gold');
	await expect(page).toHaveURL(/element=79/);
	await page.getByRole('heading', { name: 'Periodic trends', exact: true }).hover();
	await expect(page.locator('.readout-element')).toContainText('Gold');
	await page.getByLabel('Show', { exact: true }).selectOption('1');
	await expect(page).toHaveURL(/period=1/);
	expect(new URL(page.url()).searchParams.has('element')).toBe(false);
	expect(new URL(page.url()).searchParams.get('keep')).toBe('yes');
	await page.getByLabel('Show', { exact: true }).selectOption('all');
	await page.getByRole('button', { name: 'Data', exact: true }).click();
	await page.getByRole('searchbox').fill('Ca');
	await expect(page.locator('.exact-match')).toContainText('Calcium');
	await expect(page.locator('.value-column small')).toHaveText('g/cm³');
});

test('calculator selects the invalid token and shows a corrected result before examples', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await visit(page, '/calculator/');
	const input = page.locator('#chemical-formula');
	await input.fill('  H₂Ca(Xx)2');
	await input.press('Enter');
	await expect(page.getByRole('alert')).toBeVisible();
	expect(
		await input.evaluate((e: HTMLInputElement) => e.value.slice(e.selectionStart!, e.selectionEnd!))
	).toBe('Xx');
	await input.fill('Ca(OH)2');
	await page.getByRole('button', { name: 'Calculate', exact: true }).click();
	await expect(page.locator('.mass-value strong')).toHaveText('74.092');
	await expect(page.locator('.mass-value')).toBeInViewport({ ratio: 1 });
	await fitsPage(page);
});

test('a derived phase does not replace an unknown reference state', async ({ page }) => {
	await visit(page, '/element/100/');
	await expect(page.locator('.specimen-top')).toContainText('Unknown');
	await expect(page.locator('.standard-state')).toContainText('Estimated at 298 K · Solid');
	await page.locator('.compare-action a').click();
	await expect(page.getByRole('row', { name: /Recorded standard state/i })).toContainText(
		'unknown'
	);
});

test('a measured zero and an unknown heatmap value remain distinct in either theme', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/?display=electronAffinity');
	const zero = tile(page, 2);
	const missing = tile(page, 118);
	await expect(zero.locator('.tile-value')).toHaveText('0');
	await expect(missing.locator('.tile-value')).toHaveText('Unknown');
	for (const theme of ['dark', 'light']) {
		if (theme === 'light')
			await page.getByRole('button', { name: 'Switch to light appearance' }).click();
		await expect(zero).toHaveCSS('border-top-style', 'solid');
		await expect(zero).toHaveCSS('background-image', 'none');
		await expect(missing).toHaveCSS('border-top-style', 'dashed');
		await expect(missing).toHaveCSS('background-image', /repeating-linear-gradient/);
		const surface = await zero.evaluate((node) => getComputedStyle(node).backgroundColor);
		await expect(missing).toHaveCSS('background-color', surface);
		await expect(tile(page, 17)).not.toHaveCSS('background-color', surface);
		await missing.hover();
		await expect(missing).toHaveCSS('background-image', 'none');
		await expect(missing).toHaveCSS('border-top-style', 'dashed');
		await page.mouse.move(0, 0);
		await expect(missing).toHaveCSS('background-image', /repeating-linear-gradient/);
	}
});

test('series ranges stay on one line at the narrowest desktop table width', async ({ page }) => {
	await page.setViewportSize({ width: 1001, height: 900 });
	await visit(page, '/');
	for (const label of ['57–71', '89–103']) {
		const range = page.getByText(label, { exact: true });
		await expect(range).toBeVisible();
		expect(
			await range.evaluate(
				(node) =>
					node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).lineHeight) + 1
			)
		).toBe(true);
	}
});

test('narrow tiles hide long names while keeping the symbol and accessible name', async ({
	page
}) => {
	await page.setViewportSize({ width: 317, height: 800 });
	await visit(page, '/');
	const praseodymium = tile(page, 59);
	await expect(praseodymium.locator('.tile-name')).toBeHidden();
	await expect(praseodymium.locator('.tile-symbol')).toBeVisible();
	await expect(praseodymium).toHaveAccessibleName(/Praseodymium/);
	await expect(tile(page, 2).locator('.tile-name')).toBeVisible();
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(praseodymium.locator('.tile-name')).toBeVisible();
});

test('the configuration dialog keeps its controls reachable on a short landscape screen', async ({
	page
}) => {
	await page.setViewportSize({ width: 844, height: 390 });
	await visit(page, '/?element=118');
	await page.getByRole('button', { name: 'Full configuration', exact: true }).click();
	const dialog = page.getByRole('dialog');
	const shell = dialog.getByRole('button', { name: 'By shell' });
	await shell.click();
	const viewer = dialog.locator('.configuration-viewer');
	await expect(viewer).toHaveCSS('overflow-y', 'auto');
	const scrolled = await viewer.evaluate((node) => {
		node.scrollTop = node.scrollHeight;
		return node.scrollTop;
	});
	expect(scrolled).toBeGreaterThan(0);
	await expect(shell).toBeInViewport({ ratio: 1 });
	await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeInViewport({
		ratio: 1
	});
	await expect(dialog.getByRole('link', { name: 'Open element page' })).toBeInViewport({
		ratio: 1
	});
	await fitsPage(page);
});
