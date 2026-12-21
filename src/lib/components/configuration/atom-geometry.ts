import type { Element } from '#lib/data/catalog.js';

export function atomGeometry(element: Element) {
	const shells = element.shells.filter((count) => count > 0);
	function radius(index: number) {
		return shells.length === 1 ? 112 : 63 + (index / (shells.length - 1)) * 93;
	}
	function electronPosition(shell: number, electron: number, count: number) {
		const angle = (electron / count) * Math.PI * 2 - Math.PI / 2 + shell * 0.38;
		return { x: 180 + Math.cos(angle) * radius(shell), y: 180 + Math.sin(angle) * radius(shell) };
	}
	return {
		shells,
		radius,
		electronPosition,
		label: `${element.name} has ${element.number} electrons distributed across ${shells.length} shells: ${shells.join(', ')}.`
	};
}
