import Icon from '#lib/components/shared/Icon.js';
import FormulaDisplay from '#lib/components/calculator/FormulaDisplay.js';
import CompositionTable from '#lib/components/calculator/CompositionTable.js';
import CalculatorForm from '#lib/components/calculator/CalculatorForm.js';
import MassResult from '#lib/components/calculator/MassResult.js';
import { masses } from '#lib/data/masses.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import { calculateMolarMass } from '#lib/chemistry/formula.js';
import { calculationNotice } from '#lib/components/calculator/presentation.js';
const examples = [
	{ formula: 'H2O', name: 'Water' },
	{ formula: 'C6H12O6', name: 'Glucose' },
	{ formula: 'Ca(OH)2', name: 'Calcium hydroxide' },
	{ formula: 'CuSO4·5H2O', name: 'Copper sulfate pentahydrate' }
];
export default function Calculator() {
	const formula = VIEW_DEFAULTS.calculator.formula;
	const result = calculateMolarMass(formula, masses);
	return (
		<div className="page-shell pb-16">
			<p className="text-muted" role="status" data-link-notice="" hidden></p>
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
				<CalculatorForm formula={formula} />
				<MassResult result={result} />
				<div className="min-w-0 px-8.5 pt-7 pb-8.5 max-md:p-4.5">
					<span className="mb-3 block text-label text-muted">Try a formula</span>
					<div className="grid grid-cols-2 gap-2.5 max-[441px]:gap-2">
						{examples.map((example) => (
							<button
								key={example.formula}
								className="flex min-h-19 cursor-pointer flex-col items-start justify-center gap-1.5 rounded-lg border border-border bg-canvas px-4 py-3 text-left text-ink transition-colors hover:border-accent hover:bg-raised data-[active=true]:border-[color-mix(in_srgb,var(--color-accent)_65%,var(--color-border))] data-[active=true]:bg-[color-mix(in_srgb,var(--color-accent)_7%,var(--color-canvas))] motion-reduce:transition-none max-[441px]:min-h-20 max-[441px]:p-3"
								type="button"
								data-example={example.formula}
								aria-label={`Calculate ${example.name}, ${example.formula}`}
								data-active={result.formula === example.formula}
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
			<p data-result-notice="" className="sr-only" role="status">
				{calculationNotice(result)}
			</p>
			<CompositionTable result={result} />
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
