export function find<T extends Element = HTMLElement>(root: ParentNode, selector: string) {
	const node = root.querySelector<T>(selector);
	if (!node) throw new Error(`Missing ${selector}`);
	return node;
}

export function clone<T extends Element = HTMLElement>(root: ParentNode, id: string) {
	const template = find<HTMLTemplateElement>(root, 'template#' + id);
	return document.importNode(template.content.firstElementChild!, true) as T;
}

export function text(node: Element, value: string | number) {
	const next = String(value);
	const child = node.firstChild;
	if (child instanceof Text && child === node.lastChild) {
		if (child.data !== next) child.data = next;
	} else if (node.textContent !== next) node.textContent = next;
}
