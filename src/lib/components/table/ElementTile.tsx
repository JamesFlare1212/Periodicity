import { memo } from 'react';
import type { ExploreDisplay } from '#lib/app/view-state.js';
import { type Element } from '#lib/data/elements.js';
import ElementButton from './ElementButton.js';
import { compactMeasurement, getElementDisplay } from './element-display.js';

function ElementTile({
	element,
	tabIndex,
	selected = false,
	dimmed = false,
	display = 'families',
	temperature = 298.15,
	onSelect,
	onAdd,
	onPreview,
	onLeave
}: {
	element: Element;
	tabIndex: number;
	selected?: boolean;
	dimmed?: boolean;
	display?: ExploreDisplay;
	temperature?: number;
	onSelect: (element: Element) => void;
	onAdd?: (element: Element, trigger: HTMLButtonElement) => void;
	onPreview: (element: Element, source: 'pointer' | 'focus') => void;
	onLeave: (element: Element) => void;
}) {
	const presentation = getElementDisplay(element, display, temperature);
	const bottom = display === 'families' ? String(element.atomicMass) : presentation.value;
	const metric =
		display === 'families'
			? `Atomic mass ${element.atomicMass}`
			: display === 'phase'
				? `State: ${bottom}`
				: `${presentation.label}: ${bottom}${presentation.unit ? ` ${presentation.unit}` : ''}`;

	return (
		<ElementButton
			element={element}
			selected={selected}
			dimmed={dimmed}
			unknown={presentation.unknown}
			color={presentation.color}
			background={presentation.background}
			value={display === 'families' || display === 'phase' ? bottom : compactMeasurement(bottom)}
			tabIndex={tabIndex}
			aria-describedby={display === 'phase' ? 'phase-description' : undefined}
			aria-label={`${element.number}. ${element.name}, ${element.symbol}. ${metric}. ${selected ? 'View element details' : 'Lock element preview'}${onAdd ? '. Right-click or Shift+Enter to add to molar mass' : ''}`}
			aria-pressed={selected}
			aria-keyshortcuts={onAdd ? 'Shift+Enter' : undefined}
			onClick={() => onSelect(element)}
			onContextMenu={(event) => {
				if (!onAdd) return;
				event.preventDefault();
				onAdd(element, event.currentTarget);
			}}
			onKeyDown={(event) => {
				if (onAdd && event.key === 'Enter' && event.shiftKey) {
					event.preventDefault();
					onAdd(element, event.currentTarget);
				}
			}}
			onPointerOver={(event) => {
				if (
					event.relatedTarget instanceof Node &&
					event.currentTarget.contains(event.relatedTarget)
				)
					return;
				if (event.pointerType === 'mouse') onPreview(element, 'pointer');
			}}
			onMouseLeave={() => onLeave(element)}
			onFocus={(event) => {
				if (event.currentTarget.matches(':focus-visible')) onPreview(element, 'focus');
			}}
		/>
	);
}

export default memo(ElementTile);
