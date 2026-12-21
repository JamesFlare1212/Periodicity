import {
	Fragment,
	useLayoutEffect,
	useState,
	useRef,
	useMemo,
	type KeyboardEvent,
	type MouseEvent,
	type PointerEvent
} from 'react';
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
	onSelect?: (number: number) => void;
}
export default function TrendChart({
	trend = 'ionizationEnergy',
	active = null,
	items = elements,
	onSelect,
	compact = false
}: Props) {
	const chartRef = useRef<HTMLDivElement>(null);
	const [clientWidth, setClientWidth] = useState(0);
	const [hoveredNumber, setHoveredNumber] = useState<number | null>(null);
	const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
	const chartItems = useMemo(() => [...items].sort((a, b) => a.number - b.number), [items]);
	useLayoutEffect(() => {
		const node = chartRef.current!;
		const measure = () => setClientWidth(node.clientWidth);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(node);
		return () => observer.disconnect();
	}, []);
	const definition = trendDefinitions.find((item) => item.id === trend)!;
	const width = Math.max(290, clientWidth || 840);
	const height = compact ? 248 : 330;
	const left = width < 450 ? 47 : 60;
	const right = 15;
	const top = 18;
	const bottom = 38;
	const firstNumber = chartItems[0]?.number ?? 1;
	const lastNumber = chartItems.at(-1)?.number ?? 118;
	const selectedElement =
		chartItems.find((item) => item.number === (hoveredNumber ?? selectedNumber ?? active)) ??
		chartItems[0] ??
		null;
	const selectedValue = selectedElement ? getTrendValue(selectedElement, trend) : null;
	const values = chartItems
		.map((element) => getTrendValue(element, trend))
		.filter((value): value is number => value !== null);
	const minimum = Math.min(0, ...values);
	const maximum = Math.max(0, ...values) > minimum ? Math.max(0, ...values) : minimum + 1;
	const range = maximum - minimum;
	const ticks = Array.from({ length: 5 }, (_, index) => minimum + (range * index) / 4);

	const count = width < 500 ? 4 : 6;
	const xTicks = [
		...new Set(
			Array.from({ length: count }, (_, index) =>
				Math.round(firstNumber + ((lastNumber - firstNumber) * index) / (count - 1))
			)
		)
	];
	function chartPath() {
		let result = '';
		let previousNumber: number | null = null;
		for (const element of chartItems) {
			const value = getTrendValue(element, trend);
			if (value === null) {
				previousNumber = null;
				continue;
			}
			result += `${previousNumber === element.number - 1 ? 'L' : 'M'}${x(element.number).toFixed(2)},${y(value).toFixed(2)} `;
			previousNumber = element.number;
		}
		return result;
	}
	const path = chartPath();
	useLayoutEffect(() => {
		setHoveredNumber(null);
		setSelectedNumber(null);
	}, [active, trend]);
	useLayoutEffect(() => {
		if (hoveredNumber !== null && !chartItems.some((item) => item.number === hoveredNumber))
			setHoveredNumber(null);
		if (selectedNumber !== null && !chartItems.some((item) => item.number === selectedNumber))
			setSelectedNumber(null);
	}, [chartItems, hoveredNumber, selectedNumber]);
	function x(number: number) {
		return (
			left +
			((number - firstNumber) / Math.max(1, lastNumber - firstNumber)) * (width - left - right)
		);
	}
	function y(value: number) {
		return top + (1 - (value - minimum) / range) * (height - top - bottom);
	}
	const magnitude = Math.max(Math.abs(minimum), Math.abs(maximum));
	const tickFormatter = useMemo(
		() =>
			new Intl.NumberFormat('en', {
				maximumFractionDigits: magnitude < 0.01 ? 1 : magnitude < 10 ? 2 : 0,
				notation:
					magnitude > 0 && magnitude < 0.01
						? 'scientific'
						: magnitude >= 10000
							? 'compact'
							: 'standard'
			}),
		[magnitude]
	);
	function tickLabel(value: number) {
		return value === 0 ? '0' : tickFormatter.format(value);
	}
	function select(number: number) {
		setHoveredNumber(null);
		if (onSelect) onSelect(number);
		else setSelectedNumber(number);
	}
	function selectFromPointer(event: MouseEvent<SVGRectElement>) {
		const target = event.currentTarget;
		const svg = target.ownerSVGElement;
		if (!svg) return;
		const bounds = svg.getBoundingClientRect();
		const pointerX = ((event.clientX - bounds.left) / bounds.width) * width;
		const atomicNumber =
			firstNumber + ((pointerX - left) / (width - left - right)) * (lastNumber - firstNumber);
		const nearest = chartItems.reduce(
			(best, element) =>
				Math.abs(element.number - atomicNumber) < Math.abs(best.number - atomicNumber)
					? element
					: best,
			chartItems[0]
		);
		if (!nearest) return;
		if (event.type === 'click') select(nearest.number);
		else setHoveredNumber(nearest.number);
	}
	function handlePointer(event: PointerEvent<SVGRectElement>) {
		if (event.pointerType === 'mouse' || event.buttons === 1) selectFromPointer(event);
	}
	function handleKey(event: KeyboardEvent) {
		if (!selectedElement) return;
		const index = chartItems.findIndex((element) => element.number === selectedElement.number);
		let next: number;
		if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
			next = Math.min(chartItems.length - 1, index + 1);
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(0, index - 1);
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = chartItems.length - 1;
		else return;
		event.preventDefault();
		if (chartItems[next]) select(chartItems[next].number);
	}

	return (
		<div
			className="trend-chart w-full min-w-0"
			ref={chartRef}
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
										className="stroke-border stroke-1 [stroke-dasharray:3_5]"
										x1={left}
										x2={width - right}
										y1={y(tick)}
										y2={y(tick)}
									/>
									<text
										className="fill-muted font-sans text-2xs tabular-nums"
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
								d={path}
							/>
							{chartItems.map((element) => {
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
								className="stroke-muted stroke-1 [stroke-dasharray:4_4]"
								x1={x(selectedElement.number)}
								x2={x(selectedElement.number)}
								y1={top}
								y2={height - bottom}
							/>
							{selectedValue !== null && (
								<>
									<circle
										className="fill-surface stroke-(--trend-color) stroke-[1.4]"
										cx={x(selectedElement.number)}
										cy={y(selectedValue)}
										r="8"
									/>
									<circle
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
							onPointerMove={handlePointer}
							onPointerLeave={() => setHoveredNumber(null)}
							onPointerCancel={() => setHoveredNumber(null)}
							onClick={selectFromPointer}
							onKeyDown={handleKey}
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
								value={selectedElement.number}
								onChange={(event) => select(Number(event.currentTarget.value))}
							>
								{chartItems.map((element) => (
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
