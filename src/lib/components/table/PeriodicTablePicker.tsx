import { useState, type Ref } from 'react';
import Icon from '#lib/components/shared/Icon.js';
import LayoutSwitch from './LayoutSwitch.js';
import ElementButton from './ElementButton.js';
import PeriodicTable, { type TableHandle } from './PeriodicTable.js';
import { categoryById, type Element } from '#lib/data/elements.js';

export default function PeriodicTablePicker({
	ref,
	selected,
	pending = false,
	limit = 4,
	descriptionId,
	comparisonHref,
	onSelect
}: {
	ref?: Ref<TableHandle>;
	selected: Element[];
	pending?: boolean;
	limit?: number;
	descriptionId?: string;
	comparisonHref?: string;
	onSelect: (element: Element) => void;
}) {
	const [mobileView, setMobileView] = useState<'grid' | 'table'>('grid');
	const selectedNumbers = new Set(selected.map((element) => element.number));
	const full = selected.length >= limit;
	return (
		<div className="periodic-picker" aria-busy={pending}>
			<div className="hidden max-lg:mb-4 max-lg:flex max-lg:items-center max-lg:justify-between max-lg:gap-3 max-lg:text-xs max-lg:text-muted">
				<span>Element layout</span>
				<LayoutSwitch value={mobileView} onChange={setMobileView} />
			</div>
			<p
				className="hidden max-xl:mb-3 max-xl:flex max-xl:items-center max-xl:gap-1.5 max-xl:text-xs max-xl:text-muted max-lg:not-data-[mobile-table=true]:hidden"
				data-mobile-table={mobileView === 'table'}
			>
				<Icon name="arrow-right" size={15} /> Scroll to see all groups
			</p>
			<PeriodicTable
				ref={ref}
				mobileView={mobileView}
				variant="picker"
				label="Periodic table element selection"
				content={
					<div className="table-help">
						<p className="font-display text-[19px] tracking-[-0.035em]">
							Choose up to {limit} elements.
						</p>
						<span className="mt-2 block text-xs text-muted">
							Arrow keys to move. Enter or Space to select.
						</span>
						{selected.length > 0 && comparisonHref && (
							<a
								className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 text-label text-accent hover:underline hover:underline-offset-4"
								href={comparisonHref}
							>
								View comparison
								<Icon name="chevron-down" size={16} />
							</a>
						)}
					</div>
				}
				tile={(element, tabIndex) => {
					const chosen = selectedNumbers.has(element.number);
					const unavailable = pending || (full && !chosen);
					return (
						<ElementButton
							element={element}
							selected={chosen}
							unavailable={unavailable}
							selectionMark
							color={categoryById[element.category].color}
							background={categoryById[element.category].background}
							aria-label={
								element.number +
								'. ' +
								element.name +
								', ' +
								element.symbol +
								'. ' +
								(chosen ? 'Remove from comparison' : 'Add to comparison')
							}
							aria-describedby={descriptionId}
							tabIndex={tabIndex}
							onClick={() => {
								if (!unavailable) onSelect(element);
							}}
							title={
								element.name +
								' (' +
								element.symbol +
								')' +
								(full && !chosen ? ' — remove an element to select this one' : '')
							}
						/>
					);
				}}
			/>
		</div>
	);
}
