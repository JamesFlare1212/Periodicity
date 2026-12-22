import type { Page } from '@playwright/test';

interface ClipboardRequest {
	text: string;
	resolve: () => void;
	reject: (error: Error) => void;
}

declare const window: Window & { clipboardRequests: ClipboardRequest[] };

export async function mockClipboard(page: Page) {
	await page.addInitScript(() => {
		window.clipboardRequests = [];
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: {
				writeText: (text: string) =>
					new Promise<void>((resolve, reject) => {
						window.clipboardRequests.push({ text, resolve, reject });
					})
			}
		});
	});
}

export function clipboardTexts(page: Page) {
	return page.evaluate(() => window.clipboardRequests.map(({ text }) => text));
}

export async function settleClipboard(page: Page, index: number, ...outcomes: boolean[]) {
	await page.evaluate(
		({ index, outcomes }) => {
			for (const [offset, success] of outcomes.entries()) {
				const request = window.clipboardRequests[index + offset];
				if (success) request.resolve();
				else request.reject(new Error('Clipboard unavailable'));
			}
		},
		{ index, outcomes }
	);
}
