import { NavigationFragment } from '#lib/app/fragment.js';
import { Fragment, useContext } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import { scrollRegion } from '#lib/components/shared/focus.js';
import { categoryById, type Element } from '#lib/data/elements.js';
import {
	configurationText,
	getElectronConfiguration,
	orbitalNotation
} from '#lib/chemistry/electron-configuration.js';
import ElectronConfiguration from './ElectronConfiguration.js';
import { coreStyle, notationStyle, configurationHeadings } from './notation.js';
import Icon from '#lib/components/shared/Icon.js';

export default function ElectronConfigurationViewer({
	element,
	contained = false
}: {
	element: Element;
	contained?: boolean;
}) {
	const omitOrbitals = useContext(NavigationFragment) || contained;
	const result = getElectronConfiguration(element);
	const full = result.status === 'available';
	const view = full ? 'full' : 'short';

	return (
		<div
			className={classes(
				'configuration-viewer min-w-0',
				contained &&
					'flex min-h-0 flex-1 flex-col short-screen:[scrollbar-gutter:stable] short-screen:overflow-y-auto'
			)}
			style={{ '--configuration-color': categoryById[element.category].color }}
		>
			<div
				className={classes(
					'mb-4.5 flex shrink-0 flex-wrap items-center justify-between gap-3',
					contained &&
						'short-screen:sticky short-screen:top-0 short-screen:z-1 short-screen:bg-surface'
				)}
			>
				<div
					className="view-switch flex gap-1 rounded-[9px] border border-border bg-canvas p-1"
					role="group"
					aria-label="Electron configuration view"
				>
					{Object.entries({ short: 'Short', full: 'Full', shell: 'By shell' }).map(
						([id, label]) => (
							<button
								key={id}
								className="min-h-11 rounded-[5px] border border-transparent bg-transparent px-3 py-[5px] text-label text-muted enabled:hover:text-ink aria-pressed:border-border aria-pressed:bg-raised aria-pressed:text-ink"
								type="button"
								value={id}
								aria-pressed={id === view}
								disabled={!full && id !== 'short'}
							>
								{label}
							</button>
						)
					)}
				</div>
				<button
					type="button"
					className="copy-button group/copy button w-28 flex-[0_0_112px] bg-transparent px-3 py-2 text-label"
					disabled={!configurationText(result, view)}
				>
					<Icon name="copy" size={16} className="group-data-[copied=true]/copy:hidden" />
					<Icon name="check" size={16} className="hidden group-data-[copied=true]/copy:block" />
					<span>Copy</span>
				</button>
			</div>
			<div
				className={classes(
					'rounded-lg bg-raised p-5 max-sm:p-4',
					contained &&
						'min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto overscroll-contain short-screen:flex-none short-screen:[scrollbar-gutter:auto] short-screen:overflow-visible'
				)}
				{...(contained ? scrollRegion('Electron configuration details') : {})}
			>
				<p className="mb-3 text-xs text-muted" data-heading="">
					{configurationHeadings[view]}
				</p>
				<div className={notationStyle} data-notation="">
					{omitOrbitals ? null : full ? (
						result.orbitals.map((orbital) => (
							<Fragment key={orbitalNotation(orbital)}>
								<span data-core={orbital.core} className={coreStyle}>
									<ElectronConfiguration configuration={orbitalNotation(orbital)} />
								</span>{' '}
							</Fragment>
						))
					) : (
						<ElectronConfiguration configuration={result.short} />
					)}
				</div>
				<template id="shell-row">
					<div className="grid grid-cols-[48px_minmax(0,1fr)_56px] items-baseline gap-2.5 border-b border-border px-0 py-2.5 first:pt-0 last:border-0 last:pb-0 max-sm:grid-cols-[42px_minmax(0,1fr)] max-sm:gap-x-2 max-sm:gap-y-1">
						<span className="text-label text-muted" data-level="" />
						<div
							className="font-display text-[21px] leading-[1.8] font-medium wrap-anywhere text-(--configuration-color) max-sm:text-xl"
							data-orbitals=""
						/>
						<span className="text-right text-label tabular-nums max-sm:col-start-2 max-sm:text-left max-sm:text-muted">
							<span data-electrons="" /> <span aria-hidden="true">e⁻</span>
							<span className="sr-only">electrons</span>
						</span>
					</div>
				</template>
				<p data-core-description="" className="mt-4 text-label leading-[1.7] text-muted">
					{!full ? (
						<>{result.reason} The original notation is shown.</>
					) : result.coreSymbol ? (
						<>
							<strong className="font-medium text-ink">[{result.coreSymbol}]</strong> represents{' '}
							{result.coreElectrons} core electrons. The full view shows them explicitly.
						</>
					) : (
						'All electrons are already written explicitly.'
					)}
				</p>
			</div>
			<div
				data-electron-total=""
				hidden={!full}
				className="flex shrink-0 flex-wrap justify-between gap-x-3 gap-y-1.5 pt-4 text-xs text-muted"
			>
				<span>
					<strong className="font-medium text-ink">{full ? result.totalElectrons : ''}</strong>{' '}
					electrons
				</span>
				<span data-order="">Orbital order preserved from source</span>
			</div>
			<p data-mismatch="" hidden className="mt-3 shrink-0 text-xs leading-[1.7] text-muted">
				These shell counts follow the configuration above. The shell diagram uses a different
				reference record.
			</p>
			<p
				className="copy-feedback min-h-[calc(3em_+_8px)] shrink-0 pt-2 text-xs leading-normal text-muted"
				role="status"
				aria-live="polite"
			/>
		</div>
	);
}
