export function isFocusAvailable(target: HTMLElement | null | undefined): boolean {
	if (
		!target?.isConnected ||
		!target.getClientRects().length ||
		target.matches(':disabled') ||
		target.closest('[inert], [hidden], [aria-hidden="true"]')
	)
		return false;
	const visibility = getComputedStyle(target).visibility;
	return visibility !== 'hidden' && visibility !== 'collapse';
}

export function restoreFocus(
	preferred: HTMLElement | null | undefined,
	fallback?: HTMLElement | null,
	options: FocusOptions = { preventScroll: true }
): void {
	for (const target of [preferred, fallback]) {
		if (!target || !isFocusAvailable(target)) continue;
		target.focus(options);
		if (document.activeElement === target) return;
	}
}

export function scrollRegion(label: string, tabbable = true) {
	return { role: 'region' as const, 'aria-label': label, tabindex: tabbable ? 0 : -1 };
}
