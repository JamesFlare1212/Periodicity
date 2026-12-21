import PropertyComparison from '#lib/components/compare/PropertyComparison.js';
import Icon from '#lib/components/shared/Icon.js';
import ElementSearch from '#lib/components/table/ElementSearch.js';
import PeriodicTablePicker from '#lib/components/table/PeriodicTablePicker.js';
import { categoryById, getElement } from '#lib/data/catalog.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';

export default function Compare() {
	const selection = VIEW_DEFAULTS.compare.elements;
	const selected = selection.map((number) => getElement(number)!);
	const presets = [
		{ name: 'Carbon’s group', elements: [6, 14, 32, 50] },
		{ name: 'Elements of life', elements: [1, 6, 7, 8] }
	];
	return (
		<div className="page-shell compare-page pb-16">
			<header className="page-intro">
				<div>
					<h1 className="page-heading">Compare elements</h1>
					<p className="page-description">Compare up to four elements side by side.</p>
				</div>
			</header>
			<section
				className="selection-panel panel p-6 max-md:p-4 max-lg:[&_[data-element]]:scroll-mt-7.5"
				aria-labelledby="selection-heading"
			>
				<div className="mb-4 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-1.5">
					<h2 id="selection-heading" className="sr-only text-xl font-semibold tracking-[-0.03em]">
						Select elements
					</h2>
					<ElementSearch label="Add an element to comparison" />
					<div className="flex items-center gap-4 max-sm:justify-between">
						<span className="text-sm whitespace-nowrap text-muted tabular-nums max-[441px]:text-xs">
							<span data-count="">{selected.length}</span> of 4 selected
						</span>
						<button
							className="min-h-11 rounded-[7px] border border-border bg-transparent px-3 py-0 text-label whitespace-nowrap text-muted enabled:hover:bg-raised enabled:hover:text-ink"
							type="button"
							data-clear=""
						>
							Clear all
						</button>
					</div>
				</div>
				<div className="selection-tray max-lg:sticky max-lg:top-0 max-lg:z-3 max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:justify-between max-lg:gap-x-2 max-lg:gap-y-0.5 max-lg:border-b max-lg:border-border max-lg:bg-surface max-lg:px-0 max-lg:py-1.5">
					<div
						className="selected-elements flex min-h-11 flex-wrap items-center gap-2 max-lg:gap-[5px]"
						aria-label="Selected elements"
					>
						{selected.map((element) => (
							<button
								key={element.number}
								type="button"
								className="selected-element inline-flex min-h-11 items-center gap-2.5 rounded-[7px] border border-[color-mix(in_srgb,var(--element-color)_34%,var(--color-border))] bg-(--element-bg) px-3 py-2 text-label text-ink enabled:hover:border-(--element-color) max-lg:gap-1 max-lg:px-[9px] max-lg:py-1.5"
								aria-label={`Remove ${element.name} from comparison`}
								data-remove={element.number}
								style={{
									'--element-color': categoryById[element.category].color,
									'--element-bg': categoryById[element.category].background
								}}
							>
								<strong className="font-display text-xl leading-none font-medium text-(--element-color) max-lg:text-[17px]">
									{element.symbol}
								</strong>
								<span className="max-lg:hidden">{element.name}</span>
								<Icon className="text-muted" name="close" size={14} />
							</button>
						))}{' '}
						<template id="empty-selection">
							<p className="text-sm leading-normal text-muted">
								Search or select an element below.
							</p>
						</template>
					</div>
					<a
						className="hidden max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:gap-1 max-lg:text-label max-lg:text-accent"
						href="#properties-heading"
					>
						<span>View comparison · {selected.length}/4</span>
						<Icon name="chevron-down" size={15} />
					</a>
				</div>
				<p
					className="mt-3 mb-5 min-h-[21px] text-label leading-[1.6] text-muted"
					id="selection-instructions"
				>
					{selected.length >= 4
						? 'Remove an element to choose another.'
						: 'Select an element again to remove it.'}
				</p>
				<PeriodicTablePicker selection={selection} />
				<div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 border-t border-border pt-3 max-xl:block">
					<p className="text-label leading-[1.6] text-muted">
						Your selection is saved in this page’s link.
					</p>
					<div
						className="flex flex-wrap items-center gap-2 text-label max-xl:mt-[5px]"
						aria-label="Suggested comparisons"
					>
						<span className="text-muted">Try</span>
						{presets.map((item) => (
							<button
								key={item.name}
								className="min-h-11 rounded-md px-2.5 py-0 text-accent hover:bg-raised"
								type="button"
								data-preset={item.elements.join(',')}
							>
								{item.name}
							</button>
						))}
					</div>
				</div>
				<p className="sr-only" data-link-notice="" role="status"></p>
			</section>
			<PropertyComparison selected={selected} />
		</div>
	);
}
