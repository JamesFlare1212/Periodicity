import { atomGeometry } from './atom-geometry.js';
import { NavigationFragment } from '#lib/app/fragment.js';
import { Fragment, useContext } from 'react';
import { categoryById, type Element } from '#lib/data/elements.js';

interface Props {
	element: Element;
	compact?: boolean;
	color?: string;
	background?: string;
}
export default function Atom({ element, compact = false, color, background }: Props) {
	const omitShells = useContext(NavigationFragment) && !compact;
	const shellNames = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
	const { shells, radius, electronPosition, label } = atomGeometry(element);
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
				aria-label={label}
				data-render-shells={omitShells ? '' : undefined}
			>
				<title>{`${element.name} electron shells`}</title>
				{!omitShells &&
					shells.map((count, shell) => (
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
					data-nucleus=""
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
