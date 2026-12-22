import { getElement, categories, trendDefinitions } from '#lib/data/elements.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import ElementPreview from '#lib/components/table/ElementPreview.js';
import ElectronConfigurationDialog from '#lib/components/configuration/ElectronConfigurationDialog.js';
import MassAddition from '#lib/components/calculator/MassAddition.js';
import Icon from '#lib/components/shared/Icon.js';
import PeriodicTable from '#lib/components/table/PeriodicTable.js';
import LayoutSwitch from '#lib/components/table/LayoutSwitch.js';
import ElementSearch from '#lib/components/table/ElementSearch.js';
import TemperatureControls from '#lib/components/table/TemperatureControls.js';
export default function Explore() {
	const preview = getElement(6)!;
	const { display } = VIEW_DEFAULTS.explore;
	const mobileAdd = (
		<button
			type="button"
			className="button quick-mass-add dock-add hidden w-42.5 flex-[0_0_170px] px-3 whitespace-nowrap max-lg:inline-flex max-lg:w-auto max-lg:min-w-0 max-lg:flex-1 max-lg:p-1.5 max-lg:text-xs"
			aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
		>
			<Icon name="plus" size={16} />
			<span>Add {preview.symbol} to mass</span>
		</button>
	);
	return (
		<>
			<div className="page-shell pt-6 pb-7.5 max-lg:pt-4">
				<p className="sr-only" data-mass-notice="" role="status"></p>
				<p className="text-muted" role="status" hidden data-link-notice=""></p>
				<div className="page-intro mb-4 items-center max-lg:mb-3 max-lg:flex-col max-lg:items-stretch max-lg:gap-3">
					<h1 className="page-heading max-lg:text-[clamp(22px,4vw,30px)]">The periodic table.</h1>
					<div className="flex flex-1 items-center justify-end gap-2.5">
						<ElementSearch />
						<div className="hidden max-lg:block">
							<LayoutSwitch />
						</div>
					</div>
				</div>
				<div className="flex items-center gap-3.5 border-b border-border pb-2.5 max-lg:grid max-lg:grid-cols-2 max-lg:gap-3 max-lg:border-0 max-lg:p-0">
					<div className="flex items-center gap-3 max-lg:flex max-lg:min-w-0 max-lg:flex-col max-lg:items-stretch max-lg:gap-[5px]">
						<label
							className="text-sm font-semibold whitespace-nowrap text-ink max-lg:text-label max-lg:font-medium max-lg:text-muted"
							htmlFor="display"
						>
							Color by
						</label>
						<select
							className="min-h-12 min-w-55 border-2 border-accent bg-accent-soft px-3.5 py-2.5 text-base font-semibold transition-colors hover:bg-raised motion-reduce:transition-none max-lg:min-h-11 max-lg:w-full max-lg:min-w-0 max-lg:border max-lg:border-border max-lg:bg-surface max-lg:px-2 max-lg:py-0 max-lg:text-sm max-lg:font-medium"
							id="display"
							defaultValue={display}
						>
							<option value="families">Element family</option>
							<option value="phase">Physical state</option>
							{trendDefinitions.map((item) => (
								<option key={item.id} value={item.id}>
									{item.label}
								</option>
							))}
						</select>
					</div>
					<div className="hidden max-lg:flex max-lg:min-w-0 max-lg:flex-col max-lg:items-stretch max-lg:gap-[5px]">
						<label
							className="max-lg:text-label max-lg:font-medium max-lg:text-muted"
							htmlFor="mobile-family"
						>
							Family
						</label>
						<select
							className="max-lg:min-h-11 max-lg:w-full max-lg:min-w-0 max-lg:border max-lg:border-border max-lg:bg-surface max-lg:px-2 max-lg:py-0 max-lg:text-sm max-lg:font-medium"
							id="mobile-family"
							defaultValue="summary"
						>
							<option value="summary" disabled>
								All families
							</option>
							<option value="">Reset filters</option>
							{categories.map((family) => (
								<option key={family.id} value={family.id}>
									{family.label}
								</option>
							))}
						</select>
					</div>
					<button
						type="button"
						className="button quick-mass-add w-42.5 flex-[0_0_170px] px-3 whitespace-nowrap max-lg:hidden"
						aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
						title="Add the previewed element, or right-click any element tile"
					>
						<Icon name="plus" size={17} />
						<span>Add {preview.symbol} to mass</span>
					</button>
					<TemperatureControls />
				</div>
				<div
					hidden
					className="heatmap-legend mt-2.5 flex flex-wrap items-center justify-end gap-x-4.5 gap-y-[5px] text-xs text-muted max-lg:justify-start max-lg:gap-x-3 max-lg:gap-y-[5px]"
				>
					<span></span>
					<span className="flex items-center gap-[5px]" data-scale="">
						0
						<i
							className="block h-2.5 w-20 rounded-xs border border-border [background:linear-gradient(90deg,var(--color-surface),color-mix(in_srgb,var(--heatmap-color)_30%,var(--color-surface)))]"
							aria-hidden="true"
						/>
						1
					</span>
					<span className="flex items-center gap-1.5 before:box-content before:h-3 before:w-3.5 before:border before:border-dashed before:border-muted before:content-[''] before:[background:repeating-linear-gradient(135deg,transparent_0_4px,var(--color-border)_4px_5px)]">
						Unknown
					</span>
				</div>
				<div className="mt-3 max-lg:mt-4">
					<PeriodicTable>
						<ElementPreview element={preview} mobileAdd={mobileAdd} />
					</PeriodicTable>
				</div>
				<div className="mt-6 rounded-[9px] border border-border bg-surface px-5 pt-[17px] pb-[19px] max-lg:mt-5 max-lg:p-3.5">
					<div className="mb-[9px] flex min-h-11 items-center justify-between text-2xs text-ink">
						<span>Element families</span>

						<button
							className="flex min-h-11 items-center gap-[5px] border-0 bg-transparent p-0 text-2xs text-accent"
							data-reset=""
							hidden
						>
							<Icon name="reset" size={13} />
							Reset filters
						</button>
						<span data-filter-help="" className="text-muted max-lg:hidden">
							Select families to highlight; click again to deselect
						</span>
					</div>
					<div
						className="family-legend flex flex-wrap gap-x-4 gap-y-1 max-lg:gap-x-4 max-lg:gap-y-0"
						aria-label="Filter by element family"
					>
						{categories.map((family) => (
							<button
								key={family.id}
								className="group/family flex min-h-11 items-center gap-1.5 border-0 bg-transparent px-0.5 py-[5px] text-2xs font-medium text-(--family-color) transition-opacity hover:underline hover:underline-offset-4 hover:opacity-100 data-[muted=true]:opacity-50 motion-reduce:transition-none max-lg:text-xs"
								data-muted="false"
								aria-pressed="false"
								data-family={family.id}
								style={{ '--family-color': family.color }}
							>
								<span
									className="grid h-[13px] w-[13px] shrink-0 place-items-center rounded-xs bg-current"
									aria-hidden="true"
								>
									<Icon
										className="invisible text-canvas group-aria-pressed/family:visible"
										name="check"
										size={11}
									/>
								</span>
								{family.label}
							</button>
						))}
					</div>
				</div>
				<div className="flex items-center justify-between gap-5 px-0.5 pt-6 pb-0 max-lg:items-start max-lg:gap-3">
					<div className="flex items-center gap-3">
						<span className="h-9 w-8 rounded-sm border border-border px-[5px] py-0.5 text-[8px] text-muted">
							6{' '}
							<b className="block text-center font-display text-[15px] leading-[1.1] text-ink">C</b>
						</span>
						<p className="flex flex-col gap-[3px] text-2xs">
							<span className="text-muted">
								Select to lock, Esc to unlock. Right-click or Shift+Enter to add to mass.
							</span>
						</p>
					</div>
					<a
						className="flex min-h-11 items-center gap-2.5 text-xs text-accent max-lg:max-w-30 max-lg:text-2xs"
						href="/trends/"
					>
						Discover the patterns <Icon name="arrow-right" size={17} />
					</a>
				</div>
			</div>
			<template id="quick-mass">
				<MassAddition mobileAdd={mobileAdd} />
			</template>
			<template id="electron-dialog">
				<ElectronConfigurationDialog element={preview} />
			</template>
		</>
	);
}
