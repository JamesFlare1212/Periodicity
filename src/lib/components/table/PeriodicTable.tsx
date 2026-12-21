import {
	Fragment,
	useImperativeHandle,
	useLayoutEffect,
	useState,
	useRef,
	type Ref,
	type ReactNode,
	type KeyboardEvent
} from 'react';
import { classes } from '#lib/components/shared/classes.js';
import { categoryById, elements, type Element, type CategoryId } from '#lib/data/elements.js';
import { getElementNeighbor } from './element-navigation.js';
import { isFocusAvailable, restoreFocus, scrollRegion } from '#lib/components/shared/focus.js';
import Icon from '#lib/components/shared/Icon.js';

export interface TableHandle {
	focusElement: (number: number) => void;
	revealElement: (number: number) => void;
}

export default function PeriodicTable({
	ref,
	mobileView = 'grid',
	variant = 'explore',
	label,
	tile,
	content,
	mobileContent = false,
	bounded = false,
	matched,
	selectedFamilies = [],
	onFamily
}: {
	ref?: Ref<TableHandle>;
	mobileView?: 'grid' | 'table';
	variant?: 'explore' | 'picker';
	label: string;
	tile: (element: Element, tabIndex: number) => ReactNode;
	content?: ReactNode;
	mobileContent?: boolean;
	bounded?: boolean;
	matched?: Set<number>;
	selectedFamilies?: CategoryId[];
	onFamily?: (category: CategoryId) => void;
}) {
	const gridRef = useRef<HTMLDivElement>(null);
	const dock = useRef<HTMLDivElement>(null);
	const [narrow, setNarrow] = useState(false);
	const [rovingNumber, setRovingNumber] = useState(1);
	useLayoutEffect(() => {
		const media = matchMedia('(max-width: 1000px)');
		const changed = () => setNarrow(media.matches);
		changed();
		media.addEventListener('change', changed);
		return () => media.removeEventListener('change', changed);
	}, []);
	const gridMode = narrow && mobileView === 'grid';
	const tabStop =
		gridMode && matched && !matched.has(rovingNumber)
			? elements.find((item) => matched.has(item.number))?.number
			: rovingNumber;
	function revealElement(number: number) {
		requestAnimationFrame(() => {
			const target = gridRef.current?.querySelector<HTMLButtonElement>(
				'[data-element="' + number + '"]'
			);
			if (!target || !isFocusAvailable(target)) return;
			const rect = target.getBoundingClientRect();
			const panel = dock.current;
			const bottom =
				narrow && panel?.classList.contains('mobile-visible')
					? panel.getBoundingClientRect().top
					: innerHeight;
			if (rect.bottom > bottom - 6 || rect.top < 6)
				target.scrollIntoView({ block: 'center', inline: 'nearest' });
		});
	}
	const owner = useRef<HTMLElement | null>(null);
	useLayoutEffect(() => {
		const grid = gridRef.current!;
		const observer = new ResizeObserver(() => {
			if (!owner.current || isFocusAvailable(owner.current) || !document.hasFocus()) return;
			const active = document.activeElement;
			if (active !== document.body && active && !grid.contains(active)) {
				owner.current = null;
				return;
			}
			const number = Number(owner.current.dataset.element);
			const available = Array.from(
				grid.querySelectorAll<HTMLButtonElement>('button[data-element]')
			).filter(isFocusAvailable);
			const nearest = available.reduce<HTMLElement | null>(
				(best, item) =>
					!best ||
					Math.abs(Number(item.dataset.element) - number) <
						Math.abs(Number(best.dataset.element) - number)
						? item
						: best,
				null
			);
			restoreFocus(nearest, grid.parentElement, { preventScroll: false });
			if (!nearest) owner.current = null;
		});
		observer.observe(grid);
		return () => observer.disconnect();
	}, []);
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
	useImperativeHandle(ref, () => ({ focusElement, revealElement }));
	function focusElement(number: number) {
		gridRef.current?.querySelector<HTMLButtonElement>('[data-element="' + number + '"]')?.focus();
	}
	function navigate(event: KeyboardEvent, element: Element) {
		if (event.defaultPrevented) return;
		const { gridTemplateColumns } = getComputedStyle(gridRef.current!);
		const layout = gridMode ? 'grid' : 'table';
		const candidates =
			layout === 'grid' && matched ? elements.filter((item) => matched.has(item.number)) : elements;
		const next = getElementNeighbor(candidates, element, event.key, {
			layout,
			columns: gridTemplateColumns.split(' ').length,
			horizontal: variant === 'explore' ? 'atomic' : 'spatial',
			wholeTable: event.ctrlKey || (variant === 'explore' && layout === 'table')
		});
		if (next) {
			event.preventDefault();
			focusElement(next.number);
		}
	}
	const picker = variant === 'picker';
	const mobileGrid = mobileView === 'grid';
	const axisLabel = classes(
		'flex items-center justify-center text-[10px] text-muted tabular-nums',
		mobileGrid && 'max-lg:hidden'
	);
	const seriesSlot = classes(
		'col-start-4 row-start-(--row) flex min-w-0 flex-col items-center justify-center gap-[7px] rounded-[5px] border border-dashed border-border bg-transparent text-[10px] text-(--series-color)',
		mobileGrid && 'max-lg:hidden'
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
			{content && (
				<div
					ref={dock}
					className={classes(
						'table-content absolute top-[calc(var(--label-height)_+_var(--table-gap))] left-[calc(14px_+_3_*_var(--table-gap)_+_2_*_var(--tile-width))] z-1 h-[calc(3_*_var(--cell)_+_2_*_var(--table-gap))] w-[calc(10_*_var(--tile-width)_+_9_*_var(--table-gap))]',
						picker
							? 'content-center px-6 py-4 lg:grid'
							: bounded
								? 'rounded-xl border border-border bg-surface'
								: 'px-3 pt-px pb-1.5',
						mobileContent
							? 'mobile-visible max-lg:fixed max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:z-5 max-lg:h-auto max-lg:max-h-[min(50dvh,360px)] max-lg:w-auto max-lg:overflow-auto max-lg:overscroll-contain max-lg:rounded-t-xl max-lg:rounded-b-none max-lg:border max-lg:border-border max-lg:bg-surface max-lg:p-0 max-lg:pb-[env(safe-area-inset-bottom)] max-lg:shadow-[0_-6px_24px_#0002]'
							: 'max-lg:hidden'
					)}
				>
					{content}
				</div>
			)}
			<div
				className={classes(
					'table-scroll -m-[5px] overflow-x-auto rounded-[5px] p-[5px]',
					!mobileGrid &&
						'max-lg:[scrollbar-color:var(--color-border)_var(--color-surface)] max-lg:pb-3'
				)}
				{...scrollRegion(label, narrow && !mobileGrid)}
			>
				<div
					className={classes(
						'periodic-grid grid grid-cols-[14px_repeat(18,minmax(0,1fr))] grid-rows-[var(--label-height)_repeat(7,var(--cell))_var(--detached-gap)_repeat(2,var(--cell))] gap-(--table-gap)',
						picker && 'lg:min-w-[900px]',
						mobileGrid
							? 'max-lg:auto-rows-[91px] max-lg:grid-cols-6 max-lg:grid-rows-none max-lg:gap-[7px] max-lg:*:col-auto max-lg:*:row-auto max-sm:grid-cols-4'
							: 'max-lg:w-[1120px]'
					)}
					ref={gridRef}
					onFocus={(event) => {
						const target = event.target;
						owner.current = target instanceof HTMLElement && target.dataset.element ? target : null;
						if (owner.current) {
							const number = Number(owner.current.dataset.element);
							setRovingNumber(number);
							if (narrow && variant === 'explore') revealElement(number);
						}
					}}
					onBlur={(event) => {
						const next = event.relatedTarget;
						if (next instanceof Node && event.currentTarget.contains(next)) return;
						if (isFocusAvailable(owner.current) || (next && next !== document.body))
							owner.current = null;
					}}
				>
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
					{elements.map((element) => (
						<div
							key={element.number}
							className={classes(
								'tile-position',
								mobileGrid && matched && !matched.has(element.number) && 'max-lg:hidden'
							)}
							onKeyDown={(event) => navigate(event, element)}
							role="presentation"
							style={{ '--column': element.xpos + 1, '--row': element.ypos + 1 }}
						>
							{tile(element, tabStop === element.number ? 0 : -1)}
						</div>
					))}
					{series.map((family) => (
						<Fragment key={family.category}>
							{onFamily ? (
								<button
									className={classes(seriesSlot, 'px-0.5 whitespace-nowrap hover:border-current')}
									onClick={() => onFamily?.(family.category)}
									aria-label={
										'Filter ' +
										family.label.toLowerCase() +
										', elements ' +
										family.range.replace('–', ' to ')
									}
									aria-pressed={selectedFamilies.includes(family.category)}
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
									mobileGrid && 'max-lg:hidden'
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
