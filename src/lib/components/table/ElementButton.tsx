import { tileNameStyle, tileStyle } from './table-style.js';
import type { Element } from '#lib/data/catalog.js';
import { getElementDisplay, tileLabel, pickerLabel, pickerTitle } from './element-display.js';
import Icon from '#lib/components/shared/Icon.js';

export function SelectionMark() {
	return (
		<span
			data-mark=""
			className="absolute top-[3px] right-[3px] grid size-[15px] place-items-center rounded-full bg-(--tile-color) text-(--tile-bg)"
		>
			<Icon name="check" size={12} />
		</span>
	);
}

export default function ElementButton({
	element,
	selection
}: {
	element: Element;
	selection?: readonly number[];
}) {
	const picker = !!selection;
	const selected = selection?.includes(element.number) ?? false;
	const unavailable = picker && selection.length >= 4 && !selected;
	return (
		<button
			type="button"
			className={tileStyle(element.category, picker)}
			data-element={element.number}
			tabIndex={element.number === 1 ? 0 : -1}
			aria-pressed={selected}
			aria-disabled={picker ? unavailable : undefined}
			aria-label={
				picker
					? pickerLabel(element, selected)
					: tileLabel(element, 'families', getElementDisplay(element, 'families'), false)
			}
			aria-describedby={picker ? 'selection-instructions' : undefined}
			title={picker ? pickerTitle(element, unavailable) : undefined}
			aria-keyshortcuts={picker ? undefined : 'Shift+Enter'}
			style={{
				'--column': element.xpos + 1,
				'--row': element.ypos + 1
			}}
		>
			<span className="tile-number">{element.number}</span>
			{selected && <SelectionMark />}
			<span className="tile-symbol">{element.symbol}</span>
			<span className={tileNameStyle(element.name, picker)}>{element.name}</span>
			{!picker && <span className="tile-value">{element.atomicMass}</span>}
		</button>
	);
}
