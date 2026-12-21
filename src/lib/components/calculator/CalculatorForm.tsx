import Icon from '#lib/components/shared/Icon.js';
import type { Ref } from 'react';

export default function CalculatorForm({
	ref,
	formula,
	error,
	onSubmit,
	onEdit
}: {
	ref: Ref<HTMLInputElement>;
	formula: string;
	error: string;
	onSubmit: () => void;
	onEdit: (value: string) => void;
}) {
	return (
		<div className="min-w-0 p-8.5 pb-0 max-xl:px-6.5 max-xl:pt-6.5 max-xl:pb-0 max-md:p-4.5">
			<div className="mb-7.5 flex items-start gap-4 max-md:hidden">
				<span className="flex h-12 flex-[0_0_48px] items-center justify-center rounded-xl bg-raised text-accent">
					<Icon name="flask" size={24} />
				</span>
				<div>
					<h2 className="text-xl font-semibold tracking-[-0.03em]" id="formula-heading">
						Start with a formula
					</h2>
					<p className="mt-2 max-w-[44ch] text-sm leading-[1.6] text-muted">
						Element symbols are case-sensitive.
					</p>
				</div>
			</div>
			<form
				className="formula-form"
				onSubmit={(event) => {
					event.preventDefault();
					onSubmit();
				}}
			>
				<label className="mb-2.5 block text-sm font-medium" htmlFor="chemical-formula">
					Chemical formula
				</label>
				<div className="formula-entry flex gap-2.5 max-xl:flex-wrap max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto]">
					<input
						className="h-14.5 w-full min-w-0 rounded-lg border border-border bg-canvas px-4.5 py-0 font-display text-2xl font-medium text-ink placeholder:text-xl placeholder:font-normal placeholder:text-muted aria-invalid:border-danger max-md:h-12 max-md:px-2.5 max-md:py-0 max-md:text-xl"
						id="chemical-formula"
						name="formula"
						type="text"
						ref={ref}
						value={formula}
						onInput={(event) => onEdit(event.currentTarget.value)}
						aria-invalid={error ? 'true' : undefined}
						aria-describedby={error ? 'formula-help formula-error' : 'formula-help'}
						placeholder="e.g. Ca(OH)2"
						spellCheck="false"
						autoCapitalize="off"
						autoComplete="off"
					/>
					<button
						className="button button-primary min-h-14.5 shrink-0 gap-2.5 max-xl:min-h-12 max-md:px-3"
						type="submit"
					>
						Calculate <Icon className="max-md:hidden" name="arrow-right" size={18} />
					</button>
				</div>
				<p
					id="formula-help"
					className="mt-3 max-w-[65ch] text-label leading-[1.7] text-muted max-md:text-xs max-md:leading-normal"
				>
					Use Ca(OH)2 for groups or CuSO4·5H2O for hydrates. Counts must be positive whole numbers.
				</p>
				{error && (
					<p
						id="formula-error"
						className="mt-3 text-sm leading-[1.6] wrap-anywhere text-danger"
						role="alert"
					>
						{error}
					</p>
				)}
			</form>
		</div>
	);
}
