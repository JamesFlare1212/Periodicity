import { classes } from '#lib/components/shared/classes.js';
import Icon from '#lib/components/shared/Icon.js';
export default function TrendTable() {
	type SortKey = 'number' | 'name' | 'value';
	const row =
		'*:border-b *:border-border *:px-3 *:py-2 *:first:pl-0 *:last:pr-0 max-sm:*:px-[5px] max-sm:*:py-[7px]';
	const periodColumn = 'w-17.5 text-center text-muted max-sm:hidden';
	const valueColumn = 'value-column w-35 text-right max-sm:w-21 max-sm:text-xs';
	const sortableHeading = (key: SortKey, label: string, accessibleLabel?: string) => {
		return (
			<th
				scope="col"
				className={classes(
					key === 'value' ? valueColumn : 'text-left',
					key === 'number' && 'w-15 max-sm:w-11'
				)}
				aria-sort="none"
			>
				<button
					className="inline-flex min-h-11 items-center gap-[9px] px-0 py-[7px] text-xs max-[401px]:gap-[3px]"
					aria-label={accessibleLabel}
					data-sort={key}
				>
					{key === 'value' ? (
						<span className="grid gap-0.5 text-right">
							{label}
							<small className="text-2xs leading-tight"></small>
						</span>
					) : (
						label
					)}
					<span data-arrow="" className="w-[1em] shrink-0 text-center text-sm" aria-hidden="true">
						↕
					</span>
				</button>
			</th>
		);
	};
	return (
		<div className="contents">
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
						placeholder="Name, symbol, or atomic number"
						autoComplete="off"
					/>
				</div>
			</div>

			<a
				className="exact-match -mt-2.5 inline-flex min-h-11 items-center gap-2.5 text-label text-accent"
				hidden
			>
				<span data-match=""></span>
				<Icon name="arrow-right" size={15} />
			</a>
			<div className="border-t border-border">
				<table className="w-full table-fixed text-label">
					<caption className="sr-only" />
					<thead className="text-2xs text-muted">
						<tr className={classes(row, '*:font-normal')}>
							{sortableHeading('number', 'No.', 'Sort by atomic number')}
							{sortableHeading('name', 'Element')}
							<th scope="col" className={periodColumn}>
								Period
							</th>
							{sortableHeading('value', 'Value')}
						</tr>
					</thead>
					<tbody className="tabular-nums">
						<tr className={row}>
							<td className="number-cell text-muted"></td>
							<td>
								<a className="inline-flex min-h-11 max-w-full items-center gap-3 rounded-sm hover:text-accent max-sm:gap-2 max-sm:text-xs">
									<span className="grid size-9 shrink-0 place-items-center rounded-[5px] bg-(--element-bg) font-display text-lg text-(--element-color) max-sm:h-8.5 max-sm:w-7.5 max-sm:text-base max-[401px]:hidden"></span>
									<span className="min-w-0 wrap-anywhere"></span>
								</a>
							</td>
							<td className={periodColumn}></td>
							<td
								className={classes(
									valueColumn,
									'data-[unavailable=true]:text-xs data-[unavailable=true]:text-muted'
								)}
							></td>
						</tr>
					</tbody>
				</table>
				<p
					className="px-0 py-7 text-center text-label leading-[1.8] text-muted"
					role="status"
					hidden
				></p>
			</div>
			<div className="flex items-center justify-between gap-4 pt-[17px] max-[401px]:gap-1.5">
				<span className="text-xs text-muted" data-range="" />
				<div className="flex gap-2 max-[401px]:gap-[3px]">
					<button className="icon-button" data-offset="-1" aria-label="Previous page">
						<Icon name="arrow-left" size={18} />
					</button>
					<button className="icon-button" data-offset="1" aria-label="Next page">
						<Icon name="arrow-right" size={18} />
					</button>
				</div>
			</div>
		</div>
	);
}
