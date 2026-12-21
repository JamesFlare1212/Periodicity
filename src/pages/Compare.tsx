import { useContext, useRef, useState, useLayoutEffect } from 'react';
import { flushSync } from 'react-dom';
import type { TableHandle } from '#lib/components/table/PeriodicTable.js';
import PropertyComparison from '#lib/components/compare/PropertyComparison.js';
import Icon from '#lib/components/shared/Icon.js';
import ElementSearch from '#lib/components/table/ElementSearch.js';
import { Comparison } from '#lib/app/comparison.js';
import PeriodicTablePicker from '#lib/components/table/PeriodicTablePicker.js';
import { categoryById, getElement, type Element } from '#lib/data/elements.js';
import { compareUrl, readCompareView } from '#lib/app/view-state.js';
import { usePageState, useViewLink } from '#lib/app/use-view-link.js';

function readSelection(parameters: URLSearchParams) {
	return readCompareView(parameters).elements.map((number) => getElement(number)!);
}
export default function Compare({ url }: { url: URL }) {
	const { remember } = useContext(Comparison);
	const [selected, setSelected] = usePageState(url, readSelection);
	const [pending, setPending] = useState(false);
	const busy = useRef(false);
	const picker = useRef<TableHandle>(null);
	const { notice, setNotice, write } = useViewLink(
		url,
		'The comparison could not be updated. Try again.'
	);
	useLayoutEffect(() => {
		remember(selected.map((element) => element.number));
	}, [selected, remember]);
	const presets = [
		{ name: 'Carbon’s group', elements: [6, 14, 32, 50] },
		{ name: 'Elements of life', elements: [1, 6, 7, 8] }
	];
	async function setSelection(next: Element[], message: string) {
		if (busy.current) return null;
		busy.current = true;
		setPending(true);
		try {
			const target = compareUrl(
				location,
				next.map((item) => item.number)
			);
			if (!(await write(target))) return null;
			flushSync(() => {
				setSelected(next);
				setNotice(message);
			});
			return target;
		} finally {
			busy.current = false;
			setPending(false);
		}
	}
	function selectionCount(count: number) {
		return `${count} ${count === 1 ? 'element' : 'elements'} selected.`;
	}
	function toggleElement(element: Element) {
		if (pending) return;
		if (selected.some((chosen) => chosen.number === element.number)) {
			const next = selected.filter((chosen) => chosen.number !== element.number);
			void setSelection(next, `Removed ${element.name}. ${selectionCount(next.length)}`);
		} else if (selected.length < 4) {
			void setSelection(
				[...selected, element],
				`Added ${element.name}. ${selectionCount(selected.length + 1)}`
			);
		} else {
			setNotice('Four elements selected. Remove an element to choose another.');
		}
	}
	async function removeElement(element: Element) {
		if (pending) return;
		const next = selected.filter((chosen) => chosen.number !== element.number);
		const applied = await setSelection(
			next,
			`Removed ${element.name}. ${selectionCount(next.length)}`
		);
		if (applied && location.href === applied.href) picker.current?.focusElement(element.number);
	}
	async function clearSelection() {
		if (pending) return;
		const applied = await setSelection(
			[],
			'Comparison cleared. Select elements from the periodic table.'
		);
		if (applied && location.href === applied.href) picker.current?.focusElement(1);
	}
	function addSearchMatch(element: Element) {
		if (selected.some((item) => item.number === element.number)) {
			setNotice(element.name + ' is already selected.');
			return;
		}
		toggleElement(element);
	}
	function preset(identifiers: number[]) {
		const next = identifiers.map((identifier) => getElement(identifier)!).filter(Boolean);
		void setSelection(next, `Comparing ${next.map((element) => element.name).join(', ')}.`);
	}

	return (
		<div className="page-shell compare-page pb-16">
			<header className="page-intro">
				<div>
					<h1 className="page-heading">Compare elements</h1>
					<p className="page-description">Compare up to four elements side by side.</p>
				</div>
			</header>
			<section
				className="selection-panel panel p-6 max-md:p-4 max-lg:[&_[data-element]]:scroll-mt-7.5"
				aria-labelledby="selection-heading"
			>
				<div className="mb-4 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-1.5">
					<h2 id="selection-heading" className="sr-only text-xl font-semibold tracking-[-0.03em]">
						Select elements
					</h2>
					<ElementSearch
						onChoose={addSearchMatch}
						disabled={selected.length >= 4}
						label="Add an element to comparison"
					/>
					<div className="flex items-center gap-4 max-sm:justify-between">
						<span className="text-sm whitespace-nowrap text-muted tabular-nums max-[441px]:text-xs">
							{selected.length} of 4 selected
						</span>
						<button
							className="min-h-11 rounded-[7px] border border-border bg-transparent px-3 py-0 text-label whitespace-nowrap text-muted enabled:hover:bg-raised enabled:hover:text-ink"
							type="button"
							disabled={pending || selected.length === 0}
							onClick={clearSelection}
						>
							Clear all
						</button>
					</div>
				</div>
				<div className="selection-tray max-lg:sticky max-lg:top-0 max-lg:z-3 max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:justify-between max-lg:gap-x-2 max-lg:gap-y-0.5 max-lg:border-b max-lg:border-border max-lg:bg-surface max-lg:px-0 max-lg:py-1.5">
					<div
						className="selected-elements flex min-h-11 flex-wrap items-center gap-2 max-lg:gap-[5px]"
						aria-label="Selected elements"
					>
						{selected.length > 0 ? (
							selected.map((element) => (
								<button
									key={element.number}
									type="button"
									className="selected-element inline-flex min-h-11 items-center gap-2.5 rounded-[7px] border border-[color-mix(in_srgb,var(--element-color)_34%,var(--color-border))] bg-(--element-bg) px-3 py-2 text-label text-ink enabled:hover:border-(--element-color) max-lg:gap-1 max-lg:px-[9px] max-lg:py-1.5"
									aria-label={`Remove ${element.name} from comparison`}
									onClick={() => removeElement(element)}
									disabled={pending}
									style={{
										'--element-color': categoryById[element.category].color,
										'--element-bg': categoryById[element.category].background
									}}
								>
									<strong className="font-display text-xl leading-none font-medium text-(--element-color) max-lg:text-[17px]">
										{element.symbol}
									</strong>
									<span className="max-lg:hidden">{element.name}</span>
									<Icon className="text-muted" name="close" size={14} />
								</button>
							))
						) : (
							<p className="text-sm leading-normal text-muted">
								Search or select an element below.
							</p>
						)}
					</div>
					{selected.length > 0 && (
						<a
							className="hidden max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:gap-1 max-lg:text-label max-lg:text-accent"
							href="#properties-heading"
						>
							View comparison · {selected.length}/4
							<Icon name="chevron-down" size={15} />
						</a>
					)}
				</div>
				<p
					className="mt-3 mb-5 min-h-[21px] text-label leading-[1.6] text-muted"
					id="selection-instructions"
				>
					{selected.length >= 4
						? 'Remove an element to choose another.'
						: 'Select an element again to remove it.'}
				</p>
				<PeriodicTablePicker
					ref={picker}
					selected={selected}
					pending={pending}
					descriptionId="selection-instructions"
					comparisonHref="#properties-heading"
					onSelect={toggleElement}
				/>
				<div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 border-t border-border pt-3 max-xl:block">
					<p className="text-label leading-[1.6] text-muted">
						Your selection is saved in this page’s link.
					</p>
					<div
						className="flex flex-wrap items-center gap-2 text-label max-xl:mt-[5px]"
						aria-label="Suggested comparisons"
					>
						<span className="text-muted">Try</span>
						{presets.map((item) => (
							<button
								key={item.name}
								className="min-h-11 rounded-md px-2.5 py-0 text-accent hover:bg-raised"
								type="button"
								onClick={() => preset(item.elements)}
								disabled={pending}
							>
								{item.name}
							</button>
						))}
					</div>
				</div>
				<p className="sr-only" role="status">
					{notice}
				</p>
			</section>
			{selected.length > 0 && <PropertyComparison selected={selected} />}
		</div>
	);
}
