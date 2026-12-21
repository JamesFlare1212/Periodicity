import { useId, useState, type KeyboardEvent } from 'react';
import { categoryById, searchElements, type Element } from '#lib/data/elements.js';
import Icon from '#lib/components/shared/Icon.js';

export default function ElementSearch({
	onChoose,
	disabled = false,
	label = 'Find an element'
}: {
	onChoose: (element: Element) => void;
	disabled?: boolean;
	label?: string;
}) {
	const id = useId();
	const [query, setQuery] = useState('');
	const [index, setIndex] = useState(0);
	const [open, setOpen] = useState(false);
	const results = query.trim() ? searchElements(query).slice(0, 6) : [];
	const expanded = open && Boolean(query.trim());
	function choose(element: Element) {
		setOpen(false);
		setQuery('');
		setIndex(0);
		onChoose(element);
	}
	function handleKey(event: KeyboardEvent) {
		if (event.nativeEvent.isComposing) return;
		if (event.key === 'Escape' && query) {
			event.preventDefault();
			setOpen(false);
			setQuery('');
			return;
		}
		if (!results.length) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			choose(results[index] ?? results[0]);
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			setOpen(true);
			const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
			setIndex(next);
			document.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' });
		}
	}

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
				aria-expanded={expanded}
				aria-controls={id + '-list'}
				aria-activedescendant={expanded && results.length ? id + '-' + index : undefined}
				placeholder="Name, symbol, #"
				type="text"
				disabled={disabled}
				autoComplete="off"
				spellCheck="false"
				value={query}
				onInput={(event) => {
					setQuery(event.currentTarget.value);
					setOpen(true);
					setIndex(0);
				}}
				onFocus={() => setOpen(true)}
				onBlur={() => setOpen(false)}
				onKeyDown={handleKey}
			/>
			<div
				className="results absolute top-[calc(100%_+_6px)] left-0 z-8 max-h-[min(300px,43dvh)] w-[max(100%,min(244px,78vw))] overflow-auto rounded-lg border border-border bg-surface p-1 shadow-[0_10px_26px_#0002]"
				hidden={!expanded}
			>
				<div id={id + '-list'} role="listbox" aria-label="Matching elements">
					{results.map((item, i) => (
						<button
							key={item.number}
							className="flex min-h-11 w-full items-center gap-2.5 rounded-[5px] border-0 bg-transparent px-2.5 py-2 text-sm hover:bg-raised aria-selected:bg-raised"
							type="button"
							role="option"
							tabIndex={-1}
							id={id + '-' + i}
							aria-selected={index === i}
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => choose(item)}
						>
							<span className="min-w-[3ch] text-right text-xs text-muted tabular-nums">
								{item.number}
							</span>
							<b
								className="min-w-[2.5ch] font-display text-lg leading-[normal] font-medium text-(--element-color)"
								style={{ '--element-color': categoryById[item.category].color }}
							>
								{item.symbol}
							</b>
							{item.name}
						</button>
					))}
				</div>
				{expanded && !results.length && (
					<p
						className="flex min-h-11 w-full items-center gap-2.5 rounded-[5px] border-0 bg-transparent px-2.5 py-2 text-xs text-muted"
						role="status"
					>
						No matching elements
					</p>
				)}
			</div>
		</div>
	);
}
