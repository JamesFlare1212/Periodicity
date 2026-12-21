import { Fragment, useRef, useState, useLayoutEffect, useMemo } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import { scrollRegion } from '#lib/components/shared/focus.js';
import { categoryById, type Element } from '#lib/data/elements.js';
import {
	configurationText,
	getElectronConfiguration,
	orbitalNotation,
	type ConfigurationView,
	type Orbital
} from '#lib/chemistry/electron-configuration.js';
import ElectronConfiguration from './ElectronConfiguration.js';
import Icon from '#lib/components/shared/Icon.js';

export default function ElectronConfigurationViewer({
	element,
	view,
	contained = false,
	onViewChange
}: {
	element: Element;
	view?: ConfigurationView;
	contained?: boolean;
	onViewChange?: (view: ConfigurationView) => void;
}) {
	const views: Array<{ id: ConfigurationView; label: string }> = [
		{ id: 'short', label: 'Short' },
		{ id: 'full', label: 'Full' },
		{ id: 'shell', label: 'By shell' }
	];
	const result = useMemo(() => getElectronConfiguration(element), [element]);
	const [localView, setLocalView] = useState<ConfigurationView>('full');
	const activeView = result.status === 'available' ? (view ?? localView) : 'short';
	const copyText = configurationText(result, activeView);
	const [copyState, setCopyState] = useState<'idle' | 'pending' | 'copied' | 'failed'>('idle');
	const current = useRef({ element: element.number, view: activeView, text: copyText });
	const request = useRef<symbol | null>(null);

	function syncCopy(element: number, view: ConfigurationView, text: string) {
		const last = current.current;
		if (last.element === element && last.view === view && last.text === text) return;
		current.current = { element, view, text };
		request.current = null;
		setCopyState('idle');
	}
	useLayoutEffect(() => {
		syncCopy(element.number, activeView, copyText);
	}, [element.number, activeView, copyText]);
	useLayoutEffect(
		() => () => {
			request.current = null;
		},
		[]
	);

	function setView(next: ConfigurationView) {
		syncCopy(element.number, next, configurationText(result, next));
		if (!request.current) setCopyState('idle');
		if (onViewChange) onViewChange(next);
		else setLocalView(next);
	}
	async function copy() {
		const { text } = current.current;
		if (!text || request.current) return;
		const token = Symbol();
		request.current = token;
		setCopyState('pending');
		try {
			await navigator.clipboard.writeText(text);
			if (request.current === token) setCopyState('copied');
		} catch {
			if (request.current === token) setCopyState('failed');
		} finally {
			if (request.current === token) request.current = null;
		}
	}
	const orbitals = (items: Orbital[]) =>
		items.map((orbital) => (
			<Fragment key={orbitalNotation(orbital)}>
				<span
					data-core={orbital.core}
					className="mr-[0.25em] inline-block whitespace-nowrap data-[core=true]:text-ink"
				>
					<ElectronConfiguration configuration={orbitalNotation(orbital)} />
				</span>{' '}
			</Fragment>
		));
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
					{views.map((item) => (
						<button
							key={item.id}
							className="min-h-11 rounded-[5px] border border-transparent bg-transparent px-3 py-[5px] text-label text-muted enabled:hover:text-ink aria-pressed:border-border aria-pressed:bg-raised aria-pressed:text-ink"
							type="button"
							aria-pressed={activeView === item.id}
							disabled={result.status === 'unavailable' && item.id !== 'short'}
							onClick={() => setView(item.id)}
						>
							{item.label}
						</button>
					))}
				</div>
				<button
					type="button"
					className="copy-button button w-28 flex-[0_0_112px] bg-transparent px-3 py-2 text-label"
					onClick={copy}
					disabled={!copyText || copyState === 'pending'}
				>
					<Icon name={copyState === 'copied' ? 'check' : 'copy'} size={16} />{' '}
					{copyState === 'pending' ? 'Copying…' : copyState === 'copied' ? 'Copied' : 'Copy'}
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
				<p className="mb-3 text-xs text-muted">
					{activeView === 'short'
						? 'Short electron configuration'
						: activeView === 'full'
							? 'Full electron configuration'
							: 'Grouped by principal shell'}
				</p>
				{result.status === 'unavailable' || activeView !== 'shell' ? (
					<div className="font-display text-[26px] leading-[1.8] font-medium wrap-anywhere text-(--configuration-color) max-sm:text-[22px]">
						{result.status === 'available' && activeView === 'full' ? (
							orbitals(result.orbitals)
						) : (
							<ElectronConfiguration configuration={result.short} />
						)}
					</div>
				) : (
					<div>
						{result.shells.map((shell) => (
							<div
								key={shell.n}
								className="grid grid-cols-[48px_minmax(0,1fr)_56px] items-baseline gap-2.5 border-b border-border px-0 py-2.5 first:pt-0 last:border-0 last:pb-0 max-sm:grid-cols-[42px_minmax(0,1fr)] max-sm:gap-x-2 max-sm:gap-y-1"
							>
								<span className="text-label text-muted">n = {shell.n}</span>
								<div className="font-display text-[21px] leading-[1.8] font-medium wrap-anywhere text-(--configuration-color) max-sm:text-xl">
									{orbitals(shell.orbitals)}
								</div>
								<span className="text-right text-label tabular-nums max-sm:col-start-2 max-sm:text-left max-sm:text-muted">
									{shell.electrons} <span aria-hidden="true">e⁻</span>
									<span className="sr-only">electrons</span>
								</span>
							</div>
						))}
					</div>
				)}
				<p className="mt-4 text-label leading-[1.7] text-muted">
					{result.status === 'unavailable' ? (
						<>{result.reason} The original notation is shown.</>
					) : result.coreSymbol ? (
						<>
							<strong className="font-medium text-ink">[{result.coreSymbol}]</strong> represents{' '}
							{result.coreElectrons} core electrons.{' '}
							{activeView === 'full' && 'The full view shows them explicitly.'}
						</>
					) : (
						'All electrons are already written explicitly.'
					)}
				</p>
			</div>
			{result.status === 'available' && (
				<>
					<div className="flex shrink-0 flex-wrap justify-between gap-x-3 gap-y-1.5 pt-4 text-xs text-muted">
						<span>
							<strong className="font-medium text-ink">{result.totalElectrons}</strong> electrons
						</span>
						<span>
							{activeView === 'shell'
								? 'Shell grouping, not filling order'
								: 'Orbital order preserved from source'}
						</span>
					</div>
					{activeView === 'shell' && !result.shellsMatch && (
						<p className="mt-3 shrink-0 text-xs leading-[1.7] text-muted">
							These shell counts follow the configuration above. The shell diagram uses a different
							reference record.
						</p>
					)}
				</>
			)}
			<p
				className="copy-feedback min-h-[calc(3em_+_8px)] shrink-0 pt-2 text-xs leading-normal text-muted"
				role="status"
				aria-live="polite"
			>
				{copyState === 'copied'
					? 'Configuration copied.'
					: copyState === 'failed'
						? 'Copy unavailable. Select the configuration and copy it.'
						: ''}
			</p>
		</div>
	);
}
