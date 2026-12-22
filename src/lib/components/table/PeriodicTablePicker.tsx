import Icon from '#lib/components/shared/Icon.js';
import LayoutSwitch from './LayoutSwitch.js';
import PeriodicTable from './PeriodicTable.js';
import { SelectionMark } from './ElementButton.js';

export default function PeriodicTablePicker({ selection }: { selection: readonly number[] }) {
	return (
		<div className="periodic-picker" aria-busy="false">
			<div className="hidden max-lg:mb-4 max-lg:flex max-lg:items-center max-lg:justify-between max-lg:gap-3 max-lg:text-xs max-lg:text-muted">
				<span>Element layout</span>
				<LayoutSwitch />
			</div>
			<p
				className="hidden max-xl:mb-3 max-xl:flex max-xl:items-center max-xl:gap-1.5 max-xl:text-xs max-xl:text-muted max-lg:not-data-[mobile-table=true]:hidden"
				data-mobile-table="false"
			>
				<Icon name="arrow-right" size={15} /> Scroll to see all groups
			</p>
			<template id="selection-mark">
				<SelectionMark />
			</template>
			<PeriodicTable selection={selection}>
				<div className="table-help">
					<p className="font-display text-[19px] tracking-[-0.035em]">Choose up to 4 elements.</p>
					<span className="mt-2 block text-xs text-muted">
						Arrow keys to move. Enter or Space to select.
					</span>

					<a
						className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 text-label text-accent hover:underline hover:underline-offset-4"
						href="#properties-heading"
					>
						View comparison
						<Icon name="chevron-down" size={16} />
					</a>
				</div>
			</PeriodicTable>
		</div>
	);
}
