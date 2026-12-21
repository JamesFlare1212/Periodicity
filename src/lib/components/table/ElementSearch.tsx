import Icon from '#lib/components/shared/Icon.js';

export default function ElementSearch({ label = 'Find an element' }: { label?: string }) {
	const id = 'element-search';
	return (
		<div className="relative max-w-[370px] min-w-0 flex-1 max-lg:max-w-none">
			<label htmlFor={id} className="sr-only">
				{label}
			</label>
			<Icon
				className="pointer-events-none absolute top-1/2 left-[13px] -translate-y-1/2 text-muted max-[371px]:left-2"
				name="search"
				size={18}
			/>
			<input
				className="h-11.5 w-full min-w-0 pl-[39px] text-sm disabled:opacity-55 max-lg:text-base max-[371px]:pr-[3px] max-[371px]:pl-8"
				id={id}
				role="combobox"
				aria-autocomplete="list"
				aria-expanded="false"
				aria-controls={id + '-list'}
				placeholder="Name, symbol, #"
				type="text"
				autoComplete="off"
				spellCheck="false"
			/>
			<div
				className="results absolute top-[calc(100%_+_6px)] left-0 z-8 max-h-[min(300px,43dvh)] w-[max(100%,min(244px,78vw))] overflow-auto rounded-lg border border-border bg-surface p-1 shadow-[0_10px_26px_#0002]"
				hidden
			>
				<div id={id + '-list'} role="listbox" aria-label="Matching elements"></div>
				<template id="search-option">
					<button
						className="flex min-h-11 w-full items-center gap-2.5 rounded-[5px] border-0 bg-transparent px-2.5 py-2 text-sm hover:bg-raised aria-selected:bg-raised"
						type="button"
						role="option"
						tabIndex={-1}
					>
						<span className="min-w-[3ch] text-right text-xs text-muted tabular-nums"></span>
						<b className="min-w-[2.5ch] font-display text-lg leading-[normal] font-medium text-(--element-color)"></b>
						<span data-name="" />
					</button>
				</template>
				<template id="empty-search">
					<p
						className="flex min-h-11 w-full items-center gap-2.5 rounded-[5px] border-0 bg-transparent px-2.5 py-2 text-xs text-muted"
						role="status"
					>
						No matching elements
					</p>
				</template>
			</div>
		</div>
	);
}
