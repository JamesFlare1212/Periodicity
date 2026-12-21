import { useContext, useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { Navigation } from '#lib/app/navigation.js';
import {
	categories,
	elements,
	getElement,
	getTrendRange,
	trendDefinitions,
	type Element,
	type CategoryId
} from '#lib/data/elements.js';
import ElementTile from '#lib/components/table/ElementTile.js';
import ElementPreview from '#lib/components/table/ElementPreview.js';
import ElectronConfigurationDialog from '#lib/components/configuration/ElectronConfigurationDialog.js';
import MassAddition from '#lib/components/calculator/MassAddition.js';
import Icon from '#lib/components/shared/Icon.js';
import PeriodicTable, { type TableHandle } from '#lib/components/table/PeriodicTable.js';
import LayoutSwitch from '#lib/components/table/LayoutSwitch.js';
import { exploreUrl, readExploreView, type ExploreDisplay } from '#lib/app/view-state.js';
import { calculateElementSelection } from '#lib/chemistry/element-selection.js';
import { usePageState, useViewLink } from '#lib/app/use-view-link.js';
import ElementSearch from '#lib/components/table/ElementSearch.js';
import TemperatureControls from '#lib/components/table/TemperatureControls.js';
import { isFocusAvailable, restoreFocus } from '#lib/components/shared/focus.js';

function initialView(parameters: URLSearchParams) {
	const initial = readExploreView(parameters);
	return { ...initial, element: getElement(initial.element ?? '') ?? null };
}

export default function Explore({ url }: { url: URL }) {
	const { navigate } = useContext(Navigation);
	const { notice: linkNotice, write } = useViewLink(url);
	const [view, setView, latest] = usePageState(url, initialView);
	const { element: selected, families: selectedFamilies, display, temperature } = view;
	const [hovered, setHovered] = useState<Element | null>(null);
	const [focused, setFocused] = useState<Element | null>(null);
	const [configuration, setConfiguration] = useState<{
		element: Element;
		trigger: HTMLButtonElement;
	} | null>(null);
	const [mobileView, setMobileView] = useState<'grid' | 'table'>('grid');
	const [massSelection, setMassSelection] = useState<Element[]>([]);
	const massAddButton = useRef<HTMLButtonElement>(null);
	const mobileAddButton = useRef<HTMLButtonElement>(null);
	const table = useRef<TableHandle>(null);
	const massTrigger = useRef<HTMLButtonElement>(null);
	const massResult = useMemo(() => calculateElementSelection(massSelection), [massSelection]);
	const massAnnouncement = massResult
		? `${massResult.formula}: ${Number(massResult.totalMass.toFixed(3))} grams per mole, ${massResult.totalAtoms} ${massResult.totalAtoms === 1 ? 'atom' : 'atoms'}.`
		: '';

	const { matchedNumbers, fallback } = useMemo(() => {
		const matches = elements.filter(
			(element) => selectedFamilies.length === 0 || selectedFamilies.includes(element.category)
		);
		const matchedNumbers = new Set(matches.map((element) => element.number));
		return { matchedNumbers, fallback: matchedNumbers.has(6) ? getElement(6)! : matches[0] };
	}, [selectedFamilies]);
	const preview = selected ?? hovered ?? focused ?? fallback;
	const dockVisible = Boolean(selected || focused || massResult);
	const trend = trendDefinitions.find((item) => item.id === display);
	const range = trend && getTrendRange(trend.id);
	const update = useCallback(
		(patch: Partial<typeof view>, commit = true) => {
			const next = { ...latest.current, ...patch };
			setView(next);
			if (commit)
				void write(
					exploreUrl(location, {
						...next,
						element: next.element ? String(next.element.number) : null
					})
				);
		},
		[write, setView, latest]
	);
	function locate(element: Element) {
		const families = matchedNumbers.has(element.number) ? selectedFamilies : [];
		flushSync(() => {
			setHovered(null);
			update({ element, families });
		});
		table.current?.focusElement(element.number);
		table.current?.revealElement(element.number);
	}
	const unlock = useCallback(
		(restore = false) => {
			const previous = latest.current.element;
			setHovered(null);
			update({ element: null });
			if (restore && previous) {
				table.current?.focusElement(
					matchedNumbers.has(previous.number) ? previous.number : fallback.number
				);
				setFocused(null);
			}
		},
		[update, matchedNumbers, fallback, latest]
	);
	const selectElement = useCallback(
		(element: Element) => {
			if (latest.current.element === element) {
				navigate(`/element/${element.number}/`);
				return;
			}
			setHovered(null);
			update({ element });
			table.current?.revealElement(element.number);
		},
		[navigate, update, latest]
	);
	const previewElement = useCallback((element: Element, source: 'pointer' | 'focus') => {
		if (source === 'pointer') setHovered(element);
		else setFocused(element);
	}, []);
	const leaveElement = useCallback(
		(element: Element) => setHovered((current) => (current === element ? null : current)),
		[]
	);
	function openConfiguration(element: Element, trigger: HTMLButtonElement) {
		setHovered(null);
		setConfiguration({ element, trigger });
		update({ element });
	}
	function filterFamily(id: CategoryId) {
		const { families } = latest.current;
		update({
			families: families.includes(id) ? families.filter((value) => value !== id) : [...families, id]
		});
	}
	const addToMass = useCallback((element: Element, trigger: HTMLButtonElement) => {
		setMassSelection((items) => [...items, element]);
		massTrigger.current = trigger;
	}, []);
	const closeMass = useCallback(() => {
		flushSync(() => setMassSelection([]));
		const button = isFocusAvailable(mobileAddButton.current)
			? mobileAddButton.current
			: massAddButton.current;
		if (!isFocusAvailable(massTrigger.current) && !isFocusAvailable(button))
			table.current?.focusElement(fallback.number);
		else restoreFocus(massTrigger.current, button);
	}, [fallback]);
	function undoMass() {
		if (massSelection.length === 1) closeMass();
		else setMassSelection((items) => items.slice(0, -1));
	}
	function reset() {
		update({ families: [] });
	}
	function changeDisplay(display: ExploreDisplay) {
		update({ display });
	}
	function changeTemperature(value: number, commit: boolean) {
		update({ temperature: Math.min(6000, Math.max(0, value)), display: 'phase' }, commit);
	}
	useEffect(() => {
		function focusOut(event: FocusEvent) {
			const next = event.relatedTarget;
			if (!(
				next instanceof HTMLElement &&
				next.closest('[data-element], .preview-actions, .quick-mass-add')
			))
				setFocused(null);
		}
		function escape(event: KeyboardEvent) {
			if (configuration || event.defaultPrevented || event.key !== 'Escape') return;
			if (massSelection.length) {
				event.preventDefault();
				closeMass();
			} else if (selected) {
				event.preventDefault();
				unlock();
			}
		}
		window.addEventListener('focusout', focusOut);
		window.addEventListener('keydown', escape);
		return () => {
			window.removeEventListener('focusout', focusOut);
			window.removeEventListener('keydown', escape);
		};
	}, [configuration, massSelection, selected, closeMass, unlock]);
	const mobileAdd = (
		<button
			type="button"
			className="button quick-mass-add dock-add hidden w-42.5 flex-[0_0_170px] px-3 whitespace-nowrap max-lg:inline-flex max-lg:w-auto max-lg:min-w-0 max-lg:flex-1 max-lg:p-1.5 max-lg:text-xs"
			ref={mobileAddButton}
			aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
			onClick={(event) => addToMass(preview, event.currentTarget)}
		>
			<Icon name="plus" size={16} />
			Add {preview.symbol} to mass
		</button>
	);
	return (
		<>
			<div className="page-shell pt-6 pb-7.5 max-lg:pt-4">
				<p className="sr-only" role="status">
					{massAnnouncement}
				</p>
				<p className="text-muted" role="status" hidden={!linkNotice}>
					{linkNotice}
				</p>
				<div className="page-intro mb-4 items-center max-lg:mb-3 max-lg:flex-col max-lg:items-stretch max-lg:gap-3">
					<h1 className="page-heading max-lg:text-[clamp(22px,4vw,30px)]">The periodic table.</h1>
					<div className="flex flex-1 items-center justify-end gap-2.5">
						<ElementSearch onChoose={locate} />
						<div className="hidden max-lg:block">
							<LayoutSwitch value={mobileView} onChange={setMobileView} />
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
							value={display}
							onChange={(event) => changeDisplay(event.currentTarget.value as typeof display)}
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
							value="summary"
							onChange={(event) => {
								if (event.currentTarget.value)
									filterFamily(event.currentTarget.value as CategoryId);
								else reset();
								event.currentTarget.value = 'summary';
							}}
						>
							<option value="summary" disabled>
								{selectedFamilies.length === 0
									? 'All families'
									: `${selectedFamilies.length} ${selectedFamilies.length === 1 ? 'family' : 'families'} selected`}
							</option>
							<option value="">Reset filters</option>
							{categories.map((family) => (
								<option key={family.id} value={family.id}>
									{selectedFamilies.includes(family.id) ? '✓ ' : ''}
									{family.label}
								</option>
							))}
						</select>
					</div>
					<button
						type="button"
						className="button quick-mass-add w-42.5 flex-[0_0_170px] px-3 whitespace-nowrap max-lg:hidden"
						ref={massAddButton}
						aria-label={`Add ${preview.symbol} to mass, ${preview.name}`}
						title="Add the previewed element, or right-click any element tile"
						onClick={(event) => addToMass(preview, event.currentTarget)}
					>
						<Icon name="plus" size={17} />
						Add {preview.symbol} to mass
					</button>
					<TemperatureControls
						url={url}
						temperature={temperature}
						active={display === 'phase'}
						onChange={changeTemperature}
					/>
				</div>
				{trend && range && (
					<div className="heatmap-legend mt-2.5 flex flex-wrap items-center justify-end gap-x-4.5 gap-y-[5px] text-xs text-muted max-lg:justify-start max-lg:gap-x-3 max-lg:gap-y-[5px]">
						<span>
							{trend.label} · {trend.unit}
						</span>
						<span
							className="flex items-center gap-[5px]"
							style={{
								'--heatmap-color':
									display === 'electronAffinity' ? trend.color : 'var(--color-accent)'
							}}
						>
							{range.min}
							<i
								className="block h-2.5 w-20 rounded-xs border border-border [background:linear-gradient(90deg,var(--color-surface),color-mix(in_srgb,var(--heatmap-color)_30%,var(--color-surface)))]"
								aria-hidden="true"
							/>
							{range.max}
						</span>
						<span className="flex items-center gap-1.5 before:box-content before:h-3 before:w-3.5 before:border before:border-dashed before:border-muted before:content-[''] before:[background:repeating-linear-gradient(135deg,transparent_0_4px,var(--color-border)_4px_5px)]">
							Unknown
						</span>
					</div>
				)}
				<div className="mt-3 max-lg:mt-4">
					<PeriodicTable
						ref={table}
						mobileView={mobileView}
						label="Periodic table, horizontally scrollable on small screens"
						matched={matchedNumbers}
						selectedFamilies={selectedFamilies}
						onFamily={filterFamily}
						mobileContent={dockVisible}
						bounded={!!massResult}
						content={
							massResult ? (
								<MassAddition
									mobileAdd={mobileAdd}
									selection={massSelection}
									result={massResult}
									onUndo={undoMass}
									onClose={closeMass}
									embedded
								/>
							) : (
								<ElementPreview
									mobileAdd={mobileAdd}
									outside={!!selected && !matchedNumbers.has(selected.number)}
									onUnlock={selected ? () => unlock(true) : undefined}
									element={preview}
									display={display}
									temperature={temperature}
									onConfiguration={openConfiguration}
								/>
							)
						}
						tile={(element, tabIndex) => (
							<ElementTile
								tabIndex={tabIndex}
								element={element}
								selected={selected?.number === element.number}
								dimmed={!matchedNumbers.has(element.number)}
								display={display}
								temperature={temperature}
								onSelect={selectElement}
								onAdd={addToMass}
								onPreview={previewElement}
								onLeave={leaveElement}
							/>
						)}
					/>
				</div>
				<div className="mt-6 rounded-[9px] border border-border bg-surface px-5 pt-[17px] pb-[19px] max-lg:mt-5 max-lg:p-3.5">
					<div className="mb-[9px] flex min-h-11 items-center justify-between text-2xs text-ink">
						<span>Element families</span>
						{selectedFamilies.length > 0 ? (
							<button
								className="flex min-h-11 items-center gap-[5px] border-0 bg-transparent p-0 text-2xs text-accent"
								onClick={reset}
							>
								<Icon name="reset" size={13} />
								Reset filters
							</button>
						) : (
							<span className="text-muted max-lg:hidden">
								Select families to highlight; click again to deselect
							</span>
						)}
					</div>
					<div
						className="family-legend flex flex-wrap gap-x-4 gap-y-1 max-lg:gap-x-4 max-lg:gap-y-0"
						aria-label="Filter by element family"
					>
						{categories.map((family) => (
							<button
								key={family.id}
								className="group/family flex min-h-11 items-center gap-1.5 border-0 bg-transparent px-0.5 py-[5px] text-2xs font-medium text-(--family-color) transition-opacity hover:underline hover:underline-offset-4 hover:opacity-100 data-[muted=true]:opacity-50 motion-reduce:transition-none max-lg:text-xs"
								data-muted={selectedFamilies.length > 0 && !selectedFamilies.includes(family.id)}
								aria-pressed={selectedFamilies.includes(family.id)}
								onClick={() => filterFamily(family.id)}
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
			{configuration && (
				<ElectronConfigurationDialog
					element={configuration.element}
					trigger={configuration.trigger}
					onClose={() => setConfiguration(null)}
				/>
			)}
		</>
	);
}
