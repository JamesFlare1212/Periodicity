export const paths = ['/', '/trends/', '/compare/', '/calculator/', '/element/26/'];

export async function ready() {
	const frame = () => new Promise(requestAnimationFrame);
	const deadline = performance.now() + 10000;
	while (document.documentElement.dataset.appReady !== 'true') {
		if (performance.now() > deadline) throw new Error('Page did not become interactive');
		await frame();
	}
	await document.fonts.ready;
	for (let i = 0; i < 4; i++) await frame();
}

export async function exercise() {
	const frame = () => new Promise(requestAnimationFrame);
	const tile = (n: number) => document.querySelector<HTMLButtonElement>(`[data-element="${n}"]`)!;
	const change = (selector: string, value: string) => {
		const field = document.querySelector<HTMLSelectElement>(selector)!;
		field.value = value;
		field.dispatchEvent(new Event('change', { bubbles: true }));
	};
	const check = (ok: boolean) => {
		if (!ok) throw new Error('Workload failed on ' + location.href);
	};
	switch (location.pathname) {
		case '/': {
			for (let n = 1; n <= 24; n++) {
				if (navigator.maxTouchPoints) tile(n).click();
				else
					tile(n).dispatchEvent(
						new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true })
					);
				await frame();
			}
			await frame();
			check(document.querySelector('.preview-name h2')?.textContent === 'Chromium');
			change('#display', 'phase');
			await frame();
			const slider = document.querySelector<HTMLInputElement>('#temperature-range')!;
			for (let t = 300; t <= 3200; t += 100) {
				slider.value = String(t);
				slider.dispatchEvent(new Event('input', { bubbles: true }));
				await frame();
			}
			slider.dispatchEvent(new Event('change', { bubbles: true }));
			await frame();
			check(new URL(location.href).searchParams.get('temperature') === '3200');
			break;
		}
		case '/trends/':
		case '/element/26/': {
			const chart = document.querySelector('.chart-interaction')!;
			chart.scrollIntoView({ block: 'center' });
			await frame();
			const box = chart.getBoundingClientRect();
			for (let i = 1; i <= 32; i++) {
				chart.dispatchEvent(
					new PointerEvent('pointermove', {
						pointerType: navigator.maxTouchPoints ? 'touch' : 'mouse',
						buttons: navigator.maxTouchPoints ? 1 : 0,
						bubbles: true,
						clientX: box.left + (box.width * i) / 32,
						clientY: box.top + 10
					})
				);
				await frame();
			}
			await frame();
			check(Number(chart.getAttribute('aria-valuenow')) >= 117);
			break;
		}
		case '/compare/': {
			for (const n of [1, 8, 1, 8, 26, 79, 26, 79]) {
				tile(n).click();
				await frame();
				await frame();
			}
			check(new URL(location.href).searchParams.get('elements') === '6,14');
			break;
		}
		case '/calculator/': {
			const input = document.querySelector<HTMLInputElement>('#chemical-formula')!;
			for (const value of ['NaCl', 'C6H12O6', 'K4[Fe(CN)6]', 'Ca(OH)2', 'H2O']) {
				for (let i = 1; i <= value.length; i++) {
					input.value = value.slice(0, i);
					input.dispatchEvent(new Event('input', { bubbles: true }));
					await frame();
				}
				input.form!.requestSubmit();
				await frame();
				check(
					document.querySelector('.result-formula')?.getAttribute('aria-label') ===
						'Formula ' + value
				);
			}
			break;
		}
		default:
			throw new Error('Missing workload');
	}
	await document.fonts.ready;
	await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
	for (let i = 0; i < 4; i++) await frame();
}

export async function navigate() {
	const frame = () => new Promise(requestAnimationFrame);
	for (const [link, target] of [
		['.details-link', '#element-title'],
		['nav a[href="/trends/"]', '#period-filter'],
		['nav a[href="/compare/"]', '#selection-instructions'],
		['header a[href="/calculator/"]', '#chemical-formula'],
		['nav a[href="/"]', '#display']
	]) {
		document.querySelector<HTMLAnchorElement>(link)!.click();
		const deadline = performance.now() + 10000;
		while (!document.querySelector(target)) {
			if (performance.now() > deadline) throw new Error('Navigation failed at ' + target);
			await frame();
		}
		await document.fonts.ready;
		await frame();
		await frame();
	}
}

export async function openNextDetail({ number, name }: { number: number; name: string }) {
	const selector =
		number === 1 ? '.details-link' : '.neighbor-nav a[href="/element/' + number + '/"]';
	const link = document.querySelector<HTMLAnchorElement>(selector);
	const path = '/element/' + number + '/';
	if (link?.pathname !== path) throw new Error('Missing link to ' + path);
	link.click();
	const deadline = performance.now() + 10000;
	while (document.querySelector('#element-title')?.textContent?.trim() !== name) {
		if (performance.now() > deadline) throw new Error('Navigation failed at ' + path);
		await new Promise(requestAnimationFrame);
	}
	if (location.pathname !== path) throw new Error('Unexpected URL ' + location.href);
	await document.fonts.ready;
	await new Promise(requestAnimationFrame);
	await new Promise(requestAnimationFrame);
}
