import type { ReactNode } from 'react';
import type { ExploreDisplay } from '#lib/app/view-state.js';
import { categoryById, type Element } from '#lib/data/elements.js';
import { getElementDisplay, phaseReading } from './element-display.js';
import Atom from '#lib/components/configuration/Atom.js';
import ElectronConfiguration from '#lib/components/configuration/ElectronConfiguration.js';
import Icon from '#lib/components/shared/Icon.js';

export default function ElementPreview({
	element,
	display = 'families',
	temperature = 298.15,
	onConfiguration,
	mobileAdd,
	outside = false,
	onUnlock
}: {
	element: Element;
	display?: ExploreDisplay;
	temperature?: number;
	mobileAdd: ReactNode;
	outside?: boolean;
	onUnlock?: () => void;
	onConfiguration?: (element: Element, trigger: HTMLButtonElement) => void;
}) {
	const category = categoryById[element.category];
	const phase = phaseReading(element, temperature);
	const presentation = getElementDisplay(element, display, temperature);
	const description = element.summary
		.split(/(?<=\.)\s+/)
		.slice(0, 2)
		.join(' ');

	return (
		<div
			className="preview grid h-full grid-cols-[99px_minmax(0,1fr)_124px] items-center gap-5.5 py-4.5 pr-4.5 pl-2 max-2xl:grid-cols-[99px_minmax(0,1fr)] max-[1201px]:grid-cols-[85px_minmax(0,1fr)] max-[1201px]:gap-4.5 max-[1201px]:py-2 max-lg:relative max-lg:h-auto max-lg:grid-cols-[60px_minmax(0,1fr)] max-lg:gap-x-3 max-lg:gap-y-1.5 max-lg:px-4 max-lg:py-3 max-[361px]:px-2.5"
			style={{
				'--element-color': presentation.color,
				'--element-background': presentation.background,
				'--family-color': category.color
			}}
		>
			<div
				className="flex h-31.5 w-[99px] flex-col self-center rounded-lg border border-(--element-color)/35 bg-(--element-background) px-[11px] py-[9px] text-(--element-color) data-[unknown=true]:border-dashed max-[1201px]:h-28 max-[1201px]:w-[85px] max-lg:row-start-1 max-lg:row-end-3 max-lg:h-auto max-lg:w-15 max-lg:self-start max-lg:px-1.5 max-lg:py-1"
				data-unknown={presentation.unknown}
			>
				<span className="text-label max-lg:text-[10px]">{element.number}</span>
				<span className="mt-[5px] mb-2 text-center font-display text-[62px] leading-none font-medium tracking-[-0.06em] max-[1201px]:text-[52px] max-lg:my-px max-lg:text-3xl">
					{element.symbol}
				</span>
				<span className="text-center text-xs tabular-nums max-lg:text-[10px]">
					{element.atomicMass} u
				</span>
			</div>
			<div className="max-lg:contents">
				{onUnlock && (
					<button
						className="icon-button absolute top-0 right-0 border-0 bg-transparent text-muted hover:bg-raised hover:text-ink max-lg:top-1 max-lg:right-1.5"
						type="button"
						aria-label={`Unlock ${element.name} preview`}
						title="Unlock preview (Esc)"
						onClick={onUnlock}
					>
						<Icon name="close" size={17} />
					</button>
				)}
				<div className="preview-name flex flex-wrap items-baseline gap-3 pr-7 max-lg:gap-x-[9px] max-lg:gap-y-0.5 max-lg:pr-8 lg:max-[1181px]:gap-x-[9px] lg:max-[1181px]:gap-y-[3px]">
					<h2 className="text-[27px] tracking-[-0.04em] max-[1201px]:text-2xl max-lg:text-xl max-lg:wrap-anywhere">
						{element.name}
					</h2>
					<span className="flex items-center gap-[5px] text-2xs text-(--family-color) max-[361px]:hidden">
						<i className="h-[5px] w-[5px] rounded-full bg-current" />
						{category.label}
					</span>
					{outside && <span className="text-2xs text-danger">Outside filter</span>}
				</div>
				<p className="mt-[9px] line-clamp-2 min-h-[3.1em] overflow-hidden text-xs leading-[1.55] text-muted max-lg:hidden lg:max-[1181px]:line-clamp-1 lg:max-[1181px]:min-h-[1.55em]">
					{description}
				</p>
				<div className="preview-properties my-3 flex flex-wrap gap-x-4 gap-y-2.5 text-[10px] text-muted max-[1201px]:gap-x-3 max-[1201px]:gap-y-2.5 max-lg:m-0 max-lg:items-center max-lg:gap-x-3.5 max-lg:gap-y-1.5 lg:max-[1181px]:mx-0 lg:max-[1181px]:my-2 lg:max-[1181px]:gap-x-[9px] lg:max-[1181px]:gap-y-1.5">
					{display !== 'families' && (
						<span className="active-property flex flex-col gap-[3px] max-lg:gap-0">
							<b
								className="text-xs font-semibold text-ink tabular-nums data-[phase=true]:capitalize"
								data-phase={display === 'phase'}
							>
								{presentation.value}
								{presentation.unit && (
									<>
										{' '}
										<span className="text-[10px] font-normal max-lg:gap-0">
											{presentation.unit}
										</span>
									</>
								)}
							</b>{' '}
							{presentation.label}
						</span>
					)}
					<span className="flex flex-col gap-[3px] max-lg:hidden max-lg:gap-0">
						<b className="text-xs font-normal text-ink">
							<ElectronConfiguration configuration={element.electronConfiguration} />
						</b>
						Electron configuration
					</span>
					{display !== 'phase' && (
						<span className="flex flex-col gap-[3px] max-lg:gap-0">
							<b className="text-xs font-normal text-ink capitalize">{phase.value}</b>
							{phase.label}
						</span>
					)}
				</div>
				<div className="preview-actions flex flex-wrap items-center gap-x-3.5 gap-y-0 max-lg:col-span-full max-lg:gap-x-2.5 max-lg:gap-y-1.5 max-[541px]:grid max-[541px]:grid-cols-2">
					{mobileAdd}
					{onConfiguration && (
						<button
							type="button"
							className="configuration-link min-h-11 rounded-sm border-0 bg-transparent p-0 text-xs text-(--element-color) hover:underline hover:underline-offset-4 max-lg:text-xs max-[541px]:col-span-full max-[541px]:row-start-1 max-[541px]:min-h-11 max-[541px]:text-left"
							onClick={(event) => onConfiguration?.(element, event.currentTarget)}
							aria-haspopup="dialog"
						>
							Full configuration
						</button>
					)}
					<a
						className="details-link inline-flex min-h-11 items-center gap-2 text-xs text-(--element-color) hover:underline hover:underline-offset-4 max-lg:flex-1 max-lg:justify-center max-lg:rounded-lg max-lg:bg-accent max-lg:p-1.5 max-lg:text-center max-lg:font-semibold max-lg:text-on-accent max-[541px]:gap-[3px]"
						href={`/element/${element.number}/`}
					>
						Explore {element.name.toLowerCase()}
						<Icon name="arrow-right" size={16} />
					</a>
				</div>
			</div>
			<div className="opacity-75 max-2xl:hidden">
				<Atom
					element={element}
					compact
					color={presentation.color}
					background={presentation.background}
				/>
			</div>
		</div>
	);
}
