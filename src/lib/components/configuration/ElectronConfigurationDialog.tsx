import type { Element } from '#lib/data/elements.js';
import ElectronConfigurationViewer from './ElectronConfigurationViewer.js';
import Icon from '#lib/components/shared/Icon.js';

export default function ElectronConfigurationDialog({ element }: { element: Element }) {
	const titleId = 'configuration-title';
	return (
		<dialog
			className="m-auto h-[min(680px,85dvh,calc(432px_+_64px_*_var(--shell-count)))] max-h-[85dvh] w-[min(640px,calc(100%_-_32px))] overflow-hidden overscroll-contain rounded-[14px] border border-border bg-surface p-7 text-ink backdrop:bg-black/65 open:flex open:flex-col max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:w-full max-sm:max-w-full max-sm:rounded-t-2xl max-sm:rounded-b-none max-sm:px-4 max-sm:pt-5 max-sm:pb-[max(20px,env(safe-area-inset-bottom))]"
			aria-labelledby={titleId}
			style={{ '--shell-count': Math.max(1, element.shells?.length ?? 0) }}
		>
			<div className="mb-6 flex shrink-0 items-center justify-between gap-4">
				<div>
					<h2 className="text-2xl tracking-[-0.5px] max-sm:text-[22px]" id={titleId}>
						{element.symbol} · {element.name}
					</h2>
					<p className="mt-1.5 text-xs text-muted">Electron configuration</p>
				</div>
				<button type="button" className="button shrink-0 bg-transparent text-label" data-close="">
					<Icon name="close" size={16} />
					Close
				</button>
			</div>
			<ElectronConfigurationViewer element={element} contained />
			<a
				className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start text-label text-accent hover:underline hover:underline-offset-4"
				href={`/element/${element.number}/?configuration=full#electronic-heading`}
			>
				Open element page
				<Icon name="arrow-right" size={16} />
			</a>
		</dialog>
	);
}
