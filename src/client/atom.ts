import { atomGeometry } from '#lib/components/configuration/atom-geometry.js';
import type { Element } from '#lib/data/catalog.js';
import { find, text } from './dom.js';

export function atomRenderer(svg: SVGSVGElement) {
	const nucleus = find<SVGCircleElement>(svg, '[data-nucleus]');
	const particles = [...svg.querySelectorAll<SVGCircleElement>('circle:not([data-nucleus])')];
	const labels = svg.querySelectorAll('text');
	return (current: Element) => {
		const { shells, radius, electronPosition, label } = atomGeometry(current);
		svg.setAttribute('aria-label', label);
		text(find(svg, 'title'), current.name + ' electron shells');
		let index = 0;
		function point(orbit: boolean, x: number, y: number, r: number) {
			let circle = particles[index++];
			if (!circle) {
				circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
				nucleus.before(circle);
				particles.push(circle);
			}
			const cls = orbit
				? 'fill-none stroke-muted stroke-[0.9] [stroke-opacity:0.42]'
				: 'fill-(--element-color)';
			if (circle.getAttribute('class') !== cls) circle.setAttribute('class', cls);
			if (circle.getAttribute('cx') !== String(x)) circle.setAttribute('cx', String(x));
			if (circle.getAttribute('cy') !== String(y)) circle.setAttribute('cy', String(y));
			if (circle.getAttribute('r') !== String(r)) circle.setAttribute('r', String(r));
		}
		shells.forEach((count, shell) => {
			point(true, 180, 180, radius(shell));
			for (let n = 0; n < count; n++) {
				const position = electronPosition(shell, n, count);
				point(false, position.x, position.y, shells.length > 5 ? 2.8 : 3.4);
			}
		});
		while (particles.length > index) particles.pop()!.remove();
		text(labels[0], current.symbol);
		text(labels[1], current.number + ' protons');
	};
}
