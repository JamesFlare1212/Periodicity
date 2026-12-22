import type { CategoryId } from '#lib/data/types.js';
import { classes } from '#lib/components/shared/classes.js';

export function gridStyle(picker: boolean, mobileGrid: boolean) {
	return classes(
		'periodic-grid grid grid-cols-[14px_repeat(18,minmax(0,1fr))] grid-rows-[var(--label-height)_repeat(7,var(--cell))_var(--detached-gap)_repeat(2,var(--cell))] gap-(--table-gap)',
		picker && 'lg:min-w-[900px]',
		mobileGrid
			? 'max-lg:auto-rows-[91px] max-lg:grid-cols-6 max-lg:grid-rows-none max-lg:gap-[7px] max-lg:*:col-auto max-lg:*:row-auto max-sm:grid-cols-4'
			: 'max-lg:w-[1120px]'
	);
}

export function scrollStyle(mobileGrid: boolean) {
	return classes(
		'table-scroll -m-[5px] overflow-x-auto rounded-[5px] p-[5px]',
		!mobileGrid && 'max-lg:[scrollbar-color:var(--color-border)_var(--color-surface)] max-lg:pb-3'
	);
}

export function dockStyle(picker: boolean, mobileContent = false, bounded = false) {
	return classes(
		'table-content absolute top-[calc(var(--label-height)_+_var(--table-gap))] left-[calc(14px_+_3_*_var(--table-gap)_+_2_*_var(--tile-width))] z-1 h-[calc(3_*_var(--cell)_+_2_*_var(--table-gap))] w-[calc(10_*_var(--tile-width)_+_9_*_var(--table-gap))]',
		picker
			? 'content-center px-6 py-4 lg:grid'
			: bounded
				? 'rounded-xl border border-border bg-surface'
				: 'px-3 pt-px pb-1.5',
		mobileContent
			? 'mobile-visible max-lg:fixed max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:z-5 max-lg:h-auto max-lg:max-h-[min(50dvh,360px)] max-lg:w-auto max-lg:overflow-auto max-lg:overscroll-contain max-lg:rounded-t-xl max-lg:rounded-b-none max-lg:border max-lg:border-border max-lg:bg-surface max-lg:p-0 max-lg:pb-[env(safe-area-inset-bottom)] max-lg:shadow-[0_-6px_24px_#0002]'
			: 'max-lg:hidden'
	);
}

const colors: Record<CategoryId, string> = {
	'alkali-metal': 'family-alkali-metal',
	'alkaline-earth-metal': 'family-alkaline-earth-metal',
	'transition-metal': 'family-transition-metal',
	'post-transition-metal': 'family-post-transition-metal',
	metalloid: 'family-metalloid',
	nonmetal: 'family-nonmetal',
	halogen: 'family-halogen',
	'noble-gas': 'family-noble-gas',
	lanthanide: 'family-lanthanide',
	actinide: 'family-actinide'
};

export function tileStyle(category: CategoryId, picker: boolean) {
	return classes('element-tile', colors[category], picker ? 'pb-1' : 'pb-0.5');
}

export function tileNameStyle(name: string, picker: boolean) {
	return classes(
		'tile-name',
		picker ? 'mt-0.5 lg:text-[9px]' : 'mt-[3px]',
		name.length > 9 ? 'tile-longest' : name.length > 7 && 'tile-long'
	);
}
