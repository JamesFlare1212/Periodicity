import { Fragment } from 'react';
import { categoryById, type Element } from '#lib/data/elements.js';

interface Props {
	element: Element;
	compact?: boolean;
	color?: string;
	background?: string;
}
export default function Atom({ element, compact = false, color, background }: Props) {
	const shellNames = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
	const shells = element.shells.filter((count) => count > 0);
	function radius(index: number) {
		return shells.length === 1 ? 112 : 63 + (index / (shells.length - 1)) * 93;
	}
	function electronPosition(shell: number, electron: number, count: number) {
		const angle = (electron / count) * Math.PI * 2 - Math.PI / 2 + shell * 0.38;
		return { x: 180 + Math.cos(angle) * radius(shell), y: 180 + Math.sin(angle) * radius(shell) };
	}

	return (
		<figure
			className="w-full"
			style={{
				'--element-color': color ?? categoryById[element.category].color,
				'--element-bg': background ?? categoryById[element.category].background
			}}
		>
			<svg
				className="mx-auto block h-auto w-[min(100%,360px)] overflow-visible"
				viewBox="0 0 360 360"
				role="img"
				aria-label={`${element.name} has ${element.number} electrons distributed across ${shells.length} shells: ${shells.join(', ')}.`}
			>
				<title>{`${element.name} electron shells`}</title>
				{shells.map((count, shell) => (
					<Fragment key={shell}>
						<circle
							className="fill-none stroke-muted stroke-[0.9] [stroke-opacity:0.42]"
							cx="180"
							cy="180"
							r={radius(shell)}
						/>
						{Array.from({ length: count }).map((_, electron) => {
							const position = electronPosition(shell, electron, count);
							return (
								<circle
									key={electron}
									className="fill-(--element-color)"
									cx={position.x}
									cy={position.y}
									r={shells.length > 5 ? 2.8 : 3.4}
								/>
							);
						})}
					</Fragment>
				))}
				<circle
					className="fill-(--element-bg) stroke-(--element-color) stroke-1"
					cx="180"
					cy="180"
					r="39"
				/>
				<text
					className="fill-(--element-color) font-display text-[31px] font-semibold"
					x="180"
					y="183"
					textAnchor="middle"
				>
					{element.symbol}
				</text>
				<text className="fill-muted font-sans text-[9px]" x="180" y="202" textAnchor="middle">
					{element.number} protons
				</text>
			</svg>
			{!compact && (
				<>
					<div
						className="mt-1 flex flex-wrap justify-center gap-1.5"
						aria-label="Electrons per shell"
					>
						{shells.map((count, index) => (
							<span
								key={index}
								className="inline-flex items-center gap-[7px] rounded-[5px] bg-raised px-2 py-[5px] text-xs"
							>
								<span className="text-muted">{shellNames[index] ?? index + 1}</span>
								<strong className="font-medium text-ink tabular-nums">{count}</strong>
							</span>
						))}
					</div>
					<figcaption className="mx-auto mt-[13px] max-w-[32ch] text-center text-xs leading-[1.6] text-muted">
						A simplified shell model. Electron positions are illustrative.
					</figcaption>
				</>
			)}
		</figure>
	);
}
