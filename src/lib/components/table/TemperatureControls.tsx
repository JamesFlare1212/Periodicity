import { useLayoutEffect, useRef, useEffectEvent } from 'react';
import { elements, getPhaseAtTemperature } from '#lib/data/elements.js';
import { usePageState } from '#lib/app/use-view-link.js';
import { VIEW_DEFAULTS } from '#lib/app/view-state.js';
import Icon from '#lib/components/shared/Icon.js';

type TemperatureDraft =
	{ source: 'input'; value: string } | { source: 'slider'; value: number } | null;

export default function TemperatureControls({
	url,
	temperature,
	active,
	onChange
}: {
	url: URL;
	temperature: number;
	active: boolean;
	onChange: (value: number, commit: boolean) => void;
}) {
	const DEFAULT_TEMPERATURE = VIEW_DEFAULTS.explore.temperature;
	const range = useRef<HTMLInputElement>(null);
	const [draft, setDraft, latestDraft] = usePageState<TemperatureDraft>(url, () => null);
	function commitRange() {
		const pending = latestDraft.current;
		if (pending?.source !== 'slider') return;
		setDraft(null);
		onChange(pending.value, true);
	}
	const finishChange = useEffectEvent(commitRange);
	useLayoutEffect(() => {
		const slider = range.current!;
		const finish = () => finishChange();
		slider.addEventListener('change', finish);
		return () => slider.removeEventListener('change', finish);
	}, []);
	function commitInput(input: HTMLInputElement) {
		if (latestDraft.current?.source !== 'input') return;
		const value = Number.isFinite(input.valueAsNumber)
			? Math.min(6000, Math.max(0, input.valueAsNumber))
			: temperature;
		setDraft(null);
		input.value = String(value);
		if (value !== temperature) onChange(value, true);
	}
	const phaseCounts = elements.reduce(
		(counts, element) => {
			counts[getPhaseAtTemperature(element, temperature)]++;
			return counts;
		},
		{ solid: 0, liquid: 0, gas: 0, unknown: 0 }
	);

	return (
		<div
			className="ml-auto grid min-w-0 flex-1 grid-cols-[minmax(240px,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-1 aria-hidden:invisible max-[1311px]:grid-cols-1 max-lg:col-span-full max-lg:m-0 max-lg:p-0 max-lg:aria-hidden:hidden"
			inert={!active}
			aria-hidden={!active}
		>
			<div className="flex min-w-0 items-center gap-2 max-[401px]:grid max-[401px]:grid-cols-[minmax(0,1fr)_auto_auto] max-[401px]:gap-x-2 max-[401px]:gap-y-0">
				<label
					className="text-xs whitespace-nowrap max-[401px]:col-span-full"
					htmlFor="temperature-range"
				>
					Temperature
				</label>
				<input
					className="w-30 max-w-60 min-w-17.5 flex-1 border-0 p-0 accent-accent max-[401px]:w-full max-[401px]:min-w-0"
					id="temperature-range"
					ref={range}
					type="range"
					min="0"
					max="6000"
					step="any"
					value={temperature}
					aria-valuetext={`${temperature} kelvin`}
					onInput={(event) => {
						const value = Math.round(event.currentTarget.valueAsNumber);
						event.currentTarget.value = String(value);
						setDraft({ source: 'slider', value });
						onChange(value, false);
					}}
					onKeyDown={(event) => {
						const direction = ['ArrowLeft', 'ArrowDown'].includes(event.key)
							? -1
							: ['ArrowRight', 'ArrowUp'].includes(event.key)
								? 1
								: 0;
						if (direction) {
							event.preventDefault();
							setDraft(null);
							onChange(Math.round(temperature + direction), true);
						}
					}}
					onPointerCancel={commitRange}
					onBlur={commitRange}
				/>
				<div className="relative shrink-0">
					<label
						className="sr-only text-xs whitespace-nowrap max-[401px]:col-span-full"
						htmlFor="temperature-value"
					>
						Temperature in kelvin
					</label>
					<input
						className="w-30.5 pr-7 pl-2 text-label tabular-nums max-lg:text-base [&::-webkit-inner-spin-button]:h-[revert] [&::-webkit-inner-spin-button]:cursor-pointer [&::-webkit-inner-spin-button]:opacity-100"
						id="temperature-value"
						inputMode="decimal"
						onKeyDown={(event) => {
							if (event.key === 'Enter') commitInput(event.currentTarget);
						}}
						onBlur={(event) => commitInput(event.currentTarget)}
						type="number"
						min="0"
						max="6000"
						step="any"
						value={draft?.source === 'input' ? draft.value : temperature}
						onInput={(event) => {
							const value = event.currentTarget.valueAsNumber;
							setDraft({ source: 'input', value: event.currentTarget.value });
							if (Number.isFinite(value) && value >= 0 && value <= 6000) onChange(value, true);
						}}
					/>
					<span
						className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted"
						aria-hidden="true"
					>
						K
					</span>
				</div>
				<button
					type="button"
					className="icon-button temperature-reset shrink-0 text-ink"
					aria-label={`Reset temperature to ${DEFAULT_TEMPERATURE} K`}
					title={`Reset temperature to ${DEFAULT_TEMPERATURE} K`}
					onClick={() => {
						setDraft(null);
						onChange(DEFAULT_TEMPERATURE, true);
					}}
				>
					<Icon name="reset" size={17} />
				</button>
			</div>
			<div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs max-lg:gap-x-2.5 max-lg:gap-y-1 max-lg:text-2xs">
				{['solid', 'liquid', 'gas', 'unknown'].map((state) => (
					<span
						key={state}
						className="flex items-center gap-1.5 whitespace-nowrap text-(--phase-color) capitalize"
						style={{ '--phase-color': `var(--color-phase-${state})` }}
					>
						<i className="h-[5px] w-[5px] rounded-full bg-current" />
						{state}{' '}
						<b className="min-w-[3ch] font-normal tabular-nums">
							{phaseCounts[state as keyof typeof phaseCounts]}
						</b>
					</span>
				))}
			</div>
			<span className="col-span-full text-2xs text-muted" id="phase-description">
				Estimated at {temperature} K under ordinary pressure
			</span>
		</div>
	);
}
