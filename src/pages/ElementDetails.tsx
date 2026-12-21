import { useState, useContext } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import { Comparison } from '#lib/app/comparison.js';
import Atom from '#lib/components/configuration/Atom.js';
import ElectronConfigurationViewer from '#lib/components/configuration/ElectronConfigurationViewer.js';
import { type ConfigurationView } from '#lib/chemistry/electron-configuration.js';
import Icon from '#lib/components/shared/Icon.js';
import TrendChart from '#lib/components/trends/TrendChart.js';
import {
	categoryById,
	getElement,
	availableTrends,
	type Element,
	type TrendId
} from '#lib/data/elements.js';
import { phaseReading } from '#lib/components/table/element-display.js';
import { formatNumber } from '#lib/data/format.js';
import { configurationUrl, VIEW_DEFAULTS, readElementView } from '#lib/app/view-state.js';
import { usePageState, useViewLink } from '#lib/app/use-view-link.js';

export default function ElementDetails({ url, element }: { url: URL; element: Element }) {
	const comparison = useContext(Comparison);
	const sectionTitle = 'text-[21px] tracking-[-0.5px]';
	const physicalCell =
		'min-w-0 border-border max-sm:odd:pr-3.5 max-sm:even:border-l max-sm:even:pl-4 sm:px-5 sm:border-l sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0 sm:max-[1181px]:nth-3:pr-0 sm:max-[1181px]:nth-4:border-l-0 sm:max-[1181px]:nth-4:pl-0';
	const note = 'mt-1.5 text-sm leading-[1.7] tabular-nums wrap-anywhere';
	const { write, notice: linkNotice } = useViewLink(url);
	const estimate = phaseReading(element, VIEW_DEFAULTS.explore.temperature);
	const alreadySelected = comparison.numbers.includes(element.number);
	const canAdd = !alreadySelected && comparison.numbers.length < 4;
	const comparisonIds = canAdd ? [...comparison.numbers, element.number] : comparison.numbers;
	const category = categoryById[element.category];
	const previous = getElement(element.number - 1);
	const next = getElement(element.number + 1);
	const [selectedTrend, setSelectedTrend] = useState<TrendId>(VIEW_DEFAULTS.trends.property);
	const [{ configuration: configurationView }, setView] = usePageState(url, readElementView);
	function changeConfigurationView(view: ConfigurationView) {
		setView({ configuration: view });
		void write(configurationUrl(location, view));
	}
	function neighborHref(number: number) {
		return `/element/${number}/${configurationView === 'full' ? '' : `?configuration=${configurationView}`}`;
	}
	function number(value: number | null | undefined, unit = '') {
		return formatNumber(value, {
			locale: 'en',
			maximumFractionDigits: 10,
			missing: 'Not available',
			unit
		});
	}
	function text(value: string | number | null | undefined) {
		if (value === null || value === undefined || value === '') return 'Not recorded';
		return String(value).replace(/^./, (letter) => letter.toUpperCase());
	}
	const measurement = (
		label: string,
		value: number | string | null,
		unit?: string,
		showUnit = value !== null
	) => (
		<>
			<dt className="text-xs leading-normal text-muted">{label}</dt>
			<dd
				className={classes(
					'mt-[9px] leading-[1.4] wrap-anywhere tabular-nums',
					typeof value === 'string' ? 'pt-[3px] text-base' : 'font-display'
				)}
			>
				{typeof value === 'string' ? value : number(value)}{' '}
				{unit && showUnit && (
					<small className="mt-0.5 block font-sans text-2xs text-muted">{unit}</small>
				)}
			</dd>
		</>
	);
	function neighbor(item: Element | undefined, direction: 'Previous' | 'Next') {
		if (!item) return <div />;
		const forward = direction === 'Next';
		return (
			<a
				href={neighborHref(item.number)}
				className={classes(
					'flex min-w-0 items-center gap-[15px] rounded-lg border border-border px-4.5 py-3.5 transition-colors hover:border-muted hover:bg-surface motion-reduce:transition-none max-sm:gap-2 max-sm:p-3',
					forward && 'flex-row-reverse text-right'
				)}
			>
				<Icon className="max-sm:hidden" name={forward ? 'arrow-right' : 'arrow-left'} size={20} />
				<span
					className="font-display text-3xl text-(--element-color) max-sm:text-2xl sm:min-w-[43px]"
					style={{ '--element-color': categoryById[item.category].color }}
				>
					{item.symbol}
				</span>
				<span>
					<small className="mb-[3px] block text-2xs text-muted max-sm:text-[10px]">
						{direction} element
					</small>
					<strong className="block text-[15px] font-medium wrap-anywhere max-sm:text-xs">
						{item.name}
					</strong>
				</span>
				<span
					className={classes(
						'font-display text-2xl text-muted max-sm:hidden',
						forward ? 'mr-auto' : 'ml-auto'
					)}
				>
					{item.number}
				</span>
			</a>
		);
	}
	return (
		<div
			className="page-shell"
			style={{ '--element-color': category.color, '--element-bg': category.background }}
		>
			<p className="text-muted" role="status" hidden={!linkNotice}>
				{linkNotice}
			</p>
			<div className="mb-8 flex items-center justify-between gap-5 max-sm:mb-[21px] max-sm:gap-2.5">
				<a
					className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-muted hover:text-ink"
					href="/"
				>
					<Icon name="arrow-left" size={18} /> Periodic table
				</a>
				<div className="flex gap-5 text-label text-muted max-sm:gap-2.5 max-sm:text-2xs">
					<span>Period {element.period}</span>
					<span className="border-l border-border pl-5 max-sm:pl-2.5">
						{element.group ? `Group ${element.group}` : (category?.label ?? 'f-block element')}
					</span>
				</div>
			</div>
			<section
				className="grid grid-cols-[215px_minmax(0,1fr)_320px] items-center gap-9 pb-9.5 max-[1181px]:grid-cols-[190px_minmax(0,1fr)_250px] max-[1181px]:gap-6 max-[921px]:grid-cols-[180px_minmax(0,1fr)] max-[921px]:items-start max-sm:grid-cols-[112px_minmax(0,1fr)] max-sm:gap-[17px] max-sm:pb-7"
				aria-labelledby="element-title"
			>
				<div className="flex min-h-[267px] flex-col rounded-xl border border-(--element-color) bg-(--element-bg) px-5 py-[19px] text-(--element-color) max-[1181px]:min-h-[245px] max-sm:row-start-1 max-sm:row-end-3 max-sm:min-h-44 max-sm:rounded-[9px] max-sm:p-3">
					<div className="specimen-top flex items-center justify-between text-lg tabular-nums max-sm:text-label">
						<span>{element.number}</span>
						<span className="text-right font-sans text-xs leading-[1.35] max-sm:text-[9px]">
							Standard state
							<br />
							<strong>{text(element.phase)}</strong>
						</span>
					</div>
					<span className="my-auto block font-display text-[100px] leading-[1.2] font-medium tracking-[-6px] max-[1181px]:text-[88px] max-sm:text-[64px] max-sm:tracking-[-4px]">
						{element.symbol}
					</span>
					<span className="font-display text-[23px] font-medium tabular-nums max-sm:text-base">
						{number(element.atomicMass)}
					</span>
					<span className="mt-[3px] text-2xs max-sm:text-[9px]">Atomic mass · u</span>
				</div>
				<div className="max-sm:contents">
					<span className="inline-flex items-center gap-2 text-label text-(--element-color) max-sm:gap-1.5 max-sm:self-end max-sm:text-2xs">
						<span className="h-1.5 w-1.5 rounded-full bg-current" />
						{category?.label ?? text(element.category)}
					</span>
					<h1
						className="mt-3 mb-4.5 font-display text-[clamp(40px,4.5vw,60px)] leading-[1.13] font-medium tracking-[-2px] wrap-anywhere max-sm:col-start-2 max-sm:row-start-2 max-sm:mt-[9px] max-sm:mb-3.5 max-sm:self-start max-sm:text-[35px] max-sm:tracking-[-1.2px]"
						id="element-title"
					>
						{element.name}
					</h1>
					<p className="max-w-[64ch] text-[15px] leading-[1.8] text-muted max-sm:col-span-full max-sm:text-sm max-sm:leading-[1.7]">
						{element.summary ||
							`Explore the atomic structure and physical properties of ${element.name}.`}
					</p>
					{element.phase === 'unknown' && estimate.value !== 'unknown' && (
						<div className="standard-state col-span-full mt-3 text-label text-muted max-sm:m-0">
							{estimate.label} · {text(estimate.value)}. The reference has no recorded standard
							state.
						</div>
					)}
					<div className="mt-[21px] flex flex-wrap gap-1.5 text-xs leading-[1.7] text-muted max-sm:col-span-full max-sm:-mt-1">
						<span>Discovery</span>
						<strong className="font-medium text-ink">{text(element.yearDiscovered)}</strong>
						{element.discoveredBy && <span>{`(${element.discoveredBy})`}</span>}
					</div>
					<div className="compare-action col-span-full mt-4 flex flex-wrap items-center gap-2.5 text-label max-sm:m-0">
						<a className="button" href={`/compare/?elements=${comparisonIds.join(',')}`}>
							<Icon name="compare" size={16} />
							{canAdd ? `Add ${element.symbol} to comparison` : 'View comparison'}
						</a>
						{!canAdd && !alreadySelected && (
							<span>All four slots are filled. Remove an element to add {element.symbol}.</span>
						)}
					</div>
				</div>
				<div className="atom-preview w-full max-w-80 justify-self-center max-[921px]:col-span-full max-[921px]:-mt-1 max-[921px]:max-w-70 max-sm:mt-0 max-sm:max-w-65">
					<Atom element={element} />
				</div>
			</section>
			<section
				className="border-y border-border px-0 pt-[29px] pb-8 max-sm:px-0 max-sm:py-6"
				aria-labelledby="physical-heading"
			>
				<div className="mb-6.5 flex items-center justify-between gap-6 max-[921px]:flex-col max-[921px]:items-start max-[921px]:gap-2">
					<h2 className={sectionTitle} id="physical-heading">
						Physical properties
					</h2>
					<p className="text-label text-muted">Values for the element in its standard state.</p>
				</div>
				<dl className="physical-properties grid grid-cols-6 text-[22px] max-[1181px]:grid-cols-3 max-[1181px]:gap-y-7 max-sm:grid-cols-2 max-sm:gap-y-[23px]">
					<div className={physicalCell}>{measurement('Density', element.density, 'g/cm³')}</div>
					<div className={physicalCell}>
						{measurement('Melting point', element.meltingPoint, 'K')}
					</div>
					<div className={physicalCell}>
						{measurement('Boiling point', element.boilingPoint, 'K')}
					</div>
					<div className={physicalCell}>
						{measurement('Atomic radius', element.atomicRadius, 'pm')}
					</div>
					<div className={physicalCell}>
						{measurement('Bonding type', text(element.bondingType))}
					</div>
					<div className={physicalCell}>
						{measurement('Molar heat', element.molarHeat, 'J/(mol·K)')}
					</div>
				</dl>
			</section>
			<div className="my-8 grid grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] gap-6 max-[921px]:grid-cols-1 max-sm:my-[25px] max-sm:gap-5">
				<section className="panel min-w-0 p-7 max-sm:p-[21px]" aria-labelledby="electronic-heading">
					<h2 className={sectionTitle} id="electronic-heading">
						Inside the atom
					</h2>
					<p className="mt-[9px] mb-6 text-label leading-[1.7] text-muted">
						Electron arrangement and the energy behind its behavior.
					</p>
					<ElectronConfigurationViewer
						element={element}
						view={configurationView}
						onViewChange={changeConfigurationView}
					/>
					<dl className="mt-6.5 grid grid-cols-2 gap-x-5 gap-y-6 text-2xl max-sm:gap-x-4 max-sm:gap-y-[23px] max-sm:text-[21px]">
						<div>
							{measurement('Electronegativity', element.electronegativity, 'Pauling scale', true)}
						</div>
						<div>{measurement('First ionization energy', element.ionizationEnergy, 'kJ/mol')}</div>
						<div>{measurement('Electron affinity', element.electronAffinity, 'kJ/mol')}</div>
						<div>{measurement('Van der Waals radius', element.vanDerWaalsRadius, 'pm')}</div>
					</dl>
				</section>
				<section className="panel min-w-0 p-7 max-sm:p-[21px]" aria-labelledby="trends-heading">
					<div className="mb-4.5 flex items-center justify-between gap-4">
						<h2 className={sectionTitle} id="trends-heading">
							Across the table
						</h2>
						<a
							className="-my-2.5 -mr-2.5 grid min-h-11 min-w-11 place-items-center rounded-md text-muted hover:bg-raised hover:text-ink"
							href={`/trends/?property=${selectedTrend}&element=${element.number}`}
							aria-label="Explore all periodic trends"
						>
							<Icon name="external" size={18} />
						</a>
					</div>
					<label className="mb-[7px] block text-xs text-muted" htmlFor="detail-trend">
						Compare a property
					</label>
					<select
						className="mb-3.5 w-full rounded-[7px] bg-raised text-sm"
						id="detail-trend"
						value={selectedTrend}
						onChange={(event) => setSelectedTrend(event.currentTarget.value as TrendId)}
					>
						{availableTrends.map((trend) => (
							<option key={trend.id} value={trend.id}>
								{trend.label}
							</option>
						))}
					</select>
					<TrendChart trend={selectedTrend} active={element.number} compact />
				</section>
			</div>
			<section className="px-0 pt-0 pb-8" aria-labelledby="notes-heading">
				<h2 className={sectionTitle} id="notes-heading">
					About {element.name.toLowerCase()}
				</h2>
				<dl className="mt-[23px] mb-5.5 grid grid-cols-[1.2fr_1fr_0.8fr] gap-6 max-sm:grid-cols-1 max-sm:gap-4.5">
					<div>
						<dt className="text-xs leading-normal text-muted">Appearance</dt>
						<dd className={note}>{text(element.appearance)}</dd>
					</div>
					<div>
						<dt className="text-xs leading-normal text-muted">Discovery</dt>
						<dd className={note}>
							{element.yearDiscovered
								? `${element.yearDiscovered}${element.discoveredBy ? ` (${element.discoveredBy})` : ''}`
								: text(element.discoveredBy)}
						</dd>
					</div>
					<div>
						<dt className="text-xs leading-normal text-muted">Data source</dt>
						<dd className={note}>
							{element.source ? (
								<a
									className="inline-flex min-h-8 items-center gap-[7px] text-accent hover:underline"
									href={element.source}
									target="_blank"
									rel="noreferrer"
								>
									Read the reference <Icon name="external" size={15} />
								</a>
							) : (
								'Source not recorded'
							)}
						</dd>
					</div>
				</dl>
				<p className="max-w-[84ch] text-xs leading-[1.7] text-muted">
					A missing value means it is unavailable in this reference dataset. Values can vary with
					measurement method and conditions.
				</p>
			</section>
			<nav
				className="neighbor-nav grid grid-cols-2 gap-5 border-t border-border pt-6.5 max-sm:gap-3"
				aria-label="Browse neighboring elements"
			>
				{neighbor(previous, 'Previous')}
				{neighbor(next, 'Next')}
			</nav>
		</div>
	);
}
