import Icon from '#lib/components/shared/Icon.js';
import FormulaDisplay from './FormulaDisplay.js';
import type { MolarMassResult } from '#lib/chemistry/formula.js';

import { massFormat, countFormat } from './presentation.js';
export default function MassResult({ result }: { result: MolarMassResult }) {
	return (
		<>
			<div className="mass-result col-start-2 row-start-1 row-end-3 flex min-w-0 flex-col justify-center border-l border-border bg-raised p-8.5 max-xl:p-6.5 max-md:col-auto max-md:row-auto max-md:border-y max-md:border-l-0 max-md:p-4.5">
				<div className="flex items-center justify-between gap-3 text-label text-muted max-xl:flex-wrap max-md:flex-nowrap max-md:text-xs">
					<span>Calculated molar mass</span>
					<span
						className="flex min-w-29 items-center justify-center gap-[5px] rounded-[20px] border border-accent/22 bg-accent/8 px-[9px] py-[5px] text-2xs whitespace-nowrap text-accent data-[draft=true]:border-border data-[draft=true]:bg-transparent data-[draft=true]:text-muted"
						data-draft="false"
					>
						<Icon name="check" size={14} /> <span data-label="">Calculated</span>
					</span>
				</div>
				<div
					className="result-formula mt-10.5 mb-4.5 font-display text-[clamp(38px,4.5vw,64px)] leading-[1.2] font-medium tracking-[-0.04em] wrap-anywhere text-accent max-md:mt-3.5 max-md:mb-1.5 max-md:text-3xl"
					aria-label={`Formula ${result.formula}`}
				>
					<FormulaDisplay formula={result.formula} />
				</div>
				<div className="mass-value flex flex-wrap items-baseline gap-2.5">
					<strong className="min-w-0 font-display text-[clamp(36px,4vw,55px)] leading-[1.15] font-medium tracking-[-0.055em] wrap-anywhere tabular-nums max-md:text-[clamp(32px,9vw,44px)]">
						{massFormat.format(result.totalMass)}
					</strong>
					<span className="text-lg text-muted">g/mol</span>
				</div>
				<div className="mt-7.5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-6 text-label text-muted max-md:mt-3 max-md:pt-3">
					<span>
						<strong data-atoms="" className="font-medium text-ink">
							{countFormat.format(result.totalAtoms)}
						</strong>{' '}
						<span data-atom-label="">{result.totalAtoms === 1 ? 'atom' : 'atoms'}</span> in the
						formula
					</span>
					<span>
						<strong data-elements="" className="font-medium text-ink">
							{result.composition.length}
						</strong>{' '}
						<span data-element-label="">
							{result.composition.length === 1 ? 'element' : 'elements'}
						</span>
					</span>
				</div>

				<p className="mt-3 min-h-[3.2em] text-xs leading-[1.6] text-accent" data-edited="" hidden>
					Formula changed. Select Calculate to update this result.
				</p>
				<p
					data-calculated=""
					className="mt-3 min-h-[3.2em] text-xs leading-[1.6] text-muted max-md:hidden"
				>
					The mass of one mole of this formula’s atoms.
				</p>
			</div>
			<template id="calculation-error">
				{' '}
				<div className="mass-result col-start-2 row-start-1 row-end-3 flex min-w-0 flex-col justify-center border-l border-border bg-raised p-8.5 max-xl:p-6.5 max-md:col-auto max-md:row-auto max-md:border-y max-md:border-l-0 max-md:p-4.5">
					<div className="px-0 py-7.5 text-center text-muted max-md:px-0 max-md:py-1">
						<Icon className="mb-4 inline align-baseline max-md:hidden" name="flask" size={40} />
						<h3 className="text-xl font-medium text-ink">Check your formula</h3>
						<p className="mx-auto mt-3 max-w-[32ch] text-sm leading-[1.7]">
							Correct the highlighted field or choose an example to calculate its molar mass.
						</p>
					</div>
				</div>
			</template>
		</>
	);
}
