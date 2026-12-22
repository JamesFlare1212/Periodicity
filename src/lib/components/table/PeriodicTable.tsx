import { NavigationFragment } from '#lib/app/fragment.js';
import { Fragment, useContext, type ReactNode } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import { categoryById, elements, type CategoryId } from '#lib/data/catalog.js';
import { scrollRegion } from '#lib/components/shared/focus.js';
import { gridStyle, dockStyle, scrollStyle } from './table-style.js';
import Icon from '#lib/components/shared/Icon.js';
import ElementButton from './ElementButton.js';

export default function PeriodicTable({
	selection,
	children
}: {
	selection?: readonly number[];
	children: ReactNode;
}) {
	const fragment = useContext(NavigationFragment);
	const picker = !!selection;
	const label = picker
		? 'Periodic table element selection'
		: 'Periodic table, horizontally scrollable on small screens';
	const series: {
		category: CategoryId;
		label: string;
		range: string;
		row: number;
		labelRow: number;
	}[] = [
		{ category: 'lanthanide', label: 'Lanthanides', range: '57–71', row: 7, labelRow: 10 },
		{ category: 'actinide', label: 'Actinides', range: '89–103', row: 8, labelRow: 11 }
	];
	const axisLabel = classes(
		'flex items-center justify-center text-[10px] text-muted tabular-nums',
		'max-lg:hidden'
	);
	const seriesSlot = classes(
		'col-start-4 row-start-(--row) flex min-w-0 flex-col items-center justify-center gap-[7px] rounded-[5px] border border-dashed border-border bg-transparent text-[10px] text-(--series-color)',
		'max-lg:hidden'
	);

	return (
		<div
			className={classes(
				'periodic-table relative [--tile-width:calc((100%_-_14px_-_18_*_var(--table-gap))_/_18)] max-lg:[--cell:83px] max-lg:[--table-gap:5px]',
				picker
					? '[--cell:clamp(60px,5vw,70px)] [--detached-gap:10px] [--label-height:20px] [--table-gap:4px]'
					: '[--cell:clamp(73px,6.1vw_-_3px,83px)] [--detached-gap:13px] [--label-height:23px] [--table-gap:5px]'
			)}
		>
			<div className={dockStyle(picker)}>{children}</div>
			<div className={scrollStyle(true)} {...scrollRegion(label, false)}>
				<div className={gridStyle(picker, true)}>
					{Array.from({ length: 18 }, (_, index) => index + 1).map((group) => (
						<span
							key={group}
							className={classes(axisLabel, 'col-start-(--column) row-start-1')}
							style={{ '--column': group + 1 }}
						>
							{group}
						</span>
					))}
					{Array.from({ length: 7 }, (_, index) => index + 1).map((period) => (
						<span
							key={period}
							className={classes(axisLabel, 'col-start-1 row-start-(--row)')}
							style={{ '--row': period + 1 }}
						>
							{period}
						</span>
					))}
					{fragment ? (
						<template id="tile-template">
							<ElementButton element={elements[0]} selection={selection} />
						</template>
					) : (
						elements.map((element) => (
							<ElementButton key={element.number} element={element} selection={selection} />
						))
					)}
					{series.map((family) => (
						<Fragment key={family.category}>
							{!picker ? (
								<button
									className={classes(seriesSlot, 'px-0.5 whitespace-nowrap hover:border-current')}
									data-family={family.category}
									aria-label={
										'Filter ' +
										family.label.toLowerCase() +
										', elements ' +
										family.range.replace('–', ' to ')
									}
									aria-pressed="false"
									style={{
										'--row': family.row,
										'--series-color': categoryById[family.category].color
									}}
								>
									<span>{family.range}</span>
									<Icon name="chevron-down" size={16} />
								</button>
							) : (
								<span
									className={seriesSlot}
									style={{
										'--row': family.row,
										'--series-color': categoryById[family.category].color
									}}
								>
									{family.range}
									<Icon name="chevron-down" size={14} />
								</span>
							)}
							<span
								className={classes(
									'col-start-2 col-end-4 row-start-(--row) self-center justify-self-end pr-2.5 text-[10px] text-muted',
									'max-lg:hidden'
								)}
								style={{ '--row': family.labelRow }}
							>
								{family.label}
							</span>
						</Fragment>
					))}
				</div>
			</div>
		</div>
	);
}
