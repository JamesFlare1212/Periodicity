import { NavigationFragment } from '#lib/app/fragment.js';
import { Fragment, useContext } from 'react';
import { chartLayout } from './chart-layout.js';
import { classes } from '#lib/components/shared/classes.js';
import {
	elements,
	formatTrendValue,
	getTrendValue,
	trendDefinitions,
	type Element,
	type TrendId
} from '#lib/data/elements.js';

interface Props {
	trend?: TrendId;
	active?: number | null;
	items?: Element[];
	compact?: boolean;
}
export default function TrendChart({
	trend = 'ionizationEnergy',
	active = null,
	items = elements,
	compact = false
}: Props) {
	const fragment = useContext(NavigationFragment);
	const chartItems = [...items].sort((a, b) => a.number - b.number);
	const definition = trendDefinitions.find((item) => item.id === trend)!;
	const {
		width,
		height,
		left,
		right,
		top,
		bottom,
		firstNumber,
		lastNumber,
		x,
		y,
		ticks,
		xTicks,
		tickLabel,
		path
	} = chartLayout(chartItems, trend, compact);
	const selectedElement =
		fragment && compact
			? chartItems[0]
			: (chartItems.find((item) => item.number === active) ?? chartItems[0]);
	const selectedValue = selectedElement ? getTrendValue(selectedElement, trend) : null;
	return (
		<div
			className="trend-chart w-full min-w-0"
			data-property={trend}
			style={{ '--trend-color': definition.color }}
		>
			{selectedElement ? (
				<>
					<div
						className={classes(
							'flex min-h-15.5 items-center justify-between gap-4',
							!compact && 'mb-3'
						)}
						aria-live="polite"
						aria-atomic="true"
					>
						<a
							className="readout-element inline-flex min-w-0 items-center gap-3 rounded-md text-ink max-[481px]:gap-[9px]"
							href={`/element/${selectedElement.number}/`}
						>
							<span className="grid min-h-[45px] w-[43px] shrink-0 place-items-center rounded-md border border-border bg-raised font-display text-[23px] max-[481px]:min-h-10.5 max-[481px]:w-[37px] max-[481px]:text-[21px]">
								{selectedElement.symbol}
							</span>
							<span>
								<strong
									className={classes('block font-medium', compact ? 'text-sm' : 'text-[15px]')}
								>
									{selectedElement.name}
								</strong>
								<small className="block text-xs leading-[1.6] text-muted">
									Atomic number {selectedElement.number}
								</small>
							</span>
						</a>
						<div className="shrink-0 text-right">
							<strong
								data-reading=""
								className={classes(
									'font-display font-medium text-(--trend-color) tabular-nums',
									compact ? 'text-[21px]' : 'text-2xl max-[481px]:text-[21px]'
								)}
							>
								{formatTrendValue(selectedElement, trend)}
							</strong>
							<small className="block text-xs leading-[1.6] text-muted">
								{definition.unit || 'Pauling scale'}
							</small>
						</div>
					</div>
					<svg
						className="block overflow-visible"
						viewBox={`0 0 ${width} ${height}`}
						width="100%"
						height={height}
						role="group"
						aria-label={`${definition.label} by atomic number`}
					>
						<title>{`${definition.label} by atomic number`}</title>
						<g aria-hidden="true">
							{ticks.map((tick) => (
								<Fragment key={tick}>
									<line
										data-grid-line=""
										className="stroke-border stroke-1 [stroke-dasharray:3_5]"
										x1={left}
										x2={width - right}
										y1={y(tick)}
										y2={y(tick)}
									/>
									<text
										className="fill-muted font-sans text-2xs tabular-nums"
										data-tick-y=""
										x={left - 10}
										y={y(tick) + 4}
										textAnchor="end"
									>
										{tickLabel(tick)}
									</text>
								</Fragment>
							))}
							{xTicks.map((tick) => (
								<text
									key={tick}
									className="fill-muted font-sans text-2xs tabular-nums"
									data-tick-x=""
									x={x(tick)}
									y={height - 16}
									textAnchor={
										tick === firstNumber ? 'start' : tick === lastNumber ? 'end' : 'middle'
									}
								>
									{tick}
								</text>
							))}
							<path
								className="trend-path fill-none stroke-(--trend-color) stroke-[1.8] [stroke-linejoin:round]"
								d={fragment ? undefined : path}
							/>
							{!fragment &&
								chartItems.map((element) => {
									const value = getTrendValue(element, trend);
									if (value === null) return null;
									return (
										<circle
											key={element.number}
											className="data-point fill-(--trend-color)"
											cx={x(element.number)}
											cy={y(value)}
											r={compact ? 2 : 2.6}
										/>
									);
								})}
							<line
								data-guide=""
								className="stroke-muted stroke-1 [stroke-dasharray:4_4]"
								x1={x(selectedElement.number)}
								x2={x(selectedElement.number)}
								y1={top}
								y2={height - bottom}
							/>
							{!fragment && selectedValue !== null && (
								<>
									<circle
										data-ring=""
										className="fill-surface stroke-(--trend-color) stroke-[1.4]"
										cx={x(selectedElement.number)}
										cy={y(selectedValue)}
										r="8"
									/>
									<circle
										data-dot=""
										className="selected-point fill-(--trend-color)"
										cx={x(selectedElement.number)}
										cy={y(selectedValue)}
										r="4"
									/>
								</>
							)}
						</g>
						<rect
							className="chart-interaction cursor-crosshair touch-pan-y"
							x={left}
							y={top}
							width={width - left - right}
							height={height - top - bottom}
							fill="transparent"
							tabIndex={0}
							role="slider"
							aria-label="Explore elements by atomic number"
							aria-valuemin={firstNumber}
							aria-valuemax={lastNumber}
							aria-valuenow={selectedElement.number}
							aria-valuetext={`${selectedElement.name}, atomic number ${selectedElement.number}: ${formatTrendValue(selectedElement, trend)} ${selectedValue === null ? '' : definition.unit}`}
						/>
					</svg>
					<div className="flex justify-between gap-3 text-xs text-muted max-[481px]:text-2xs">
						<span>Atomic number</span>
						<span className="text-right">Gaps indicate unavailable data</span>
					</div>
					{!compact && (
						<div className="mt-5.5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 border-t border-border pt-4.5 max-[481px]:grid-cols-1 max-[481px]:gap-2">
							<label className="text-label text-muted" htmlFor={`chart-element-${trend}`}>
								Explore an element
							</label>
							<select
								className="w-full rounded-[7px] bg-raised px-3 py-2 text-sm"
								id={`chart-element-${trend}`}
								defaultValue={selectedElement.number}
							>
								{!fragment &&
									chartItems.map((element) => (
										<option key={element.number} value={element.number}>
											{element.number}. {element.name} ({element.symbol})
										</option>
									))}
							</select>
							<p className="col-span-full text-xs leading-[1.6] text-muted">
								Use the arrow keys on the chart, or choose an element to see its exact value.
							</p>
						</div>
					)}
				</>
			) : (
				<p className="px-4 py-12 text-center text-muted" role="status">
					No elements to display.
				</p>
			)}
		</div>
	);
}
