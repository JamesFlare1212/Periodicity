import { notationParts, superscript } from '#lib/components/configuration/notation.js';

export function notation(value: string) {
	const content = document.createDocumentFragment();
	for (const part of notationParts(value)) {
		if (typeof part === 'string') {
			content.append(part);
			continue;
		}
		const wrapper = document.createElement('span');
		wrapper.className = 'whitespace-nowrap';
		const visible = document.createElement('span');
		visible.ariaHidden = 'true';
		const sup = document.createElement('sup');
		sup.className = superscript;
		sup.textContent = part.count;
		visible.append(part.name, sup);
		const spoken = document.createElement('span');
		spoken.className = 'sr-only select-none';
		spoken.textContent = part.name + ', ' + part.count + ' electrons;';
		wrapper.append(visible, spoken);
		content.append(wrapper);
	}
	return content;
}
