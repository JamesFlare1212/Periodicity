import { useState, useLayoutEffect } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import Icon from '#lib/components/shared/Icon.js';
import {
	categoryById,
	formatTrendValue,
	getElement,
	getTrendValue,
	type Element,
	type TrendDefinition
} from '#lib/data/elements.js';

export default function TrendTable({
	query,
	onQuery,
	filteredElements,
	definition,
	period
}: {
	query: string;
	onQuery: (query: string) => void;
	filteredElements: Element[];
	definition: TrendDefinition;
	period: string;
}) {
	const exact = getElement(query);
	const selectedTrend = definition.id;
	const pageSize = 24;
	type SortKey = 'number' | 'name' | 'value';
	const row =
		'*:border-b *:border-border *:px-3 *:py-2 *:first:pl-0 *:last:pr-0 max-sm:*:px-[5px] max-sm:*:py-[7px]';
	const periodColumn = 'w-17.5 text-center text-muted max-sm:hidden';
	const valueColumn = 'value-column w-35 text-right max-sm:w-21 max-sm:text-xs';
	const [pageIndex, setPageIndex] = useState(0);
	const [sortKey, setSortKey] = useState<SortKey>('number');
	const [sortDirection, setSortDirection] = useState<'ascending' | 'descending'>('ascending');

	const direction = sortDirection === 'ascending' ? 1 : -1;
	const sortedElements = [...filteredElements].sort((a, b) => {
		if (sortKey === 'number') return (a.number - b.number) * direction;
		if (sortKey === 'name') return a.name.localeCompare(b.name) * direction;
		const aValue = getTrendValue(a, selectedTrend);
		const bValue = getTrendValue(b, selectedTrend);
		if (aValue === null && bValue === null) return a.number - b.number;
		if (aValue === null) return 1;
		if (bValue === null) return -1;
		return (aValue - bValue) * direction || a.number - b.number;
	});

	const totalPages = Math.max(1, Math.ceil(sortedElements.length / pageSize));
	const visibleElements = sortedElements.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
	function sortBy(key: SortKey) {
		setSortKey(key);
		const descending = sortKey === key ? sortDirection === 'ascending' : key === 'value';
		setSortDirection(descending ? 'descending' : 'ascending');
		setPageIndex(0);
	}
	useLayoutEffect(() => {
		setPageIndex(0);
	}, [query, period, selectedTrend]);
	const sortableHeading = (key: SortKey, label: string, accessibleLabel?: string) => {
		const sorted = sortKey === key;
		return (
			<th
				scope="col"
				className={classes(
					key === 'value' ? valueColumn : 'text-left',
					key === 'number' && 'w-15 max-sm:w-11'
				)}
				aria-sort={sorted ? sortDirection : 'none'}
			>
				<button
					className="inline-flex min-h-11 items-center gap-[9px] px-0 py-[7px] text-xs max-[401px]:gap-[3px]"
					aria-label={accessibleLabel}
					onClick={() => sortBy(key)}
				>
					{key === 'value' ? (
						<span className="grid gap-0.5 text-right">
							{label}
							<small className="text-2xs leading-tight">{definition.unit}</small>
						</span>
					) : (
						label
					)}
					<span className="w-[1em] shrink-0 text-center text-sm" aria-hidden="true">
						{sorted ? (sortDirection === 'ascending' ? '↑' : '↓') : '↕'}
					</span>
				</button>
			</th>
		);
	};
	return (
		<>
			<div className="my-[17px]">
				<label className="mb-2 block text-xs text-muted" htmlFor="trend-search">
					Find an element
				</label>
				<div className="relative">
					<Icon className="absolute top-[13px] left-[13px] text-muted" name="search" size={18} />
					<input
						className="w-full bg-raised pl-10 text-sm"
						id="trend-search"
						type="search"
						value={query}
						onInput={(event) => {
							onQuery(event.currentTarget.value);
						}}
						placeholder="Name, symbol, or atomic number"
						autoComplete="off"
					/>
				</div>
			</div>
			{exact && filteredElements.length > 1 && filteredElements.includes(exact) && (
				<a
					className="exact-match -mt-2.5 inline-flex min-h-11 items-center gap-2.5 text-label text-accent"
					href={`/element/${exact.number}/`}
				>
					Exact match · {exact.symbol} · {exact.name}
					<Icon name="arrow-right" size={15} />
				</a>
			)}
			<div className="border-t border-border">
				<table className="w-full table-fixed text-label">
					<caption className="sr-only">
						{definition.label} in {definition.unit} for{' '}
						{period === 'all' ? 'all periods' : `period ${period}`}. Activate a column heading to
						sort.
					</caption>
					<thead className="text-2xs text-muted">
						<tr className={classes(row, '*:font-normal')}>
							{sortableHeading('number', 'No.', 'Sort by atomic number')}
							{sortableHeading('name', 'Element')}
							<th scope="col" className={periodColumn}>
								Period
							</th>
							{sortableHeading('value', 'Value', `Sort by ${definition.label}`)}
						</tr>
					</thead>
					<tbody className="tabular-nums">
						{visibleElements.map((element) => (
							<tr key={element.number} className={row}>
								<td className="number-cell text-muted">{element.number}</td>
								<td>
									<a
										className="inline-flex min-h-11 max-w-full items-center gap-3 rounded-sm hover:text-accent max-sm:gap-2 max-sm:text-xs"
										href={`/element/${element.number}/`}
									>
										<span
											className="grid size-9 shrink-0 place-items-center rounded-[5px] bg-(--element-bg) font-display text-lg text-(--element-color) max-sm:h-8.5 max-sm:w-7.5 max-sm:text-base max-[401px]:hidden"
											style={{
												'--element-color': categoryById[element.category].color,
												'--element-bg': categoryById[element.category].background
											}}
										>
											{element.symbol}
										</span>
										<span className="min-w-0 wrap-anywhere">{element.name}</span>
									</a>
								</td>
								<td className={periodColumn}>{element.period}</td>
								<td
									className={classes(
										valueColumn,
										'data-[unavailable=true]:text-xs data-[unavailable=true]:text-muted'
									)}
									data-unavailable={getTrendValue(element, selectedTrend) === null}
								>
									{formatTrendValue(element, selectedTrend)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
				{visibleElements.length === 0 && (
					<p className="px-0 py-7 text-center text-label leading-[1.8] text-muted" role="status">
						No elements match “{query}”. Try a name, symbol, or atomic number.
					</p>
				)}
			</div>
			<div className="flex items-center justify-between gap-4 pt-[17px] max-[401px]:gap-1.5">
				<span className="text-xs text-muted">
					{sortedElements.length
						? `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, sortedElements.length)} of ${sortedElements.length} elements`
						: '0 elements'}
				</span>
				<div className="flex gap-2 max-[401px]:gap-[3px]">
					<button
						className="icon-button"
						aria-label="Previous page"
						disabled={pageIndex === 0}
						onClick={() => setPageIndex((page) => page - 1)}
					>
						<Icon name="arrow-left" size={18} />
					</button>
					<button
						className="icon-button"
						aria-label="Next page"
						disabled={pageIndex >= totalPages - 1}
						onClick={() => setPageIndex((page) => page + 1)}
					>
						<Icon name="arrow-right" size={18} />
					</button>
				</div>
			</div>
		</>
	);
}
