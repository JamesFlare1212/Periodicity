import type { ComponentProps } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import type { Element } from '#lib/data/elements.js';
import Icon from '#lib/components/shared/Icon.js';

export default function ElementButton({
	element,
	color,
	background,
	selected = false,
	dimmed = false,
	unknown = false,
	unavailable = false,
	value,
	selectionMark = false,
	...button
}: {
	element: Element;
	color: string;
	background: string;
	selected?: boolean;
	dimmed?: boolean;
	unknown?: boolean;
	unavailable?: boolean;
	value?: string;
	selectionMark?: boolean;
} & Omit<ComponentProps<'button'>, 'children' | 'className' | 'style' | 'value'>) {
	return (
		<button
			type="button"
			className={classes(
				'element-tile',
				value === undefined ? 'pb-1' : 'pb-0.5',
				unknown &&
					'border-dashed bg-surface bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--color-border)_5px_6px)] text-muted',
				dimmed && !selected && 'tile-dimmed'
			)}
			data-element={element.number}
			aria-pressed={selected}
			aria-disabled={unavailable}
			{...button}
			style={{ '--tile-color': color, '--tile-bg': background }}
		>
			<span className="tile-number">{element.number}</span>
			{selected && selectionMark && (
				<span className="absolute top-[3px] right-[3px] grid size-[15px] place-items-center rounded-full bg-(--tile-color) text-(--tile-bg)">
					<Icon name="check" size={12} />
				</span>
			)}
			<span className="tile-symbol">{element.symbol}</span>
			<span
				className={classes(
					'tile-name',
					value === undefined ? 'mt-0.5 lg:text-[9px]' : 'mt-[3px]',
					element.name.length > 9 &&
						'[@container(max-width:58px)]:invisible [@container(max-width:74px)]:text-[9px]',
					element.name.length > 7 && '[@container(max-width:50px)]:invisible'
				)}
			>
				{element.name}
			</span>
			{value !== undefined && (
				<span className={classes('tile-value', unknown && 'font-semibold')}>{value}</span>
			)}
		</button>
	);
}
