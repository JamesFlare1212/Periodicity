import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useViewLink } from '#lib/app/use-view-link.js';
import Icon from '#lib/components/shared/Icon.js';
import FormulaDisplay from '#lib/components/calculator/FormulaDisplay.js';
import CompositionTable from '#lib/components/calculator/CompositionTable.js';
import CalculatorForm from '#lib/components/calculator/CalculatorForm.js';
import MassResult from '#lib/components/calculator/MassResult.js';
import masses from '#lib/data/generated/masses.generated.json' with { type: 'json' };
import { calculatorUrl, readCalculatorView } from '#lib/app/view-state.js';

import { FormulaError, calculateMolarMass, normalizeFormula } from '#lib/chemistry/formula.js';

const massFormat = new Intl.NumberFormat('en-US', {
	minimumFractionDigits: 3,
	maximumFractionDigits: 3
});
const countFormat = new Intl.NumberFormat('en-US');
const examples = [
	{ formula: 'H2O', name: 'Water' },
	{ formula: 'C6H12O6', name: 'Glucose' },
	{ formula: 'Ca(OH)2', name: 'Calcium hydroxide' },
	{ formula: 'CuSO4·5H2O', name: 'Copper sulfate pentahydrate' }
];
function compute(value: string) {
	try {
		const result = calculateMolarMass(value, masses);
		return { result, issue: null, error: '' };
	} catch (cause) {
		return {
			result: null,
			issue: cause instanceof FormulaError ? cause : null,
			error:
				cause instanceof Error
					? cause.message
					: 'This formula could not be calculated. Check the element symbols and counts.'
		};
	}
}

export default function Calculator({ url }: { url: URL }) {
	const initial = readCalculatorView(url.searchParams).formula;
	const lastLinkedFormula = useRef(initial);
	const [formula, setFormula] = useState(initial);
	const [{ result, error }, setCalculation] = useState(() => compute(formula));
	const entry = useRef<HTMLInputElement>(null);
	const summary = useRef<HTMLDivElement>(null);
	const { write, invalidate, notice: linkNotice } = useViewLink(url);
	useLayoutEffect(() => {
		if (initial === lastLinkedFormula.current) return;
		lastLinkedFormula.current = initial;
		setFormula(initial);
		setCalculation(compute(initial));
	}, [url, initial]);
	const isChanged =
		result !== null && normalizeFormula(formula).replace(/\s+/g, '') !== result.formula;
	const notice = result
		? `${result.formula}: ${massFormat.format(result.totalMass)} grams per mole, ${result.totalAtoms} atoms in the formula.`
		: '';

	function edit(value: string) {
		invalidate();
		setFormula(value);
	}
	function calculate(value = entry.current?.value ?? formula) {
		invalidate();
		const next = compute(value);
		flushSync(() => {
			setFormula(value);
			setCalculation(next);
		});
		if (!next.result) {
			const input = entry.current;
			input?.focus();
			if (next.issue) {
				const start = value.length - value.trimStart().length + next.issue.position;
				input?.setSelectionRange(start, start + next.issue.length);
			}
			return;
		}
		const linked = next.result.formula;
		void write(calculatorUrl(location, linked)).then((saved) => {
			if (!saved || lastLinkedFormula.current === linked) return;
			lastLinkedFormula.current = linked;
			setFormula((draft) => (draft === value ? linked : draft));
		});
		const target = summary.current;
		if (target && matchMedia('(max-width:760px)').matches) {
			const rect = target.getBoundingClientRect();
			if (rect.bottom > innerHeight || rect.top < 0) target.scrollIntoView({ block: 'center' });
		}
	}
	return (
		<div className="page-shell pb-16">
			<p className="text-muted" role="status" hidden={!linkNotice}>
				{linkNotice}
			</p>
			<header className="mb-8 flex items-start justify-between gap-5 max-md:mb-4 max-[441px]:flex-col max-[441px]:gap-4">
				<div>
					<h1 className="page-heading max-md:text-2xl">Molar mass calculator</h1>
					<p className="mt-2.5 text-[15px] leading-[1.6] text-muted max-md:hidden">
						From a chemical formula to every atom’s contribution.
					</p>
				</div>
				<a className="button mt-1 shrink-0 max-md:hidden" href="/">
					<Icon name="table" size={18} /> Periodic table
				</a>
			</header>
			<section
				className="panel grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] overflow-hidden max-xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] max-md:grid-cols-1"
				aria-label="Calculate molar mass"
			>
				<CalculatorForm
					ref={entry}
					formula={formula}
					error={error}
					onSubmit={calculate}
					onEdit={edit}
				/>
				<MassResult
					ref={summary}
					result={result}
					isChanged={isChanged}
					massFormat={massFormat}
					countFormat={countFormat}
				/>
				<div className="min-w-0 px-8.5 pt-7 pb-8.5 max-md:p-4.5">
					<span className="mb-3 block text-label text-muted">Try a formula</span>
					<div className="grid grid-cols-2 gap-2.5 max-[441px]:gap-2">
						{examples.map((example) => (
							<button
								key={example.formula}
								className="flex min-h-19 cursor-pointer flex-col items-start justify-center gap-1.5 rounded-lg border border-border bg-canvas px-4 py-3 text-left text-ink transition-colors hover:border-accent hover:bg-raised data-[active=true]:border-[color-mix(in_srgb,var(--color-accent)_65%,var(--color-border))] data-[active=true]:bg-[color-mix(in_srgb,var(--color-accent)_7%,var(--color-canvas))] motion-reduce:transition-none max-[441px]:min-h-20 max-[441px]:p-3"
								type="button"
								onClick={() => calculate(example.formula)}
								aria-label={`Calculate ${example.name}, ${example.formula}`}
								data-active={result?.formula === example.formula && !isChanged}
							>
								<span
									className="max-w-full font-display text-xl font-medium wrap-anywhere max-[441px]:text-lg"
									aria-hidden="true"
								>
									<FormulaDisplay formula={example.formula} />
								</span>
								<span className="text-xs leading-normal wrap-anywhere text-muted">
									{example.name}
								</span>
							</button>
						))}
					</div>
				</div>
			</section>
			<p className="sr-only" role="status">
				{notice}
			</p>
			{result && (
				<CompositionTable result={result} massFormat={massFormat} countFormat={countFormat} />
			)}
			<section
				className="mt-9 grid grid-cols-2 gap-16 border-t border-border px-1 pt-7.5 pb-0 max-md:mt-7 max-md:grid-cols-1 max-md:gap-6"
				aria-labelledby="how-it-works-heading"
			>
				<div>
					<h2 className="text-lg font-semibold tracking-[-0.03em]" id="how-it-works-heading">
						How the calculation works
					</h2>
					<p className="mt-3 max-w-[60ch] text-label leading-[1.8] text-muted">
						Multiply each element’s atomic mass by its atom count, then add the contributions. Group
						counts apply to every atom inside the group.
					</p>
				</div>
				<div>
					<span className="mb-2 block text-label text-muted">Molar mass</span>
					<strong className="font-display text-[21px] font-medium max-[441px]:text-[19px]">
						Σ (atomic mass × atom count)
					</strong>
					<p className="mt-3 max-w-[60ch] text-label leading-[1.8] text-muted">
						Values use this atlas’s atomic masses and are rounded only for display. Representative
						isotope masses are used where an element has no stable isotopes.
					</p>
				</div>
			</section>
		</div>
	);
}
