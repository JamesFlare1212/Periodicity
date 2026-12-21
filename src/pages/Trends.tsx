import { useLayoutEffect, useState } from 'react';
import Icon from '#lib/components/shared/Icon.js';
import TrendTable from '#lib/components/trends/TrendTable.js';
import TrendChart from '#lib/components/trends/TrendChart.js';
import {
	searchElements,
	getElement,
	availableTrends,
	formatTrendValue,
	getTrendValue,
	type Element,
	type TrendId
} from '#lib/data/elements.js';
import { trendsUrl, readTrendsView } from '#lib/app/view-state.js';
import { usePageState, useViewLink } from '#lib/app/use-view-link.js';

type TrendsView = ReturnType<typeof readTrendsView>;

function normalizeSelection(current: TrendsView) {
	const { view, element, period } = current;
	const allowed =
		element !== null &&
		view === 'chart' &&
		(period === 'all' || getElement(element)?.period === Number(period));
	return { ...current, element: allowed ? element : null };
}

function initialView(parameters: URLSearchParams) {
	return normalizeSelection(readTrendsView(parameters));
}
export default function Trends({ url }: { url: URL }) {
	const { write, notice: linkNotice } = useViewLink(url);
	const [current, setCurrent, latest] = usePageState(url, initialView);
	const { view, element: chartElement, period, property: selectedTrend } = current;
	const [query, setQuery] = useState('');
	useLayoutEffect(() => {
		if (view === 'chart') setQuery('');
	}, [view]);
	const views = [
		{ id: 'chart', label: 'Chart' },
		{ id: 'table', label: 'Data' }
	] as const;
	const definition = availableTrends.find((item) => item.id === selectedTrend)!;
	const filteredElements = searchElements(view === 'table' ? query : '').filter(
		(element) => period === 'all' || element.period === Number(period)
	);
	const knownElements = filteredElements.filter(
		(element) => getTrendValue(element, selectedTrend) !== null
	);
	const rankedElements = [...knownElements].sort(
		(a, b) => getTrendValue(a, selectedTrend)! - getTrendValue(b, selectedTrend)!
	);
	const minimumElement = rankedElements[0];
	const maximumElement = rankedElements.at(-1);
	function update(patch: Partial<TrendsView>) {
		const next = normalizeSelection({ ...latest.current, ...patch });

		setCurrent(next);

		void write(trendsUrl(location, next));
	}
	const extreme = (label: string, element: Element | undefined) => (
		<div className="last:border-l last:border-border last:pl-6 max-sm:last:pl-4">
			<span className="mb-2 block text-2xs text-muted">{label}</span>
			{element ? (
				<a
					className="flex min-h-9 flex-wrap items-baseline justify-between gap-x-3.5 gap-y-1.5 rounded-sm max-sm:block"
					href={`/element/${element.number}/`}
				>
					<strong className="text-sm font-medium max-sm:mb-[3px] max-sm:block max-sm:text-label">
						{element.name}
					</strong>
					<span className="font-display text-[19px] text-(--property-color) tabular-nums max-sm:text-lg">
						{formatTrendValue(element, selectedTrend)}{' '}
						<small className="font-sans text-[10px] text-muted">{definition.unit}</small>
					</span>
				</a>
			) : (
				<strong className="text-sm font-medium max-sm:mb-[3px] max-sm:block max-sm:text-label">
					No recorded values
				</strong>
			)}
		</div>
	);
	return (
		<div className="page-shell">
			<p className="text-muted" role="status" hidden={!linkNotice}>
				{linkNotice}
			</p>
			<div className="page-intro">
				<div>
					<h1 className="page-heading">Periodic trends</h1>
				</div>
				<a
					className="inline-flex min-h-11 items-center gap-[9px] rounded-sm text-label text-muted hover:text-ink max-sm:hidden"
					href="/"
				>
					<Icon name="table" size={18} /> Back to the table
				</a>
			</div>
			<div className="grid grid-cols-[232px_minmax(0,1fr)] items-start gap-8 max-xl:grid-cols-[205px_minmax(0,1fr)] max-xl:gap-6 max-[801px]:grid-cols-1 max-[801px]:gap-5">
				<aside className="pt-1.5 max-[801px]:pt-0" aria-label="Choose a periodic property">
					<h2 className="mb-4 ml-3 font-sans text-label font-medium text-muted max-[801px]:ml-0 max-sm:hidden">
						Choose a property
					</h2>
					<div className="grid gap-[5px] max-[801px]:grid-cols-3 max-[801px]:gap-2 max-sm:hidden">
						{availableTrends.map((trend) => (
							<button
								key={trend.id}
								className="group/property flex min-h-16.5 w-full items-center gap-3 rounded-lg border border-transparent bg-transparent p-[13px] text-left transition-colors hover:bg-surface aria-pressed:border-border aria-pressed:bg-surface motion-reduce:transition-none max-[801px]:min-h-15.5 max-[801px]:gap-[9px] max-[801px]:p-2.5"
								onClick={() => update({ property: trend.id })}
								aria-pressed={selectedTrend === trend.id}
								style={{ '--property-color': trend.color }}
							>
								<span className="h-[25px] w-[3px] shrink-0 rounded-xs bg-(--property-color)" />
								<span>
									<strong className="block text-sm font-medium text-muted group-aria-pressed/property:text-ink max-[801px]:text-xs">
										{trend.label}
									</strong>
									<small className="mt-[3px] block text-2xs text-muted">{trend.unit}</small>
								</span>
								{selectedTrend === trend.id && (
									<Icon
										className="ml-auto text-(--property-color) max-[801px]:hidden"
										name="check"
										size={16}
									/>
								)}
							</button>
						))}
					</div>
					<div className="hidden max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:items-center max-sm:gap-3.5">
						<label className="max-sm:text-label max-sm:text-muted" htmlFor="mobile-property">
							Property
						</label>
						<select
							className="max-sm:w-full max-sm:bg-raised max-sm:text-sm"
							id="mobile-property"
							value={selectedTrend}
							onChange={(event) => update({ property: event.currentTarget.value as TrendId })}
						>
							{availableTrends.map((trend) => (
								<option key={trend.id} value={trend.id}>
									{trend.label}
								</option>
							))}
						</select>
					</div>
					<p className="mt-[25px] px-[13px] py-0 text-xs leading-[1.8] text-muted max-[801px]:hidden">
						Each view uses the same reference data. Unavailable measurements stay separate from
						measured zeroes.
					</p>
				</aside>
				<section
					className="panel min-w-0 px-8 pt-[29px] pb-6.5 max-xl:p-6 max-sm:px-4 max-sm:py-5"
					aria-labelledby="selected-property"
					style={{ '--property-color': definition.color }}
				>
					<div className="flex items-start justify-between gap-6 max-xl:flex-col max-[801px]:flex-row max-sm:flex-col">
						<div className="min-w-0 flex-1">
							<h2
								className="text-[25px] tracking-[-0.6px] max-sm:text-[23px]"
								id="selected-property"
							>
								{definition.label}
							</h2>
							<div className="grid">
								{availableTrends.map((item) => (
									<p
										key={item.id}
										className="invisible mt-[9px] max-w-[60ch] text-label leading-[1.8] text-muted [grid-area:1_/_1] aria-[hidden=false]:visible max-sm:text-xs"
										aria-hidden={selectedTrend !== item.id}
									>
										{item.description}
									</p>
								))}
							</div>
						</div>
						<div
							className="view-switch flex shrink-0 rounded-lg border border-border bg-canvas p-1 max-xl:-mt-2 max-xl:self-end max-[801px]:mt-0 max-[801px]:self-start"
							aria-label="Visualization view"
						>
							{views.map((item) => (
								<button
									key={item.id}
									className="inline-flex min-h-11 items-center justify-center gap-[7px] rounded-[5px] px-2.5 py-2 text-xs text-muted aria-pressed:bg-raised aria-pressed:text-ink max-sm:px-3.5"
									onClick={() => update({ view: item.id })}
									aria-pressed={view === item.id}
								>
									<Icon name={item.id} size={16} />
									<span>{item.label}</span>
								</button>
							))}
						</div>
					</div>
					<div className="mt-6 mb-[15px] flex items-center justify-between gap-4 border-b border-border pb-4.5 max-sm:mt-5 max-sm:flex-wrap max-sm:gap-2.5 max-sm:pb-4">
						<div className="flex items-center gap-2.5">
							<label className="text-xs text-muted" htmlFor="period-filter">
								Show
							</label>
							<select
								className="min-h-11 bg-raised px-3 py-2 text-label"
								id="period-filter"
								value={period}
								onChange={(event) => update({ period: event.currentTarget.value })}
							>
								<option value="all">All periods</option>
								{[1, 2, 3, 4, 5, 6, 7].map((item) => (
									<option key={item} value={String(item)}>
										Period {item}
									</option>
								))}
							</select>
						</div>
						<span className="data-coverage text-xs text-muted max-sm:text-2xs">
							{knownElements.length} of {filteredElements.length} values recorded
						</span>
					</div>
					{view === 'chart' ? (
						<TrendChart
							trend={selectedTrend}
							items={filteredElements}
							active={chartElement}
							onSelect={(element) => update({ element })}
						/>
					) : (
						<TrendTable
							query={query}
							onQuery={setQuery}
							filteredElements={filteredElements}
							definition={definition}
							period={period}
						/>
					)}
					<div className="mt-[25px] grid grid-cols-2 gap-6 border-t border-border pt-[21px] max-sm:gap-4">
						{extreme('Lowest recorded', minimumElement)}
						{extreme('Highest recorded', maximumElement)}
					</div>
				</section>
			</div>
			<div className="mt-6.5 ml-66 flex max-w-[72ch] items-start gap-3 text-muted max-xl:ml-[229px] max-[801px]:ml-0">
				<Icon className="mt-px text-accent" name="flask" size={20} />
				<p className="text-xs leading-[1.8]">
					These are reference values, with measurement gaps and exceptions. Open an element to
					inspect its properties, or{' '}
					<a className="text-accent underline underline-offset-3" href="/compare/">
						compare elements side by side
					</a>
					.
				</p>
			</div>
		</div>
	);
}
